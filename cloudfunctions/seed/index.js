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

async function ensureSeedVenues() {
  const col = db.collection('sport_venues')
  const countRes = await col.count()
  if ((countRes && countRes.total) > 0) {
    return { skipped: true, inserted: 0 }
  }

  const now = db.serverDate()
  const list = [
    {
      name: '星耀篮球馆（朝阳店）',
      type: '篮球',
      pricePerHour: 120,
      image: 'https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=800&q=60',
      location: { address: '北京市朝阳区XX路', latitude: 39.9219, longitude: 116.4436 }
    },
    {
      name: '羽动羽毛球馆（海淀店）',
      type: '羽毛球',
      pricePerHour: 80,
      image: 'https://images.unsplash.com/photo-1521412644187-c49fa049e84d?auto=format&fit=crop&w=800&q=60',
      location: { address: '北京市海淀区XX路', latitude: 39.9840, longitude: 116.3185 }
    },
    {
      name: '网球中心（国贸店）',
      type: '网球',
      pricePerHour: 150,
      image: 'https://images.unsplash.com/photo-1542144582-1ba00456b5e3?auto=format&fit=crop&w=800&q=60',
      location: { address: '北京市朝阳区国贸', latitude: 39.9097, longitude: 116.4585 }
    },
    {
      name: '泳乐恒温游泳馆',
      type: '游泳',
      pricePerHour: 60,
      image: 'https://images.unsplash.com/photo-1474511320723-9a56873867b5?auto=format&fit=crop&w=800&q=60',
      location: { address: '北京市东城区XX路', latitude: 39.9289, longitude: 116.4164 }
    }
  ]

  for (const v of list) {
    await col.add({
      data: {
        ...v,
        createdAt: now,
        updatedAt: now
      }
    })
  }

  return { skipped: false, inserted: list.length }
}

async function ensureSeedCoaches() {
  const col = db.collection('sport_coaches')
  const countRes = await col.count()
  if ((countRes && countRes.total) > 0) {
    return { skipped: true, inserted: 0 }
  }

  const now = db.serverDate()
  const list = [
    {
      name: '张教练',
      specialty: '篮球基础/投篮',
      photo: 'https://images.unsplash.com/photo-1520975682071-b55c2d8e1b85?auto=format&fit=crop&w=800&q=60',
      phone: '13800000001'
    },
    {
      name: '李教练',
      specialty: '羽毛球步伐/双打',
      photo: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=800&q=60',
      phone: '13800000002'
    },
    {
      name: '王教练',
      specialty: '网球发球/正反手',
      photo: 'https://images.unsplash.com/photo-1520975958225-47f42c1a0b8c?auto=format&fit=crop&w=800&q=60',
      phone: '13800000003'
    }
  ]

  for (const c of list) {
    await col.add({
      data: {
        ...c,
        createdAt: now,
        updatedAt: now
      }
    })
  }

  return { skipped: false, inserted: list.length }
}

async function ensureSeedNews() {
  const col = db.collection('sport_news')
  const countRes = await col.count()
  if ((countRes && countRes.total) > 0) {
    return { skipped: true, inserted: 0 }
  }

  const now = db.serverDate()
  const list = [
    {
      title: '冬季运动热身指南',
      cover: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=800&q=60',
      videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4'
    },
    {
      title: '提升耐力的训练方法',
      cover: 'https://images.unsplash.com/photo-1550345332-09e3ac987658?auto=format&fit=crop&w=800&q=60',
      videoUrl: 'https://www.w3schools.com/html/movie.mp4'
    },
    {
      title: '入门羽毛球：握拍与步伐',
      cover: 'https://images.unsplash.com/photo-1521412644187-c49fa049e84d?auto=format&fit=crop&w=800&q=60',
      videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4'
    }
  ]

  for (const n of list) {
    await col.add({
      data: {
        ...n,
        createdAt: now,
        updatedAt: now
      }
    })
  }

  return { skipped: false, inserted: list.length }
}

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  const user = await getCurrentUser(openid)
  assertAdmin(user)

  const action = event.action
  if (action !== 'init') throw new Error('未知action')

  const venuesRes = await ensureSeedVenues()
  const coachesRes = await ensureSeedCoaches()
  const newsRes = await ensureSeedNews()

  return {
    venues: venuesRes,
    coaches: coachesRes,
    news: newsRes
  }
}
