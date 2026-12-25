// 游戏机的外壳：菜单、按键、屏幕、最高分。每个游戏是单独的 play-<名字>.js，选中了才下载
(() => {
  const W = 160, H = 144, box = document.querySelector('.console'), canvas = box.querySelector('canvas'), ctx = canvas.getContext('2d', { willReadFrequently: true }), told = box.querySelector('output')
  const base = new URL('.', document.currentScript.src), root = document.documentElement, style = name => getComputedStyle(box).getPropertyValue(name).trim()
  // 生成时填进来：[名字, 标题, 分数的单位, 设置]
  const GAMES = __GAMES__, SHOWN = 3
  // 主题有自己的太阳、彩蛋、提示条和点阵字就跟着用，没有就用下面这份
  const night = matchMedia('(prefers-color-scheme: dark)'), motion = matchMedia('(prefers-reduced-motion: reduce)')
  const Light = window.Light ?? {
    dark: () => night.matches, still: motion, on: run => night.addEventListener('change', () => run(0, true)),
    at: () => { const hour = new Date().getHours() + new Date().getMinutes() / 60, t = night.matches ? (hour + 6) % 24 / 12 : (hour - 6) / 12; return t < 0 || t > 1 ? .78 : Math.min(.92, Math.max(.08, t)) },
    get: (store, key) => { try { return store.getItem(key) } catch { return null } }, set: (store, key, value) => { try { store.setItem(key, value) } catch {} }
  }
  const Egg = window.Egg, FONT = `12px ${style('--pixel') || 'sans-serif'}`, tell = text => { if (typeof toast === 'function') toast(text); else told.textContent = text }
  const made = {}, held = { left: false, right: false, up: false, down: false, a: false, b: false }
  let mode = 'menu', pick = 0, game = null, paused = false, done = null, ended = 0, loop = 0, last = 0, spare = 0

  // 分数只存在这台浏览器里
  const scores = () => { try { return JSON.parse(Light.get(localStorage, 'play')) ?? {} } catch { return {} } }
  const best = name => scores()[name] ?? 0

  // 主题没有小人时用的：16 格见方，脚踩在最下面一行
  const HEAD = ['......HHHH......', '.....HHHHHH.....', '.....HSSSSH.....', '.....SESSES.....', '.....SSSSSS.....'], BODY = { stand: ['....BBBBBBBB....', '...BBBBBBBBBB...', '...SBBBBBBBBS...', '.....BBBBBB.....'], fall: ['...SBBBBBBBBS...', '...BBBBBBBBBB...', '.....BBBBBB.....', '.....BBBBBB.....'] }
  const LEGS = { stand: ['.....LL..LL.....', '.....LL..LL.....', '.....KK..KK.....'], walk1: ['.....LL..LL.....', '....LL....LL....', '....KK....KK....'], walk2: ['......LLLL......', '......LLLL......', '......KKKK......'] }
  const person = (name, x, y, flip) => {
    const rows = [...HEAD, ...BODY[name === 'shrug' ? 'fall' : name] ?? BODY.stand, ...LEGS[name] ?? LEGS.stand]
    art(flip ? rows.map(row => [...row].reverse().join('')) : rows, { H: '#39406b', S: '#ffe0bd', E: '#14161f', B: '#5b74f0', L: '#5a6183', K: '#1b1f3b' }, x, y + 16 - rows.length)
  }
  // 小人的动作图，动作的序号写在样式里
  const me = new Image(), drawn = style('--f-stand') !== ''
  if (drawn) me.src = new URL('me.png', base).href
  const order = {}, pose = name => (order[name] ??= Number(getComputedStyle(root).getPropertyValue(`--f-${name}`)))
  const sprite = (name, x, y, flip) => {
    if (!drawn) return person(name, Math.round(x), Math.round(y), flip)
    if (!me.complete || !me.naturalWidth) return
    ctx.save(); ctx.translate(Math.round(x) + (flip ? 16 : 0), Math.round(y)); if (flip) ctx.scale(-1, 1)
    ctx.drawImage(me, pose(name) * 16, 0, 16, 16, 0, 0, 16, 16); ctx.restore()
  }

  // 点阵字先画在小画布上，把毛边去掉再贴过来
  let words = {}
  const write = (text, color) => (words[color + text] ??= (() => {
    const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })
    g.font = FONT; c.width = Math.max(1, Math.ceil(g.measureText(text).width)); c.height = 14
    g.font = FONT; g.fillStyle = color; g.textBaseline = 'alphabetic'; g.fillText(text, 0, 11)
    const image = g.getImageData(0, 0, c.width, 14)
    for (let i = 3; i < image.data.length; i += 4) image.data[i] = image.data[i] > 110 ? 255 : 0
    g.putImageData(image, 0, 0); return c
  })())
  // side：0 靠左，.5 居中，1 靠右
  const text = (value, x, y, color = ink(), side = 0, size = 1) => {
    if (Object.keys(words).length > 300) words = {}
    const c = write(String(value), color)
    ctx.drawImage(c, Math.round(x - c.width * size * side), Math.round(y), c.width * size, c.height * size)
  }
  const ink = () => (Light.dark() ? '#eaedff' : '#1b1f3b')
  const art = (rows, tone, x, y) => { x = Math.round(x); y = Math.round(y); rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (tone[row[i]]) { ctx.fillStyle = tone[row[i]]; ctx.fillRect(x + i, y + j, 1, 1) } }) }

  // 和网站同一片天：太阳在 t 的位置，光晕是抖动的点阵。算一次存着，太阳挪了一格才重画
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(n => (n + .5) / 16), rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
  const NOON = ['#fffef9', '#fff9e3', '#fff1c2', '#ffe596', '#ffc93c'].map(rgb), LOW = ['#fffef9', '#fff3ea', '#ffe2cf', '#ffcbab', '#ff8f50'].map(rgb), NIGHT = ['#0c1029', '#111840', '#182152', '#202c68', '#efeee0'].map(rgb)
  const skies = document.createElement('canvas'), pen = skies.getContext('2d')
  let sky = ''
  skies.width = W; skies.height = H
  const heaven = (t, night, floor = H) => {
    t = Math.round(t * 60) / 60
    const key = `${t}${night}${floor}`
    if (key !== sky) {
      sky = key
      const up = Math.sin(Math.PI * t), k = Math.min(1, up * 1.25), ramp = night ? NIGHT : LOW.map((c, i) => c.map((n, j) => Math.round(n + (NOON[i][j] - n) * k)))
      const sx = Math.round(14 + (W - 28) * t), sy = Math.round(62 - up * 34), image = pen.createImageData(W, H)
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const near = Math.hypot(x + .5 - sx, y + .5 - sy) < 9
        const step = near ? 4 : Math.min(3, Math.floor(Math.max(0, 1 - Math.hypot((x & ~1) - sx, (y & ~1) - sy) / 125) ** 1.5 * 3.3 * Math.min(1, (floor - y) / 50) + BAYER[(y >> 1 & 3) * 4 + (x >> 1 & 3)]))
        const i = (y * W + x) * 4, c = ramp[Math.max(0, step)]
        image.data[i] = c[0]; image.data[i + 1] = c[1]; image.data[i + 2] = c[2]; image.data[i + 3] = 255
      }
      pen.putImageData(image, 0, 0)
      if (night) for (let i = 0; i < 26; i++) { pen.fillStyle = i % 3 ? '#8c9ce0' : '#d6deff'; pen.fillRect(i * 61 % W, 18 + i * 37 % 70, 1, 1) }
    }
    ctx.drawImage(skies, 0, 0)
  }

  // 老掌机配色下，屏幕真的只剩四种绿
  const GREEN = ['#081820', '#346856', '#88c070', '#e0f8d0'].map(rgb)
  const develop = () => {
    if (!root.classList.contains('handheld')) return
    try {
      const image = ctx.getImageData(0, 0, W, H), d = image.data
      for (let i = 0; i < d.length; i += 4) { const light = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11, c = GREEN[light > 222 ? 3 : light > 135 ? 2 : light > 58 ? 1 : 0]; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2] }
      ctx.putImageData(image, 0, 0)
    } catch {}
  }

  const panel = (y, h) => { ctx.fillStyle = Light.dark() ? '#0c1029' : '#fffef9'; ctx.fillRect(16, y, W - 32, h); ctx.fillStyle = ink(); ctx.fillRect(16, y, W - 32, 2); ctx.fillRect(16, y + h - 2, W - 32, 2); ctx.fillRect(16, y, 2, h); ctx.fillRect(W - 18, y, 2, h) }
  // 一屏放得下三个，多了就翻，选中的总看得见
  let top = 0
  const from = () => (top = Math.max(Math.min(top, pick), pick - SHOWN + 1)), row = i => 44 + (i - from()) * 22
  const draw = () => {
    ctx.imageSmoothingEnabled = false
    if (mode === 'menu') {
      // 标题右边那片天是空的，太阳只在那里走，不压着字
      heaven(.68 + Light.at() * .14, Light.dark())
      text('玩一局', 14, 10, ink(), 0, 2)
      GAMES.forEach(([name, title, unit], i) => {
        const y = row(i)
        if (y < 44 || y > row(from() + SHOWN - 1)) return
        if (i === pick) { ctx.fillStyle = '#ffcd45'; ctx.fillRect(8, y, W - 16, 19) }
        const color = i === pick ? '#1b1f3b' : ink()
        text(title, 32, y + 3, color)
        if (best(name)) text(`${best(name)}${unit}`, W - 14, y + 3, color, 1)
      })
      sprite('stand', 11, row(pick) + 1)
      if (from() > 0) art(['...#...', '..###..', '.#####.', '#######'], { '#': ink() }, W / 2 - 3, 38)
      if (from() + SHOWN < GAMES.length) art(['#######', '.#####.', '..###..', '...#...'], { '#': ink() }, W / 2 - 3, 112)
      const had = Egg?.list().length
      if (Egg) for (let i = 0; i < Egg.total; i++) { ctx.fillStyle = i < had ? Light.dark() ? '#ff7a59' : '#d95a3c' : Light.dark() ? '#38427a' : '#ccd8f8'; ctx.fillRect(W / 2 - Egg.total * 5 + i * 10 + 2, 126, 6, 6) }
    } else {
      game.draw()
      if (done) {
        panel(32, 80)
        text(done.fresh ? '新纪录' : done.title, W / 2, 40, done.fresh ? Light.dark() ? '#ff9d8a' : '#c8321f' : ink(), .5)
        text(`${done.score}${game.unit}`, W / 2, 54, ink(), .5, 2)
        text(done.fresh ? 'A 再来' : `最高 ${best(game.name)}`, W / 2, done.fresh ? 90 : 82, ink(), .5)
        if (!done.fresh) text('A 再来', W / 2, 95, ink(), .5)
      } else if (paused) { panel(56, 32); text('暂停', W / 2, 65, ink(), .5) }
    }
    develop()
  }

  // 每秒走 60 步，画面慢了就多走几步补上
  const tick = now => {
    loop = 0
    if (mode !== 'game' || paused || done) return draw()
    spare = Math.min(100, spare + now - last); last = now
    while (spare >= 1000 / 60 && !done) { spare -= 1000 / 60; game.tick() }
    draw(); if (!loop) loop = requestAnimationFrame(tick)
  }
  const wake = () => { if (loop) return; last = performance.now(); loop = requestAnimationFrame(tick) }
  const mark = () => box.classList.toggle('on', mode === 'game' && !paused && !done)
  const drop = () => { for (const key in held) held[key] = false; finger = null }

  // 浏览器会记住下载失败的模块，再试时换个地址
  let tries = 0
  const load = name => (made[name] ??= import(new URL(`play-${name}.js${tries ? `?${tries}` : ''}`, base).href).then(one => one.default, error => { delete made[name]; tries++; throw error }))
  let asked = 0
  const start = async name => {
    const mine = ++asked
    let one
    try { one = await load(name) } catch { tell('没下载成功，再试一次'); return }
    if (mine !== asked) return
    drop(); mode = 'game'; paused = false; done = null; spare = 0; { const [, , unit, set] = GAMES.find(([id]) => id === name); game = { ...one.start(play, set), name, unit } } mark(); wake()
    // 手机矮，按键露不全就往下挪一点
    const low = box.getBoundingClientRect().bottom + 12 - innerHeight
    if (low > 0 && innerWidth < 700) scrollBy({ top: low, behavior: Light.still.matches ? 'auto' : 'smooth' })
  }
  const menu = () => { asked++; mode = 'menu'; game = null; paused = false; done = null; drop(); mark(); wake() }
  const pause = on => { if (mode !== 'game' || done || paused === on) return; paused = on; drop(); mark(); wake() }
  const over = (score, title = '') => {
    const all = scores(), fresh = score > (all[game.name] ?? 0)
    if (fresh) Light.set(localStorage, 'play', JSON.stringify({ ...all, [game.name]: score }))
    done = { score, title, fresh }; ended = performance.now(); drop(); mark(); told.textContent = `${score}${game.unit}${fresh ? '，新纪录' : ''}`
  }

  const press = key => {
    if (mode === 'menu') {
      if (key === 'up' || key === 'down') { pick = (pick + (key === 'up' ? GAMES.length - 1 : 1)) % GAMES.length; told.textContent = GAMES[pick][1]; wake() } else if (key === 'a' || key === 'start') start(GAMES[pick][0])
      return
    }
    if (key === 'select') return menu()
    if (done) { if (performance.now() - ended > 450) { if (key === 'a' || key === 'start') start(game.name); else if (key === 'b') menu() } return }
    if (paused) { if (key === 'a' || key === 'start') pause(false); return }
    if (game.press?.(key)) return wake()
    if (key === 'start') pause(true)
  }

  // 游戏拿得到的都在这里
  const play = { W, H, ctx, held, text, ink, art, sprite, heaven, over, dark: () => Light.dark(), still: () => Light.still.matches, get finger() { return finger } }

  // 键盘。开着游戏时字母键归游戏，不再切换页面
  const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', ' ': 'a', z: 'a', x: 'b', b: 'b', Enter: 'start', Escape: 'select', p: 'start', a: 'left', d: 'right', w: 'up', s: 'down' }
  const seen = () => { const { top, bottom } = canvas.getBoundingClientRect(); return bottom > 100 && top < innerHeight - 100 }
  addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open], .shade:not([hidden])') || event.target.closest?.('a, button, input') || !seen()) return
    const name = event.key.length === 1 ? event.key.toLowerCase() : event.key, key = KEYS[name]
    // 游戏里没用到的字母也拦下，不然会跳去别的页面，这一局就没了
    if (mode === 'game' && !key && /^[a-z]$/.test(name)) return event.stopImmediatePropagation()
    if (!key || (mode === 'menu' && /^[a-z]$/.test(name))) return
    event.preventDefault()
    if (mode === 'game') event.stopImmediatePropagation()
    if (event.repeat && !(game?.repeat && key in held)) return
    if (key in held) held[key] = true
    press(key)
  }, true)
  addEventListener('keyup', event => { const key = KEYS[event.key.length === 1 ? event.key.toLowerCase() : event.key]; if (key in held) held[key] = false })

  // 屏幕下面的按键。手指按着十字键可以直接滑到另一边
  const LETTER = { up: 'U', down: 'D', left: 'L', right: 'R', a: 'A', b: 'B' }
  const push = key => { if (mode === 'menu' && LETTER[key] && Egg?.feed(LETTER[key])) return; press(key) }
  const cross = box.querySelector('.cross')
  let thumb = null
  const steer = event => {
    const { left, top, width } = cross.getBoundingClientRect(), dx = event.clientX - left - width / 2, dy = event.clientY - top - width / 2
    const key = Math.hypot(dx, dy) < 10 ? null : Math.abs(dx) > Math.abs(dy) ? dx < 0 ? 'left' : 'right' : dy < 0 ? 'up' : 'down'
    if (key === (cross.dataset.to ?? null)) return
    for (const one of ['left', 'right', 'up', 'down']) held[one] = one === key
    if (key) cross.dataset.to = key; else delete cross.dataset.to
    if (key) push(key)
  }
  const lift = event => { if (event.pointerId !== thumb) return; thumb = null; delete cross.dataset.to; for (const one of ['left', 'right', 'up', 'down']) held[one] = false }
  cross.addEventListener('pointerdown', event => { event.preventDefault(); thumb = event.pointerId; cross.setPointerCapture(thumb); steer(event) })
  cross.addEventListener('pointermove', event => { if (event.pointerId === thumb) steer(event) })
  cross.addEventListener('pointerup', lift); cross.addEventListener('pointercancel', lift)
  box.querySelectorAll('[data-press]').forEach(button => {
    const key = button.dataset.press, up = () => { button.classList.remove('down'); if (key in held) held[key] = false }
    button.addEventListener('pointerdown', event => { event.preventDefault(); button.classList.add('down'); if (key in held) held[key] = true; push(key) })
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) button.addEventListener(type, up)
    // 读屏软件只会发 click
    button.addEventListener('click', event => { if (event.detail === 0) push(key) })
  })
  box.addEventListener('contextmenu', event => event.preventDefault())

  // 直接点屏幕：菜单里选游戏，游戏里拖着走
  let finger = null
  const spot = event => { const { left, top, width, height } = canvas.getBoundingClientRect(); return [(event.clientX - left) / width * W, (event.clientY - top) / height * H] }
  canvas.addEventListener('click', event => {
    if (mode !== 'menu') return
    const [, y] = spot(event), i = GAMES.findIndex((_, n) => n >= from() && n < from() + SHOWN && y >= row(n) - 1 && y < row(n) + 21)
    if (i >= 0) { pick = i; wake(); start(GAMES[i][0]); return }
    // 点名单上面、下面，翻一屏
    const page = Math.max(0, Math.min(GAMES.length - SHOWN, from() + (y < row(from()) ? -SHOWN : SHOWN)))
    if (page !== from()) { pick = top = page; told.textContent = GAMES[pick][1]; wake() }
  })
  canvas.addEventListener('pointerdown', event => {
    if (mode !== 'game') return
    if (done || paused) return press('a')
    canvas.setPointerCapture(event.pointerId); finger = spot(event); game.touch?.(...finger, true); wake()
  })
  canvas.addEventListener('pointermove', event => { if (finger && mode === 'game' && !paused && !done) { finger = spot(event); game.touch?.(...finger, false) } })
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { finger = null })

  // 走开了就暂停，回来不会已经输了
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true) })
  addEventListener('blur', () => pause(true))
  document.querySelectorAll('dialog').forEach(dialog => dialog.addEventListener('show', () => pause(true)))
  document.querySelector('[data-side-open]')?.addEventListener('click', () => pause(true))
  new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) pause(true) }).observe(canvas)

  const fit = () => {
    const wide = innerWidth >= 1160, room = box.parentElement.clientWidth, sides = Number(style('--beside')) || (wide ? 460 : innerWidth < 700 ? 30 : 66)
    const z = Math.min((room - sides) / W, (innerHeight - (Number(style('--below')) || (wide ? 262 : 420))) / H, 5)
    box.style.setProperty('--z', innerWidth < 700 ? Math.floor(Math.max(1.5, (room - sides) / W) * 4) / 4 : Math.max(2, Math.floor(z)))
  }
  fit(); addEventListener('resize', fit)
  Light.on((t, turned) => { if (turned) { sky = ''; words = {} } if (mode === 'menu' || paused || done || turned) wake() })
  addEventListener('egg', wake)
  me.onload = wake
  document.fonts.load(FONT, '玩一局').catch(() => {}).then(() => { words = {}; wake() })
  wake()

})()
