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

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  const action = event.action
  const bookings = db.collection('sport_bookings')
  const venues = db.collection('sport_venues')

  if (action === 'listByVenueDate') {
    const { venueId, date } = event
    if (!venueId || !date) throw new Error('缺少参数')

    const _ = db.command
    const res = await bookings
      .where({
        venueId,
        date,
        status: _.in(['pending', 'verified'])
      })
      .get()

    return { list: res.data || [] }
  }

  if (action === 'create') {
    const { venueId, date, timeSlot } = event
    if (!venueId || !date || !timeSlot) throw new Error('缺少参数')

    const _ = db.command

    // 冲突校验：同场地同日期同时间片，只允许存在一条有效订单
    const conflictRes = await bookings
      .where({
        venueId,
        date,
        timeSlot,
        status: _.in(['pending', 'verified'])
      })
      .limit(1)
      .get()

    if (conflictRes.data && conflictRes.data.length > 0) {
      const err = new Error('该时间段已被预订')
      err.code = 'SLOT_CONFLICT'
      throw err
    }

    const venueRes = await venues.doc(venueId).get()
    const venue = venueRes.data

    const user = await getCurrentUser(openid)

    const payload = {
      venueId,
      venueName: (venue && venue.name) || '',
      userOpenid: openid,
      userId: user ? user._id : '',
      userName: user && user.nickName ? user.nickName : '',
      date,
      timeSlot,
      status: 'pending',
      pricePerHour: Number((venue && venue.pricePerHour) || 0),
      createdAt: db.serverDate(),
      updatedAt: db.serverDate()
    }

    const addRes = await bookings.add({ data: payload })
    return { id: addRes._id }
  }

  if (action === 'myList') {
    const { limit = 50 } = event
    const res = await bookings
      .where({ userOpenid: openid })
      .orderBy('createdAt', 'desc')
      .limit(Math.min(Number(limit) || 50, 200))
      .get()

    return { list: res.data || [] }
  }

  if (action === 'cancel') {
    const { id } = event
    if (!id) throw new Error('缺少id')

    const docRes = await bookings.doc(id).get()
    const b = docRes.data

    if (!b) throw new Error('订单不存在')
    if (b.userOpenid !== openid) throw new Error('无权限取消该订单')
    if (b.status !== 'pending') throw new Error('仅待核销订单可取消')

    await bookings.doc(id).update({
      data: {
        status: 'canceled',
        updatedAt: db.serverDate()
      }
    })

    return { ok: true }
  }

  // 管理员接口
  const user = await getCurrentUser(openid)
  assertAdmin(user)

  if (action === 'adminListByDate') {
    const { date } = event
    if (!date) throw new Error('缺少date')

    const res = await bookings
      .where({ date })
      .orderBy('createdAt', 'desc')
      .limit(200)
      .get()

    // 管理端主要关注待核销
    const list = (res.data || []).filter((x) => x.status === 'pending')
    return { list }
  }

  if (action === 'verify') {
    const { id } = event
    if (!id) throw new Error('缺少id')

    const docRes = await bookings.doc(id).get()
    const b = docRes.data
    if (!b) throw new Error('订单不存在')
    if (b.status !== 'pending') throw new Error('订单状态不支持核销')

    await bookings.doc(id).update({
      data: {
        status: 'verified',
        verifiedAt: db.serverDate(),
        updatedAt: db.serverDate()
      }
    })

    return { ok: true }
  }

  throw new Error('未知action')
}
