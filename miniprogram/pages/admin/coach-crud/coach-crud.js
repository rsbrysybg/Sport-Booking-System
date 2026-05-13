const { callCloud } = require('../../../utils/cloud')

function emptyForm() {
  return {
    _id: '',
    name: '',
    specialty: '',
    photo: '',
    phone: ''
  }
}

Page({
  data: {
    list: [],
    editing: false,
    form: emptyForm(),
    photoPreview: ''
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
      const res = await callCloud('coaches', { action: 'list', limit: 200 }, { showLoading, loadingTitle: '加载教练' })
      this.setData({ list: (res && res.list) || [] })
    } catch (e) {}
  },
  onAdd() {
    this.setData({ editing: true, form: emptyForm(), photoPreview: '' })
  },
  onEdit(e) {
    const item = e.currentTarget.dataset.item
    if (!item) return

    const f = emptyForm()
    f._id = item._id
    f.name = item.name || ''
    f.specialty = item.specialty || ''
    f.photo = item.photo || ''
    f.phone = item.phone || ''

    this.setData({ editing: true, form: f, photoPreview: item.photoUrl || item.photo || '' })
  },
  onCancelEdit() {
    this.setData({ editing: false, form: emptyForm(), photoPreview: '' })
  },
  onInput(e) {
    const key = e.currentTarget.dataset.key
    const value = e.detail.value
    this.setData({ [`form.${key}`]: value })
  },
  async onChoosePhoto() {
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

      const up = await callCloud('upload', { action: 'upload', fileBase64: base64, contentType: 'image/jpeg', fileName: 'photo.jpg' }, { loadingTitle: '上传中' })
      this.setData({
        'form.photo': up.fileID,
        photoPreview: up.tempFileURL
      })
    } catch (e) {}
  },
  async onSave() {
    const form = this.data.form
    if (!form.name) {
      wx.showToast({ title: '请输入姓名', icon: 'none' })
      return
    }

    try {
      if (form._id) {
        await callCloud('coaches', { action: 'update', id: form._id, data: form }, { loadingTitle: '保存中' })
      } else {
        await callCloud('coaches', { action: 'create', data: form }, { loadingTitle: '创建中' })
      }
      wx.showToast({ title: '已保存', icon: 'success' })
      this.setData({ editing: false, form: emptyForm(), photoPreview: '' })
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
      await callCloud('coaches', { action: 'remove', id }, { loadingTitle: '删除中' })
      wx.showToast({ title: '已删除', icon: 'success' })
      this.loadList(false)
    } catch (e) {}
  }
})
