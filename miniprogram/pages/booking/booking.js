const { callCloud } = require('../../utils/cloud')
const { formatDate, genHourlySlots } = require('../../utils/date')

Page({
  data: {
    venueId: '',
    venue: {},
    date: '',
    slots: [],
    bookedSlotsMap: {},
    selectedSlot: ''
  },
  onLoad(options) {
    const venueId = options.venueId || ''
    const date = formatDate(new Date())

    this.setData({
      venueId,
      date,
      slots: genHourlySlots(8, 22)
    })

    if (venueId) {
      this.loadVenue()
      this.loadBookedSlots()
    }
  },
  async loadVenue() {
    try {
      const res = await callCloud('venues', { action: 'get', id: this.data.venueId })
      this.setData({ venue: (res && res.data) || {} })
    } catch (e) {}
  },
  async loadBookedSlots() {
    try {
      const res = await callCloud('bookings', {
        action: 'listByVenueDate',
        venueId: this.data.venueId,
        date: this.data.date
      })

      const list = (res && res.list) || []
      const bookedSlotsMap = {}
      list.forEach((x) => {
        if (x.timeSlot) bookedSlotsMap[x.timeSlot] = true
      })

      // 如果当前选中的刚好被别人抢了，清掉
      const selectedSlot = bookedSlotsMap[this.data.selectedSlot] ? '' : this.data.selectedSlot

      this.setData({ bookedSlotsMap, selectedSlot })
    } catch (e) {}
  },
  onDateChange(e) {
    const date = e.detail.value
    this.setData({ date, selectedSlot: '' })
    this.loadBookedSlots()
  },
  onTapSlot(e) {
    const slot = e.currentTarget.dataset.slot
    const disabled = !!e.currentTarget.dataset.disabled
    if (disabled) return

    this.setData({
      selectedSlot: this.data.selectedSlot === slot ? '' : slot
    })
  },
  async onSubmit() {
    if (!this.data.venueId) {
      wx.showToast({ title: '缺少场地ID', icon: 'none' })
      return
    }
    if (!this.data.selectedSlot) {
      wx.showToast({ title: '请选择时间段', icon: 'none' })
      return
    }

    try {
      const res = await callCloud(
        'bookings',
        {
          action: 'create',
          venueId: this.data.venueId,
          date: this.data.date,
          timeSlot: this.data.selectedSlot
        },
        { loadingTitle: '提交预订' }
      )

      wx.showToast({ title: '预订成功', icon: 'success' })

      // 刷新已预订时间段
      await this.loadBookedSlots()

      // 跳转我的订单
      setTimeout(() => {
        wx.switchTab({ url: '/pages/my/my' })
      }, 600)

      return res
    } catch (e) {
      // 可能是冲突
      this.loadBookedSlots()
    }
  }
})
