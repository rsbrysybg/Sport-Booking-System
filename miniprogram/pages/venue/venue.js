const { callCloud } = require('../../utils/cloud')

Page({
  data: {
    venues: [],
    types: ['全部'],
    typeIndex: 0
  },
  onLoad() {
    this.loadTypes()
    this.loadVenues()
  },
  async loadTypes() {
    try {
      const res = await callCloud('venues', { action: 'typesStats' }, { showLoading: false })
      const list = (res && res.list) || []
      const types = ['全部', ...list.map((x) => x.type)]
      this.setData({ types })
    } catch (e) {}
  },
  async loadVenues() {
    const type = this.data.types[this.data.typeIndex]
    try {
      const res = await callCloud('venues', {
        action: 'list',
        type: type === '全部' ? '' : type,
        limit: 50
      })
      this.setData({ venues: (res && res.list) || [] })
    } catch (e) {}
  },
  onTypeChange(e) {
    const idx = Number(e.detail.value || 0)
    this.setData({ typeIndex: idx })
    this.loadVenues()
  },
  onTapVenue(e) {
    const id = e.currentTarget.dataset.id
    if (!id) return
    wx.navigateTo({ url: `/pages/booking/booking?venueId=${id}` })
  }
})
