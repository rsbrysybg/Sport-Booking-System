const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

async function getCurrentUser(openid) {
  const res = await db.collection('user').where({ openid }).limit(1).get()
  return (res.data && res.data[0]) || null
}

function assertAdmin(user) {
  if (!user || user.role !== 'admin') {
    const err = new Error('无管理员权限')
    err.code = 'NO_ADMIN'
    throw err
  }
}

async function fillTempUrl(list) {
  const fileIds = list.map((x) => x.photo).filter((x) => typeof x === 'string' && x.startsWith('cloud://'))
  if (fileIds.length === 0) return list

  const uniq = Array.from(new Set(fileIds))
  const tmp = await cloud.getTempFileURL({ fileList: uniq })
  const map = {}
  ;(tmp.fileList || []).forEach((x) => {
    if (x.fileID) map[x.fileID] = x.tempFileURL
  })

  return list.map((x) => {
    if (typeof x.photo === 'string' && x.photo.startsWith('cloud://')) {
      return { ...x, photoUrl: map[x.photo] || '' }
    }
    return x
  })
}

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  const action = event.action
  const col = db.collection('sport_coaches')

  if (action === 'list') {
    const { limit = 50 } = event
    const res = await col.orderBy('createdAt', 'desc').limit(Math.min(Number(limit) || 50, 200)).get()
    const list = await fillTempUrl(res.data || [])
    return { list }
  }

  if (action === 'get') {
    const { id } = event
    if (!id) throw new Error('缺少id')
    const res = await col.doc(id).get()
    const list = await fillTempUrl([res.data])
    return { data: list[0] }
  }

  // 管理员接口
  const user = await getCurrentUser(openid)
  assertAdmin(user)

  if (action === 'create') {
    const { data } = event
    if (!data || !data.name) throw new Error('缺少教练数据')

    const payload = {
      name: data.name,
      specialty: data.specialty || '',
      photo: data.photo || '',
      phone: data.phone || '',
      createdAt: db.serverDate(),
      updatedAt: db.serverDate()
    }

    const addRes = await col.add({ data: payload })
    return { id: addRes._id }
  }

  if (action === 'update') {
    const { id, data } = event
    if (!id) throw new Error('缺少id')

    const payload = {
      name: data.name,
      specialty: data.specialty || '',
      photo: data.photo || '',
      phone: data.phone || '',
      updatedAt: db.serverDate()
    }

    await col.doc(id).update({ data: payload })
    return { ok: true }
  }

  if (action === 'remove') {
    const { id } = event
    if (!id) throw new Error('缺少id')
    await col.doc(id).remove()
    return { ok: true }
  }

  throw new Error('未知action')
}
