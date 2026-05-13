App({
  globalData: {
    openid: '',
    user: null
  },
  onLaunch() {
    if (!wx.cloud) {
      wx.showToast({ title: '基础库过低，无法使用云开发', icon: 'none' })
      return
    }

    wx.cloud.init({
      traceUser: true
    })

    this.ensureLogin()
  },
  async ensureLogin() {
    try {
      const res = await wx.cloud.callFunction({
        name: 'login',
        data: {}
      })

      const { openid, user } = (res && res.result) || {}
      this.globalData.openid = openid || ''
      this.globalData.user = user || null
    } catch (e) {
      console.error('[login] failed:', e)
      wx.showToast({ title: '登录失败', icon: 'none' })
    }
  }
})
