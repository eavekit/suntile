// 公告：在起止日期里、没被关掉过，才露出来。日期按北京时间，两头都算
{
  const box = document.querySelector('[data-notice]'), { notice, from, to } = box.dataset, today = new Date(Date.now() + 8 * 36e5).toISOString().slice(0, 10)
  let shut = null
  try { shut = localStorage.getItem('notice') } catch {}
  box.hidden = shut === notice || Boolean(from && today < from) || Boolean(to && today > to)
  box.querySelector('[data-notice-close]').addEventListener('click', () => { box.hidden = true; try { localStorage.setItem('notice', notice) } catch {} })
}
