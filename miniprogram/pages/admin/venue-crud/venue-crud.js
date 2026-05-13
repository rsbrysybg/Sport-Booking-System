const { callCloud } = require('../../../utils/cloud')

function emptyForm() {
  return {
    _id: '',
    name: '',
    type: '',
    pricePerHour: '',
    image: '',
    isBanner: false,
    location: {
      address: '',
      latitude: '',
      longitude: ''
    }
  }
}

Page({
  data: {
    venues: [],
    editing: false,
    form: emptyForm(),
    imagePreview: ''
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
      this.loadVenues(false)
    } catch (e) {
      wx.showToast({ title: '身份校验失败', icon: 'none' })
      setTimeout(() => wx.navigateBack({ delta: 1 }), 400)
    }
  },
  async loadVenues(showLoading = true) {
    try {
      const res = await callCloud('venues', { action: 'list', limit: 200 }, { showLoading, loadingTitle: '加载场地' })
      this.setData({ venues: (res && res.list) || [] })
    } catch (e) {}
  },
  onAdd() {
    this.setData({ editing: true, form: emptyForm(), imagePreview: '' })
  },
  onEdit(e) {
    const item = e.currentTarget.dataset.item
    if (!item) return

    const f = emptyForm()
    f._id = item._id
    f.name = item.name || ''
    f.type = item.type || ''
    f.pricePerHour = item.pricePerHour || 0
    f.image = item.image || ''
    f.location = {
      address: (item.location && item.location.address) || '',
      latitude: (item.location && item.location.latitude) || 0,
      longitude: (item.location && item.location.longitude) || 0
    }

    this.setData({ editing: true, form: f, imagePreview: item.imageUrl || item.image || '' })
  },
  onCancelEdit() {
    this.setData({ editing: false, form: emptyForm(), imagePreview: '' })
  },
  onInput(e) {
    const key = e.currentTarget.dataset.key
    const value = e.detail.value
    this.setData({ [`form.${key}`]: value })
  },
  onInputLocation(e) {
    const key = e.currentTarget.dataset.key
    const value = e.detail.value
    this.setData({ [`form.location.${key}`]: value })
  },
  onBannerChange(e) {
    this.setData({ 'form.isBanner': !!e.detail.value })
  },
  async onChooseImage() {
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

      const up = await callCloud(
        'upload',
        { action: 'upload', fileBase64: base64, contentType: 'image/jpeg', fileName: 'venue.jpg' },
        { loadingTitle: '上传中' }
      )

      this.setData({
        'form.image': up.fileID,
        imagePreview: up.tempFileURL
      })
    } catch (e) {}
  },
  async onSave() {
    const form = this.data.form
    if (!form.name) {
      wx.showToast({ title: '请输入名称', icon: 'none' })
      return
    }
    if (!form.type) {
      wx.showToast({ title: '请输入类型', icon: 'none' })
      return
    }

    // 保存时再做数值转换，避免新增时自动填 0
    const dataToSave = {
      ...form,
      pricePerHour: Number(form.pricePerHour || 0),
      isBanner: !!form.isBanner,
      location: {
        address: (form.location && form.location.address) || '',
        latitude: Number((form.location && form.location.latitude) || 0),
        longitude: Number((form.location && form.location.longitude) || 0)
      }
    }

    try {
      if (form._id) {
        await callCloud('venues', { action: 'update', id: form._id, data: dataToSave }, { loadingTitle: '保存中' })
      } else {
        await callCloud('venues', { action: 'create', data: dataToSave }, { loadingTitle: '创建中' })
      }
      wx.showToast({ title: '已保存', icon: 'success' })
      this.setData({ editing: false, form: emptyForm(), imagePreview: '' })
      this.loadVenues(false)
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
      await callCloud('venues', { action: 'remove', id }, { loadingTitle: '删除中' })
      wx.showToast({ title: '已删除', icon: 'success' })
      this.loadVenues(false)
    } catch (e) {}
  }
})
