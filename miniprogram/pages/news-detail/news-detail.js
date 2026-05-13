const { callCloud } = require('../../utils/cloud')

Page({
  data: {
    id: '',
    data: {}
  },
  onLoad(options) {
    const id = options.id || ''
    this.setData({ id })
    if (id) this.loadDetail()
  },
  async loadDetail() {
    try {
      const res = await callCloud('news', { action: 'get', id: this.data.id }, { loadingTitle: '加载详情' })
      this.setData({ data: (res && res.data) || {} })
    } catch (e) {}
  }
})
