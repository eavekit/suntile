// 评论后端：晴窗。list、submit、counts 是每个后端都有的；login、edit、remove 只在后台开了访客登录时用
// 先不带 Cookie 问一次。后台说要登录，才带着再问；没开登录的后台不收带 Cookie 的请求
const KEEP = 'sunpane-mine', WEEK = 7 * 864e5
const call = async (url, body, more) => {
  let res
  try { res = await fetch(url, { ...more, ...body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } }) } catch { throw new Error('连接失败，请稍后重试') }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(typeof data.detail === 'string' ? data.detail : '填写内容有误，请检查'), { status: res.status })
  return data
}
// 不用登录时，自己发的、还在审核的，只存在这个浏览器里，一周后不再显示
const mine = () => { try { return JSON.parse(localStorage.getItem(KEEP) || '[]').filter(one => one.item.time > Date.now() - WEEK) } catch { return [] } }
const keep = list => { try { localStorage.setItem(KEEP, JSON.stringify(list)) } catch {} }

export default server => {
  const base = server.replace(/\/$/, ''), WITH = { credentials: 'include' }, visitor = (path, body) => call(`${base}/v1/visitor${path}`, body, WITH)
  let token = '', own
  const ask = (path, before) => call(`${base}/v1/comments?${new URLSearchParams({ path, ...(before && { before }) })}`, null, own)
  const read = async (path, before) => {
    const page = await ask(path, before)
    if (own || !page.login || page.away) return page
    own = WITH
    // 带着 Cookie 就连不上，多半是后台的 api_origin 没写对。照样能看，只是不能写
    try { return await ask(path, before) } catch { own = undefined; return { ...page, open: false, away: true } }
  }
  return {
    async list(path, before) {
      const page = await read(path, before)
      if (!page.open && !page.away) return page
      token = page.token
      const every = () => page.items.flatMap(item => [item, ...item.replies]), shown = new Set(every().map(one => one.id))
      const home = new Map(page.items.flatMap(item => [item, ...item.replies].map(one => [one.id, item.id])))
      const kept = page.login ? [] : mine().filter(one => !shown.has(one.item.id))
      if (!page.login) keep(kept)
      const here = page.login ? page.waiting.map(one => ({ ...one, root: home.get(one.parent), pending: true, replies: [] })).reverse()
        : kept.filter(one => one.path === path).map(one => ({ ...one.item, root: one.root, pending: true, replies: [] }))
      if (!before) page.items.unshift(...here.filter(item => !item.root).reverse())
      for (const item of page.items) {
        item.replies.push(...here.filter(one => one.root === item.id))
        // 回复的是楼里另一条时，写上回复谁
        const names = new Map(item.replies.map(one => [one.id, one.nick]))
        for (const one of item.replies) one.to = names.get(one.parent)
      }
      for (const one of every()) one.avatar = one.face ? base + one.face : ''
      return page
    },
    async submit({ path, parent, root, nick, mail, link, text, website }) {
      if (!token) token = (await read(path)).token
      const send = () => call(`${base}/v1/comments`, { path, parent: parent || null, nick: nick || '', mail: mail || '', link: link || '', text, token, website: website || '' }, own)
      let done
      // 页面开了一天以上，换一张新的表单签名再发一次
      try { done = await send() } catch (error) { if (error.status !== 409) throw error; token = (await read(path)).token; done = await send() }
      if (done.state === 'pending' && nick) keep([...mine(), { path, root: root || null, item: done.item }])
      return { id: done.id, state: done.state }
    },
    counts: paths => call(`${base}/v1/counts`, { paths }),
    edit: (id, text) => call(`${base}/v1/comments/${id}/edit`, { text }, WITH),
    remove: id => call(`${base}/v1/comments/${id}/delete`, { key: '' }, WITH),
    login: {
      me: () => visitor('/me'),
      sendCode: mail => visitor('/mail', { mail }),
      enterCode: code => visitor('/mail/code', { code }),
      setName: name => visitor('/name', { name }),
      github: back => `${base}/v1/visitor/github?back=${encodeURIComponent(back)}`,
      face: path => path ? base + path : '',
      change: data => visitor('/me', data),
      newMail: mail => visitor('/me/mail', { mail }),
      newMailCode: code => visitor('/me/mail/code', { code }),
      leave: (all = false) => visitor('/out', { all }),
      remove: comments => visitor('/gone', { comments })
    }
  }
}
