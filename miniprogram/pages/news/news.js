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
      const res = await callCloud('news', { action: 'list', limit: 100 }, { showLoading, loadingTitle: '加载资讯' })
      this.setData({ list: (res && res.list) || [] })
    } catch (e) {}
  },
  onTap(e) {
    const id = e.currentTarget.dataset.id
    if (!id) return
    wx.navigateTo({ url: `/pages/news-detail/news-detail?id=${id}` })
  }
})
