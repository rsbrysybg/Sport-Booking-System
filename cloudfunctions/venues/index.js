const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

async function getCurrentUser(openid) {
  const res = await db.collection('user').where({ openid }).limit(1).get()
  return (res.data && res.data[0]) || null
}

async function fillTempUrl(list) {
  const fileIds = list.map((x) => x.image).filter((x) => typeof x === 'string' && x.startsWith('cloud://'))
  if (fileIds.length === 0) return list

  const uniq = Array.from(new Set(fileIds))
  const tmp = await cloud.getTempFileURL({ fileList: uniq })
  const map = {}
  ;(tmp.fileList || []).forEach((x) => {
    if (x.fileID) map[x.fileID] = x.tempFileURL
  })

  return list.map((x) => {
    if (typeof x.image === 'string' && x.image.startsWith('cloud://')) {
      return { ...x, imageUrl: map[x.image] || '' }
    }
    return x
  })
}

function assertAdmin(user) {
  if (!user || user.role !== 'admin') {
    const err = new Error('无管理员权限')
    err.code = 'NO_ADMIN'
    throw err
  }
}

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  const action = event.action
  const venues = db.collection('sport_venues')

  if (action === 'list') {
    const { type = '', bannerOnly = false, limit = 50 } = event

    const where = {}
    if (type) where.type = type
    if (bannerOnly) where.isBanner = true

    const query = Object.keys(where).length > 0 ? venues.where(where) : venues

    const res = await query.orderBy('createdAt', 'desc').limit(Math.min(Number(limit) || 50, 200)).get()
    const list = await fillTempUrl(res.data || [])
    return { list }
  }

  if (action === 'get') {
    const { id } = event
    if (!id) throw new Error('缺少id')
    const res = await venues.doc(id).get()
    const list = await fillTempUrl([res.data])
    return { data: list[0] }
  }

  if (action === 'typesStats') {
    // 统计各类型数量
    const $ = db.command.aggregate
    const res = await venues
      .aggregate()
      .group({
        _id: '$type',
        count: $.sum(1)
      })
      .end()

    const list = (res.list || [])
      .filter((x) => x._id)
      .map((x) => ({ type: x._id, count: x.count }))
      .sort((a, b) => b.count - a.count)

    return { list }
  }

  // 管理员接口
  const user = await getCurrentUser(openid)
  assertAdmin(user)

  if (action === 'create') {
    const { data } = event
    if (!data || !data.name) throw new Error('缺少场地数据')

    const payload = {
      name: data.name,
      type: data.type || '',
      pricePerHour: Number(data.pricePerHour || 0),
      image: data.image || '',
      isBanner: !!data.isBanner,
      location: {
        address: (data.location && data.location.address) || '',
        latitude: Number((data.location && data.location.latitude) || 0),
        longitude: Number((data.location && data.location.longitude) || 0)
      },
      createdAt: db.serverDate(),
      updatedAt: db.serverDate()
    }

    const res = await venues.add({ data: payload })
    return { id: res._id }
  }

  if (action === 'update') {
    const { id, data } = event
    if (!id) throw new Error('缺少id')

    const payload = {
      name: data.name,
      type: data.type,
      pricePerHour: Number(data.pricePerHour || 0),
      image: data.image || '',
      isBanner: !!data.isBanner,
      location: {
        address: (data.location && data.location.address) || '',
        latitude: Number((data.location && data.location.latitude) || 0),
        longitude: Number((data.location && data.location.longitude) || 0)
      },
      updatedAt: db.serverDate()
    }

    await venues.doc(id).update({ data: payload })
    return { ok: true }
  }

  if (action === 'remove') {
    const { id } = event
    if (!id) throw new Error('缺少id')
    await venues.doc(id).remove()
    return { ok: true }
  }

  throw new Error('未知action')
}
