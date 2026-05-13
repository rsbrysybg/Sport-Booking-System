const { callCloud } = require('../../utils/cloud')

Page({
  data: {
    list: []
  },
  onShow() {
    this.loadList(false)
  },
  onPullDownRefresh() {
    this.loadList(false).finally(() => wx.stopPullDownRefresh())
  },
  onRefresh() {
    this.loadList(true)
  },
  async loadList(showLoading = true) {
    try {
      const res = await callCloud('coaches', { action: 'list', limit: 100 }, { showLoading, loadingTitle: '加载教练' })
      this.setData({ list: (res && res.list) || [] })
    } catch (e) {}
  },
  onCall(e) {
    const phone = e.currentTarget.dataset.phone
    if (!phone) {
      wx.showToast({ title: '暂无电话', icon: 'none' })
      return
    }
    wx.makePhoneCall({ phoneNumber: String(phone) })
  }
})
