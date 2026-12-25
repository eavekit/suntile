// 公告：每位访客只看到一次，换页、刷新、退回来都不再有，关没关都一样；换了内容才再来一次。日期按网站的时区，没写就是北京时间，两头都算
{
  const box = document.querySelector('[data-notice]'), { notice, from, to, zone = 'Asia/Shanghai' } = box.dataset
  const meet = () => {
    // 在后台打开的页，等人真的看到了再算
    if (document.visibilityState !== 'visible') return
    document.removeEventListener('visibilitychange', meet)
    const today = new Date(Date.now()).toLocaleDateString('sv', { timeZone: zone })
    if ((from && today < from) || (to && today > to)) return
    let seen = false, kept = false
    try { seen = localStorage.getItem('notice') === notice; if (!seen) { localStorage.setItem('notice', notice); kept = localStorage.getItem('notice') === notice } } catch {}
    // 记不下来的浏览器，只在进站的第一页出现：从站内过来的、刷新的、退回来的都不算
    const inside = () => document.referrer.startsWith(`${location.origin}/`) || ['reload', 'back_forward'].includes(performance.getEntriesByType('navigation')[0]?.type)
    box.hidden = seen || (!kept && inside())
  }
  document.addEventListener('visibilitychange', meet); meet()
  box.querySelector('[data-notice-close]').addEventListener('click', () => { box.hidden = true })
  // 离开就收起来，按返回键回来时不还举着
  addEventListener('pagehide', () => { box.hidden = true })
}
