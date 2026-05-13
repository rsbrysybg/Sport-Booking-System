const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  const users = db.collection('user')

  const existRes = await users.where({ openid }).limit(1).get()
  let user = (existRes.data && existRes.data[0]) || null

  if (!user) {
    const addRes = await users.add({
      data: {
        openid,
        role: 'user',
        createdAt: db.serverDate(),
        updatedAt: db.serverDate()
      }
    })

    const getRes = await users.doc(addRes._id).get()
    user = getRes.data
  } else {
    // 更新时间戳，便于统计活跃用户
    await users.doc(user._id).update({
      data: {
        updatedAt: db.serverDate()
      }
    })
  }

  return {
    openid,
    user
  }
}
