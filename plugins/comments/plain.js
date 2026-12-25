// 主题没画评论框时用的。评论内容只当文字显示，不放任何 HTML
const box = document.getElementById('comments'), { path, server, adapter } = box.dataset, form = box.querySelector('form'), list = box.querySelector('ol'), say = box.querySelector('output')
const api = (await import(new URL(adapter, document.baseURI))).default(server)
const el = (tag, text) => { const node = document.createElement(tag); if (text) node.textContent = text; return node }
const draw = item => {
  const li = el('li'), time = el('time', new Date(item.time).toLocaleDateString('sv')), text = el('p', new DOMParser().parseFromString(item.html || '', 'text/html').body.textContent)
  li.append(el('b', item.nick), ' ', time, item.pending ? ' 审核中' : '', text)
  if (item.replies?.length) { const inner = el('ol'); inner.append(...item.replies.map(draw)); li.append(inner) }
  return li
}
const load = async () => {
  try { const page = await api.list(path); if (page.open === false) box.remove(); else list.replaceChildren(...page.items.map(draw)) } catch { list.replaceChildren(el('li', '评论没连上')) }
}
form.addEventListener('submit', async event => {
  event.preventDefault()
  const data = Object.fromEntries(new FormData(form)), button = form.querySelector('button')
  button.disabled = true
  try { const { state } = await api.submit({ path, ...data }); form.text.value = ''; say.textContent = state === 'public' ? '发出去了' : '收到了，审核后显示'; await load() } catch (error) { say.textContent = error.message || '没发出去，稍后再试' }
  button.disabled = false
})
load()
