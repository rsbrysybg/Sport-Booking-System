const { callCloud } = require('../../../utils/cloud')

function emptyForm() {
  return {
    _id: '',
    title: '',
    cover: '',
    videoUrl: ''
  }
}

Page({
  data: {
    list: [],
    editing: false,
    form: emptyForm(),
    coverPreview: ''
  },
  onShow() {
    this.ensureAdminAndLoad()
  },
  async ensureAdminAndLoad() {
    try {
      const res = await callCloud('login', {}, { showLoading: false })
      const user = (res && res.user) || null
      if (!user || user.role !== 'admin') {
        wx.showToast({ title: '仅管理员可进入', icon: 'none' })
        setTimeout(() => wx.navigateBack({ delta: 1 }), 400)
        return
      }
      this.loadList(false)
    } catch (e) {
      wx.showToast({ title: '身份校验失败', icon: 'none' })
      setTimeout(() => wx.navigateBack({ delta: 1 }), 400)
    }
  },
  async loadList(showLoading = true) {
    try {
      const res = await callCloud('news', { action: 'list', limit: 200 }, { showLoading, loadingTitle: '加载资讯' })
      this.setData({ list: (res && res.list) || [] })
    } catch (e) {}
  },
  onAdd() {
    this.setData({ editing: true, form: emptyForm(), coverPreview: '' })
  },
  onEdit(e) {
    const item = e.currentTarget.dataset.item
    if (!item) return

    const f = emptyForm()
    f._id = item._id
    f.title = item.title || ''
    f.cover = item.cover || ''
    f.videoUrl = item.videoUrl || ''

    this.setData({ editing: true, form: f, coverPreview: item.coverUrl || item.cover || '' })
  },
  onCancelEdit() {
    this.setData({ editing: false, form: emptyForm(), coverPreview: '' })
  },
  onInput(e) {
    const key = e.currentTarget.dataset.key
    const value = e.detail.value
    this.setData({ [`form.${key}`]: value })
  },
  async onChooseVideo() {
    try {
      const choose = await new Promise((resolve, reject) => {
        wx.chooseMedia({
          count: 1,
          mediaType: ['video'],
          sourceType: ['album', 'camera'],
          success: resolve,
          fail: reject
        })
      })

      const tempFilePath = choose.tempFiles && choose.tempFiles[0] && choose.tempFiles[0].tempFilePath
      if (!tempFilePath) return

      // 注意：视频转 base64 会比较大，属于演示/课程项目可用；生产建议走直传文件
      const base64 = await new Promise((resolve, reject) => {
        wx.getFileSystemManager().readFile({
          filePath: tempFilePath,
          encoding: 'base64',
          success: (res) => resolve(res.data),
          fail: reject
        })
      })

      const up = await callCloud(
        'upload',
        { action: 'upload', fileBase64: base64, contentType: 'video/mp4', fileName: 'video.mp4' },
        { loadingTitle: '上传视频' }
      )

      this.setData({
        'form.videoUrl': up.fileID
      })
      wx.showToast({ title: '视频已上传', icon: 'success' })
    } catch (e) {}
  },
  async onChooseCover() {
    try {
      const choose = await new Promise((resolve, reject) => {
        wx.chooseMedia({
          count: 1,
          mediaType: ['image'],
          sourceType: ['album', 'camera'],
          success: resolve,
          fail: reject
        })
      })

      const tempFilePath = choose.tempFiles && choose.tempFiles[0] && choose.tempFiles[0].tempFilePath
      if (!tempFilePath) return

      const base64 = await new Promise((resolve, reject) => {
        wx.getFileSystemManager().readFile({
          filePath: tempFilePath,
          encoding: 'base64',
          success: (res) => resolve(res.data),
          fail: reject
        })
      })

      const up = await callCloud('upload', { action: 'upload', fileBase64: base64, contentType: 'image/jpeg', fileName: 'cover.jpg' }, { loadingTitle: '上传中' })
      this.setData({
        'form.cover': up.fileID,
        coverPreview: up.tempFileURL
      })
    } catch (e) {}
  },
  async onSave() {
    const form = this.data.form
    if (!form.title) {
      wx.showToast({ title: '请输入标题', icon: 'none' })
      return
    }

    try {
      if (form._id) {
        await callCloud('news', { action: 'update', id: form._id, data: form }, { loadingTitle: '保存中' })
      } else {
        await callCloud('news', { action: 'create', data: form }, { loadingTitle: '创建中' })
      }
      wx.showToast({ title: '已保存', icon: 'success' })
      this.setData({ editing: false, form: emptyForm(), coverPreview: '' })
      this.loadList(false)
    } catch (e) {}
  },
  async onRemove(e) {
    const id = e.currentTarget.dataset.id
    if (!id) return

    const ok = await new Promise((resolve) => {
      wx.showModal({
        title: '确认删除',
        content: '删除后不可恢复，确认继续？',
        success: (res) => resolve(!!res.confirm),
        fail: () => resolve(false)
      })
    })

    if (!ok) return

    try {
      await callCloud('news', { action: 'remove', id }, { loadingTitle: '删除中' })
      wx.showToast({ title: '已删除', icon: 'success' })
      this.loadList(false)
    } catch (e) {}
  }
})
