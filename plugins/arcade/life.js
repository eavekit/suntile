// 生命游戏：点格子放细胞，开始键让它们演化，B 换一个开局
export default {
  title: '生命游戏', words: '第代活全灭滑翔机脉冲星飞船随机空白',
  start(play, { sets }) {
    const { W, ctx, text, ink } = play, COLS = 32, ROWS = 24, S = 5, BAR = ROWS * S
    // 开局：[图案, 左边第几列, 上面第几行]，图案一行一段，# 是活的
    const OWN = [
      { name: '滑翔机', art: [['.#. ..# ###', 3, 2], ['.#. ..# ###', 13, 5], ['.#. ..# ###', 5, 13]] },
      { name: '脉冲星', art: [['..###...###.. ............. #....#.#....# #....#.#....# #....#.#....# ..###...###.. ............. ..###...###.. #....#.#....# #....#.#....# #....#.#....# ............. ..###...###..', 9, 5]] },
      { name: '飞船', art: [['.#..# #.... #...# ####.', 22, 4], ['.#..# #.... #...# ####.', 26, 15]] },
      { name: '随机' }, { name: '空白', art: [] }
    ]
    // 设置里的 sets 写自带开局的名字，或者自己画一个
    const SETS = sets?.map(one => OWN.find(own => own.name === one) ?? one) ?? OWN
    let set = 0, map, age = 0, run = false, clock = 0, brush = null, cursor = null
    const count = () => map.reduce((sum, cell) => sum + cell, 0)
    const deal = () => {
      map = new Uint8Array(COLS * ROWS); age = clock = 0; run = false
      const list = SETS[set].art
      if (!list) map = map.map(() => Math.random() < .3)
      else for (const [art, x, y] of list) art.split(' ').forEach((line, j) => [...line].forEach((c, i) => { if (c === '#') map[(y + j) * COLS + x + i] = 1 }))
    }
    // 四边是连着的。写了 skew 的开局把邻居数错：从格子自己往右下数三格，没有以它为中心
    const step = () => {
      const off = SETS[set].skew ? 0 : -1, next = new Uint8Array(map.length)
      let same = true
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const i = y * COLS + x
        let n = -map[i]
        for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) n += map[(y + dy + off + ROWS) % ROWS * COLS + (x + dx + off + COLS) % COLS]
        next[i] = n === 3 || (n === 2 && map[i]) ? 1 : 0
        if (next[i] !== map[i]) same = false
      }
      if (same) { run = false; return }
      map = next; age++
    }
    const INK = [[255, 122, 89], [255, 194, 71], [79, 200, 139]], hue = Array.from({ length: COLS }, (_, x) => { const k = x / (COLS - 1) * 2, a = INK[k < 1 ? 0 : 1], b = INK[k < 1 ? 1 : 2], m = k < 1 ? k : k - 1; return `rgb(${a.map((n, i) => Math.round(n + (b[i] - n) * m))})` })

    const tick = () => { if (run && ++clock % 8 === 0) step() }
    const draw = () => {
      const dark = play.dark()
      ctx.fillStyle = dark ? '#0c1029' : '#fffef9'; ctx.fillRect(0, 0, W, 144)
      ctx.fillStyle = dark ? '#1a2148' : '#e4e8f4'
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) ctx.fillRect(x * S + 2, y * S + 2, 1, 1)
      ctx.fillStyle = dark ? '#04061a' : '#ccd8f8'
      map.forEach((cell, i) => { if (cell) ctx.fillRect(i % COLS * S + 1, Math.floor(i / COLS) * S + 1, S, S) })
      map.forEach((cell, i) => { if (cell) { ctx.fillStyle = hue[i % COLS]; ctx.fillRect(i % COLS * S, Math.floor(i / COLS) * S, S - 1, S - 1) } })
      if (cursor) { const [x, y] = cursor; ctx.strokeStyle = ink(); ctx.lineWidth = 1; ctx.strokeRect(x * S - .5, y * S - .5, S, S) }
      ctx.fillStyle = dark ? '#1a2148' : '#ffffff'; ctx.fillRect(0, BAR, W, 24); ctx.fillStyle = ink(); ctx.fillRect(0, BAR, W, 2)
      const alive = count()
      text(age ? `第 ${age} 代` : SETS[set].name, 5, BAR + 6); text(alive ? `活 ${alive}` : '全灭', 106, BAR + 6, ink(), .5)
      if (run) { ctx.fillRect(W - 15, BAR + 8, 3, 9); ctx.fillRect(W - 9, BAR + 8, 3, 9) } else for (let i = 0; i < 5; i++) ctx.fillRect(W - 14 + i * 2, BAR + 8 + i, 2, 9 - i * 2)
    }
    const flip = (x, y, value) => { if (x >= 0 && x < COLS && y >= 0 && y < ROWS) map[y * COLS + x] = value }
    const press = key => {
      if (key === 'start') run = !run
      else if (key === 'b') { set = (set + 1) % SETS.length; deal() } else if (key === 'a') { cursor ??= [16, 12]; flip(...cursor, map[cursor[1] * COLS + cursor[0]] ? 0 : 1) } else {
        cursor ??= [16, 12]
        cursor = [(cursor[0] + (key === 'right') - (key === 'left') + COLS) % COLS, (cursor[1] + (key === 'down') - (key === 'up') + ROWS) % ROWS]
      }
      return true
    }
    // 手指划得快时，把中间漏掉的格子补上
    let was
    const touch = (px, py, first) => {
      const x = Math.floor(px / S), y = Math.floor(py / S)
      if (first) { cursor = null; if (y >= ROWS) { brush = null; run = !run; return } if (x < 0 || x >= COLS || y < 0) return; brush = map[y * COLS + x] ? 0 : 1; was = [x, y] }
      if (brush === null) return
      const far = Math.max(1, Math.abs(x - was[0]), Math.abs(y - was[1]))
      for (let i = 0; i <= far; i++) flip(Math.round(was[0] + (x - was[0]) * i / far), Math.round(was[1] + (y - was[1]) * i / far), brush)
      was = [x, y]
    }
    deal()
    return { tick, draw, press, touch, repeat: true }
  }
}
