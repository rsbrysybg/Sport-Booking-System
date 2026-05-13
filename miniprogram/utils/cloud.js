function callCloud(name, data = {}, options = {}) {
  const { showLoading = true, loadingTitle = '加载中' } = options

  if (showLoading) {
    wx.showLoading({ title: loadingTitle, mask: true })
  }

  return wx.cloud
    .callFunction({ name, data })
    .then((res) => {
      return res && res.result
    })
    .catch((e) => {
      console.error(`[cloud] ${name} failed:`, e)
      wx.showToast({ title: '请求失败', icon: 'none' })
      throw e
    })
    .finally(() => {
      if (showLoading) wx.hideLoading()
    })
}

module.exports = {
  callCloud
}
