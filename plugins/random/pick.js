// 在文章页记下打开过这一篇；在随机那一页按轻重抽一篇过去。记录只在这台浏览器里，禁了存储就当什么都没看过
{
  const id = document.currentScript.dataset.id, now = Date.now()
  let seen = {}
  try { const old = JSON.parse(localStorage.getItem('seen')); if (old && typeof old === 'object' && !Array.isArray(old)) seen = old } catch {}
  const keep = () => { try { localStorage.setItem('seen', JSON.stringify(seen)) } catch {} }
  if (id) { seen[id] = now; keep() } else {
    const box = document.getElementById('random'), { rest, again, back } = box.dataset, all = [...box.querySelectorAll('a')]
    // 刚从哪篇过来的不抽，只有一篇时例外
    const others = all.filter(link => link.href !== document.referrer.replace(/[?#].*$/, '')), pool = others.length ? others : all
    const heavy = link => { const at = seen[link.dataset.id]; return link.dataset.w * (!at ? 1 : now - at < rest * 864e5 ? 0 : again) }
    const total = weights => weights.reduce((sum, w) => sum + w, 0)
    let weights = pool.map(heavy)
    // 都看过了就从头再来，只留最近打开的那一篇
    if (!total(weights)) { const last = Object.entries(seen).sort((a, b) => b[1] - a[1])[0]; seen = last ? { [last[0]]: last[1] } : {}; keep(); weights = pool.map(heavy) }
    if (!total(weights)) weights = pool.map(link => Number(link.dataset.w))
    let left = Math.random() * total(weights)
    const hit = pool.find((_, i) => weights[i] > 0 && (left -= weights[i]) < 0) ?? pool.findLast((_, i) => weights[i] > 0)
    location.replace(hit ? hit.href : new URL(back, location.href))
  }
}
