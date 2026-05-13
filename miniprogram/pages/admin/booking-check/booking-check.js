const { callCloud } = require('../../../utils/cloud')
const { formatDate } = require('../../../utils/date')

const STATUS_TEXT = {
  pending: '待核销',
  verified: '已核销',
  canceled: '已取消'
}

Page({
  data: {
    date: '',
    list: []
  },
  onLoad() {
    this.setData({ date: formatDate(new Date()) })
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
  onRefresh() {
    this.loadList(true)
  },
  async loadList(showLoading = true) {
    try {
      const res = await callCloud(
        'bookings',
        {
          action: 'adminListByDate',
          date: this.data.date
        },
        { showLoading, loadingTitle: '加载订单' }
      )
      const list = ((res && res.list) || []).map((x) => ({
        ...x,
        statusText: STATUS_TEXT[x.status] || x.status || ''
      }))
      this.setData({ list })
    } catch (e) {}
  },
  async onVerify(e) {
    const id = e.currentTarget.dataset.id
    if (!id) return

    try {
      await callCloud('bookings', { action: 'verify', id }, { loadingTitle: '核销中' })
      wx.showToast({ title: '核销成功', icon: 'success' })
      this.loadList(false)
    } catch (e) {}
  }
})
