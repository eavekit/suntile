// 接阳光：接住掉下来的光，躲开乌云。连着接，分数翻倍；接到小太阳就戴上墨镜，五秒不怕乌云
export default {
  title: '接阳光', words: '天黑了×',
  start(play) {
    const { W, ctx, held, text, art, sprite, heaven, over } = play, FLOOR = 126, DAY = 60 * 45
    const LIGHT = ['..#..', '.#o#.', '#ooo#', '.#o#.', '..#..'], BIG = ['....#....', '.#.....#.', '...###...', '..#ooo#..', '#.#ooo#.#', '..#ooo#..', '...###...', '.#.....#.', '....#....']
    const CLOUD = ['.....####.....', '...#######....', '..##########..', '.############.', '##############', '##############', '.oooooooooooo.'], HEART = ['.###.', '#####', '#####', '#####', '.###.']
    let x = W / 2, face = 1, going = false, items = [], notes = [], time = 0, wait = 40, score = 0, combo = 0, lives = 3, hurt = 0, cool = 0
    const times = () => Math.min(4, 1 + Math.floor(combo / 8))

    const tick = () => {
      time++; if (hurt) hurt--; if (cool) cool--
      const { finger } = play, want = finger ? (Math.abs(finger[0] - x) > 2 ? Math.sign(finger[0] - x) : 0) : held.right - held.left
      going = want !== 0
      if (going) { face = want; x = Math.max(7, Math.min(W - 7, x + want * 1.8)) }

      const hard = Math.min(1, time / (60 * 90))
      if (--wait <= 0) {
        wait = 44 - hard * 24 + Math.random() * 14
        const roll = Math.random(), clouds = items.filter(one => one.kind === 'cloud').length
        const kind = roll < .16 + hard * .22 && clouds < 4 && time > 240 ? 'cloud' : roll > .965 && !cool ? 'big' : 'light'
        items.push({ kind, x: 10 + Math.random() * (W - 20), y: -8, v: (kind === 'cloud' ? .6 : .75) + hard * .95 + Math.random() * .25, sway: Math.random() * 6 })
      }
      for (const one of items) {
        one.y += one.v
        if (one.kind === 'cloud') one.x = Math.max(8, Math.min(W - 8, one.x + Math.sin(time / 40 + one.sway) * .4))
        const wide = one.kind === 'cloud' ? 9 : one.kind === 'big' ? 11 : 9
        if (one.y > FLOOR - 15 && one.y < FLOOR + 1 && Math.abs(one.x - x) < wide) {
          if (one.kind === 'cloud') {
            if (cool) { one.gone = true; add(5, one) } else if (!hurt) { one.gone = true; lives--; hurt = 100; combo = 0; if (!lives) return over(score, '天黑了') }
          } else {
            one.gone = true; combo++
            if (one.kind === 'big') { cool = 300; add(5, one) } else add(1, one)
          }
        } else if (one.y > FLOOR) { one.gone = true; if (one.kind === 'light') combo = 0 }
      }
      items = items.filter(one => !one.gone)
      notes = notes.filter(one => ++one.age < 36)
    }
    const add = (n, at) => { score += n * times(); notes.push({ text: `+${n * times()}`, x: at.x, y: FLOOR - 26, age: 0 }) }

    // 一天 45 秒，白天黑夜轮着来
    const draw = () => {
      const night = (Math.floor(time / DAY) % 2 === 1) !== play.dark(), t = .06 + time % DAY / DAY * .88, color = night ? '#eaedff' : '#1b1f3b'
      heaven(t, night, FLOOR)
      ctx.fillStyle = night ? '#1a2148' : '#ccd8f8'; ctx.fillRect(0, FLOOR, W, 18); ctx.fillStyle = color; ctx.fillRect(0, FLOOR, W, 2)
      ctx.fillStyle = night ? '#04061a' : '#a9b8e4'
      for (const one of items) { const s = Math.max(1, Math.round((one.kind === 'cloud' ? 7 : 3) * Math.max(0, one.y) / FLOOR)); ctx.fillRect(Math.round(one.x) - s, FLOOR + 5, s * 2, 2) }
      ctx.fillRect(Math.round(x) - 5, FLOOR + 5, 10, 2)
      for (const one of items) {
        if (one.kind === 'cloud') art(CLOUD, night ? { '#': '#6d79b8', o: '#4a558f' } : { '#': '#5a6183', o: '#39406b' }, one.x - 7, one.y - 4)
        else if (one.kind === 'big') art(BIG, { '#': '#ff7a59', o: '#ffcd45' }, one.x - 4, one.y - 4)
        else art(LIGHT, night ? { '#': '#ffd479', o: '#ffffff' } : { '#': '#e07a10', o: '#ffcd45' }, one.x - 2, one.y - 2)
      }
      if (!(hurt && hurt % 12 < 6)) {
        const step = going && time % 16 < 8, look = going ? step ? 'walk1' : 'walk2' : 'stand'
        sprite(hurt > 60 ? 'shrug' : look, x - 8, FLOOR - 16, face < 0)
        if (cool && (cool > 60 || cool % 12 < 6)) { ctx.fillStyle = '#14161f'; ctx.fillRect(Math.round(x) - 4, FLOOR - (look === 'walk2' ? 11 : 10), 8, 2) }
      }
      for (const one of notes) text(one.text, one.x, one.y - (play.still() ? 0 : one.age / 3), night ? '#ffd479' : '#b8410f', .5)
      for (let i = 0; i < 3; i++) art(HEART, { '#': i < lives ? '#ff7a59' : night ? '#38427a' : '#d6ddf2' }, 6 + i * 8, 6)
      text(score, W - 5, 2, color, 1); if (times() > 1) text(`×${times()}`, W - 5, 15, night ? '#ffd479' : '#b8410f', 1)
    }
    return { tick, draw }
  }
}
