// 评论后端：Twikoo。换后端时另写一个同样导出 list、submit、counts 的文件，页面不用动
const call = async (server, event, body) => {
  let token = null
  try { token = localStorage.getItem('twikoo-access-token') } catch {}
  const res = await fetch(server, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event, ...body, ...(token && { accessToken: token }) }), signal: AbortSignal.timeout(10000) })
  const data = await res.json()
  if (data.accessToken) try { localStorage.setItem('twikoo-access-token', data.accessToken) } catch {}
  if (data.code && data.code !== 0) throw new Error(data.message || '评论服务返回错误，请稍后重试')
  return data
}
const note = item => ({ id: item.id, nick: item.nick, avatar: item.avatar, link: item.link, html: item.comment, time: item.created, owner: Boolean(item.master), parent: item.pid || null, to: item.ruser, pending: Boolean(item.isSpam), replies: (item.replies || []).map(note) })
const escape = text => text.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
// 只认代码和换行，其余原样显示
const markup = text => escape(text).split(/(```[\s\S]*?```)/).map((part, i) => (i % 2 ? `<pre><code>${part.slice(3, -3).replace(/^\w*\n/, '')}</code></pre>` : part.trim() && `<p>${part.trim().replace(/`([^`\n]+)`/g, '<code>$1</code>').replace(/\n{2,}/g, '</p><p>').replace(/\n/g, '<br>')}</p>`)).join('')

export default server => ({
  async list(path, before) {
    const data = await call(server, 'COMMENT_GET', { url: path, ...(before && { before }) }), items = (data.data || []).map(note)
    return { open: true, count: data.count ?? items.length, items, next: data.more && items.length ? items.at(-1).time : null }
  },
  async submit({ path, parent, root, nick, mail, link, text, website }) {
    if (website) return { state: 'pending' }
    const { id } = await call(server, 'COMMENT_SUBMIT', { url: path, href: location.href, title: document.title, ua: navigator.userAgent, nick, mail, link, comment: markup(text), markdown: text, ...(root && { rid: root, pid: parent || root }) })
    // 开了人工审核时，新评论只有本人看得见
    const { items } = await this.list(path), all = items.flatMap(item => [item, ...item.replies])
    return { id, state: all.find(item => item.id === id)?.pending ? 'pending' : 'public' }
  },
  async counts(paths) {
    const { data } = await call(server, 'GET_COMMENTS_COUNT', { urls: paths, includeReply: true })
    return Object.fromEntries((data || []).map(row => [row.url, row.count]))
  }
})
