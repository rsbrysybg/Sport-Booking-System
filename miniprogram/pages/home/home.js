const { callCloud } = require('../../utils/cloud')

Page({
  data: {
    banners: [],
    venues: [],
    typeStats: []
  },
  onLoad() {
    this.loadData()
  },
  onShow() {
    // 返回首页时刷新一次，确保数据最新
    this.loadData(false)
  },
  async loadData(showLoading = true) {
    try {
      const [bannerRes, listRes, statsRes] = await Promise.all([
        callCloud('venues', { action: 'list', bannerOnly: true, limit: 5 }, { showLoading, loadingTitle: '加载首页' }),
        callCloud('venues', { action: 'list', limit: 5 }, { showLoading: false }),
        callCloud('venues', { action: 'typesStats' }, { showLoading: false })
      ])

      const banners = (bannerRes && bannerRes.list) || []
      const venues = (listRes && listRes.list) || []
      const typeStats = (statsRes && statsRes.list) || []

      this.setData({
        venues,
        banners,
        typeStats
      })

      this.drawPieChart(typeStats)
    } catch (e) {
      // 已在 callCloud 内 toast
    }
  },
  onTapVenue(e) {
    const id = e.currentTarget.dataset.id
    if (!id) return
    wx.navigateTo({
      url: `/pages/booking/booking?venueId=${id}`
    })
  },
  async drawPieChart(typeStats) {
    if (!typeStats || typeStats.length === 0) return

    // 简易饼图：仅用于加分展示（不引入第三方库）
    const query = wx.createSelectorQuery().in(this)
    query
      .select('#typeChart')
      .fields({ node: true, size: true })
      .exec((res) => {
        const info = res && res[0]
        if (!info || !info.node) return

        const canvas = info.node
        const ctx = canvas.getContext('2d')

        const dpr = wx.getSystemInfoSync().pixelRatio
        canvas.width = info.width * dpr
        canvas.height = info.height * dpr
        ctx.scale(dpr, dpr)

        const w = info.width
        const h = info.height
        const cx = w / 2
        const cy = h / 2
        const r = Math.min(w, h) * 0.33

        const total = typeStats.reduce((sum, x) => sum + (x.count || 0), 0) || 1
        const colors = ['#0ea5e9', '#22c55e', '#f97316', '#a855f7', '#ef4444', '#14b8a6']

        ctx.clearRect(0, 0, w, h)

        let start = -Math.PI / 2
        typeStats.forEach((item, idx) => {
          const value = item.count || 0
          const angle = (value / total) * Math.PI * 2
          const end = start + angle

          ctx.beginPath()
          ctx.moveTo(cx, cy)
          ctx.arc(cx, cy, r, start, end)
          ctx.closePath()
          ctx.fillStyle = colors[idx % colors.length]
          ctx.fill()

          start = end
        })

        // 中心留白
        ctx.beginPath()
        ctx.arc(cx, cy, r * 0.55, 0, Math.PI * 2)
        ctx.fillStyle = '#ffffff'
        ctx.fill()

        ctx.fillStyle = '#111827'
        ctx.font = '14px sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText('类型', cx, cy - 10)
        ctx.fillStyle = '#6b7280'
        ctx.fillText(String(typeStats.length), cx, cy + 14)
      })
  }
})
