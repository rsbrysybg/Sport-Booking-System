const { callCloud } = require('../../utils/cloud')

const STATUS_TEXT = {
  pending: '待核销',
  verified: '已核销',
  canceled: '已取消'
}

Page({
  data: {
    user: null,
    isAdmin: false,
    bookings: []
  },
  onShow() {
    this.loadMe(false)
    this.loadMyBookings(false)
  },
  onPullDownRefresh() {
    Promise.all([this.loadMe(false), this.loadMyBookings(false)]).finally(() => wx.stopPullDownRefresh())
  },
  onRefresh() {
    Promise.all([this.loadMe(true), this.loadMyBookings(true)])
  },
  async loadMe(showLoading = true) {
    try {
      const res = await callCloud('login', {}, { showLoading, loadingTitle: '加载身份' })
      const user = (res && res.user) || null

      // 同步到全局，便于其它页面复用
      const app = getApp()
      app.globalData.user = user
      app.globalData.openid = (res && res.openid) || app.globalData.openid

      this.setData({
        user,
        isAdmin: !!(user && user.role === 'admin')
      })
    } catch (e) {}
  },
  async loadMyBookings(showLoading = true) {
    try {
      const res = await callCloud('bookings', { action: 'myList', limit: 50 }, { showLoading, loadingTitle: '加载订单' })
      const bookings = ((res && res.list) || []).map((x) => ({
        ...x,
        statusText: STATUS_TEXT[x.status] || x.status || ''
      }))
      this.setData({ bookings })
    } catch (e) {}
  },
  async onCancel(e) {
    const id = e.currentTarget.dataset.id
    if (!id) return

    const ok = await new Promise((resolve) => {
      wx.showModal({
        title: '确认取消',
        content: '确定取消该预订吗？',
        success: (res) => resolve(!!res.confirm),
        fail: () => resolve(false)
      })
    })

    if (!ok) return

    try {
      await callCloud('bookings', { action: 'cancel', id }, { loadingTitle: '取消中' })
      wx.showToast({ title: '已取消', icon: 'success' })
      this.loadMyBookings(false)
    } catch (e) {}
  },
  goAdminVenues() {
    if (!this.data.isAdmin) {
      wx.showToast({ title: '仅管理员可进入', icon: 'none' })
      return
    }
    wx.navigateTo({ url: '/pages/admin/venue-crud/venue-crud' })
  },
  goAdminCheck() {
    if (!this.data.isAdmin) {
      wx.showToast({ title: '仅管理员可进入', icon: 'none' })
      return
    }
    wx.navigateTo({ url: '/pages/admin/booking-check/booking-check' })
  },
  goAdminCoaches() {
    if (!this.data.isAdmin) {
      wx.showToast({ title: '仅管理员可进入', icon: 'none' })
      return
    }
    wx.navigateTo({ url: '/pages/admin/coach-crud/coach-crud' })
  },
  goAdminNews() {
    if (!this.data.isAdmin) {
      wx.showToast({ title: '仅管理员可进入', icon: 'none' })
      return
    }
    wx.navigateTo({ url: '/pages/admin/news-crud/news-crud' })
  },
  async onInitData() {
    if (!this.data.isAdmin) {
      wx.showToast({ title: '仅管理员可操作', icon: 'none' })
      return
    }

    const ok = await new Promise((resolve) => {
      wx.showModal({
        title: '初始化演示数据',
        content: '将写入场地/教练/资讯的演示数据（若集合已有数据将跳过）。继续？',
        success: (res) => resolve(!!res.confirm),
        fail: () => resolve(false)
      })
    })
    if (!ok) return

    try {
      await callCloud('seed', { action: 'init' }, { loadingTitle: '初始化中' })
      wx.showToast({ title: '初始化完成', icon: 'success' })
    } catch (e) {}
  }
})
