// 主题没画评论框时用的。评论内容只当文字显示，不放任何 HTML
const box = document.getElementById('comments'), { path, server, adapter, zone } = box.dataset, form = box.querySelector('form'), list = box.querySelector('ol'), say = form.querySelector('output')
const api = (await import(new URL(adapter, document.baseURI))).default(server)
let door // 后台开了访客登录才有
const el = (tag, text) => { const node = document.createElement(tag); if (text) node.textContent = text; return node }
const draw = item => {
  const li = el('li'), time = el('time', new Date(item.time).toLocaleDateString('sv', { timeZone: zone })), text = el('p', new DOMParser().parseFromString(item.html || '', 'text/html').body.textContent)
  li.append(el('b', item.nick), ' ', time, item.pending ? ' 审核中' : '', ...(door && item.mine ? door.own(item, text) : []), text)
  if (item.replies?.length) { const inner = el('ol'); inner.append(...item.replies.map(draw)); li.append(inner) }
  return li
}
const load = async () => {
  try {
    const page = await api.list(path)
    if (page.open === false && !page.away) return box.remove()
    if (page.login && !door) door = (await import('./comments-login.js')).default({ form, login: api.login, edit: api.edit, remove: api.remove, changed: load })
    await door?.look(page.away)
    list.replaceChildren(...page.items.map(draw))
  } catch { list.replaceChildren(el('li', '评论加载失败')) }
}
form.addEventListener('submit', async event => {
  event.preventDefault()
  const data = Object.fromEntries(new FormData(form)), button = event.submitter
  if (button) button.disabled = true
  try { const { state } = await api.submit({ path, ...data }); form.text.value = ''; say.textContent = state === 'public' ? '评论已发布' : '评论已提交，审核后显示'; await load() } catch (error) { if (door && error.status === 401) await door.look(); say.textContent = error.message || '发送失败，请稍后重试' }
  if (button) button.disabled = false
})
load()
