const { callCloud } = require('../../utils/cloud')

Page({
  data: {
    types: ['全部'],
    typeIndex: 0,
    venues: [],
    markers: [],
    center: {
      latitude: 39.9042,
      longitude: 116.4074
    },
    scale: 12
  },
  onLoad() {
    this.loadTypes()
    this.initCenter()
    this.loadVenues()
  },
  async initCenter() {
    try {
      const loc = await new Promise((resolve, reject) => {
        wx.getLocation({ type: 'gcj02', success: resolve, fail: reject })
      })
      this.setData({
        center: {
          latitude: loc.latitude,
          longitude: loc.longitude
        }
      })
    } catch (e) {
      // 取不到定位就用默认中心点
    }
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
        limit: 200
      })

      const venues = (res && res.list) || []
      const markers = venues
        .filter((v) => v.location && v.location.latitude && v.location.longitude)
        .map((v, idx) => {
          return {
            id: idx + 1,
            venueId: v._id,
            latitude: v.location.latitude,
            longitude: v.location.longitude,
            title: v.name,
            width: 34,
            height: 34,
            callout: {
              content: `${v.name}\n¥${v.pricePerHour}/h`,
              display: 'BYCLICK',
              padding: 8,
              borderRadius: 8
            }
          }
        })

      // 若有场馆数据，以第一个为中心
      if (markers.length > 0) {
        this.setData({
          center: { latitude: markers[0].latitude, longitude: markers[0].longitude },
          scale: 13
        })
      }

      this.setData({ venues, markers })
    } catch (e) {}
  },
  onTypeChange(e) {
    const idx = Number(e.detail.value || 0)
    this.setData({ typeIndex: idx })
    this.loadVenues()
  },
  onMarkerTap(e) {
    const markerId = e.detail.markerId
    const marker = this.data.markers.find((m) => m.id === markerId)
    if (!marker || !marker.venueId) return

    wx.navigateTo({
      url: `/pages/booking/booking?venueId=${marker.venueId}`
    })
  }
})
