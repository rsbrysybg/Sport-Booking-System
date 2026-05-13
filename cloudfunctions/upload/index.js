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

function getExtByContentType(contentType = '') {
  const ct = String(contentType).toLowerCase()
  if (ct.includes('video/mp4')) return 'mp4'
  if (ct.includes('video/quicktime')) return 'mov'
  if (ct.includes('video')) return 'mp4'
  if (ct.includes('png')) return 'png'
  if (ct.includes('webp')) return 'webp'
  if (ct.includes('gif')) return 'gif'
  return 'jpg'
}

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  const user = await getCurrentUser(openid)
  assertAdmin(user)

  const action = event.action || 'upload'
  if (action !== 'upload') throw new Error('未知action')

  const { fileBase64, contentType = 'image/jpeg', fileName = '' } = event
  if (!fileBase64) throw new Error('缺少文件内容')

  // 兼容 dataURL 形式：data:image/jpeg;base64,xxxx
  const pureBase64 = String(fileBase64).includes('base64,') ? String(fileBase64).split('base64,')[1] : String(fileBase64)

  const extFromName = (String(fileName).split('.').pop() || '').toLowerCase()
  const ext = extFromName && extFromName.length <= 6 ? extFromName : getExtByContentType(contentType)

  const filePath = `uploads/${openid}/${Date.now()}_${Math.random().toString(16).slice(2)}.${ext}`

  const buffer = Buffer.from(pureBase64, 'base64')

  const uploadRes = await cloud.uploadFile({
    cloudPath: filePath,
    fileContent: buffer
  })

  const fileID = uploadRes.fileID

  // 返回临时URL方便前端直接预览
  const tempRes = await cloud.getTempFileURL({
    fileList: [fileID]
  })

  const tempFileURL = (tempRes.fileList && tempRes.fileList[0] && tempRes.fileList[0].tempFileURL) || ''

  return {
    fileID,
    tempFileURL
  }
}
