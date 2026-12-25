// 在浏览器里按关键词找，几个词都要有
(() => {
  const field = document.getElementById('find'), hits = document.getElementById('hits')
  const all = fetch('/search.json').then(res => res.json())
  field.addEventListener('input', async () => {
    const words = field.value.trim().toLowerCase().split(/\s+/).filter(Boolean), score = item => {
      const parts = [item.t, item.k, item.s, item.x].map(text => (text ?? '').toLowerCase()), got = words.map(word => parts.findIndex(text => text.includes(word)))
      return got.includes(-1) ? 0 : got.reduce((sum, i) => sum + 4 - i, 0)
    }
    const found = words.length ? (await all).map(item => [score(item), item]).filter(([n]) => n).sort((a, b) => b[0] - a[0]).slice(0, 20) : []
    hits.replaceChildren(...found.map(([, item]) => { const li = document.createElement('li'), a = document.createElement('a'), p = document.createElement('p'); a.href = item.u; a.textContent = item.t; p.textContent = item.s ?? ''; li.append(a, p); return li }))
  })
})()
