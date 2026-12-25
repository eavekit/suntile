// 跳屋檐：踩着瓦片一直往上，从夜里跳到正午。蓝瓦结实，黄瓦踩一次就掉，红瓦会挪；踩到小太阳能飞一段
export default {
  title: '跳屋檐', unit: '米', words: '掉下来了',
  start(play) {
    const { W, H, ctx, held, text, sprite, art, heaven, over } = play, UP = 4.1, PULL = .16
    const SUN = ['..#..#..', '#..##..#', '..####..', '.######.', '.######.', '..####..'], TONE = { firm: ['#5b74f0', '#3f55c8', '#8fa2ff'], loose: ['#e0a53a', '#a8703c', '#ffd98a'], move: ['#ff7a59', '#d95a3c', '#ffb3a4'] }
    let x = W / 2, y = 0, vx = 0, vy = UP, face = 1, eye = -24, top = 0, time = 0, tiles = [{ x: W / 2, y: 0, w: W + 20, kind: 'firm' }], high = 0, puffs = []
    // y 往上是正的，eye 是屏幕底边的高度
    const grow = () => {
      while (high < eye + H + 60) {
        const hard = Math.min(1, high / 3000), roll = Math.random()
        high += 22 + hard * 14 + Math.random() * 9
        const kind = high < 150 ? 'firm' : roll < .14 + hard * .24 ? 'loose' : roll < .3 + hard * .42 ? 'move' : 'firm'
        const w = 32 - Math.round(hard * 8)
        tiles.push({ x: w / 2 + 2 + Math.random() * (W - w - 4), y: high, w, kind, v: (Math.random() < .5 ? -1 : 1) * (.3 + hard * .5), sun: kind === 'firm' && high > 200 && Math.random() < .07 })
      }
    }
    const tick = () => {
      time++
      const { finger } = play, want = finger ? (Math.abs(finger[0] - x) > 5 ? Math.sign(finger[0] - x) : 0) : held.right - held.left
      vx = want ? Math.max(-2.1, Math.min(2.1, vx + want * .24)) : vx * .84
      if (want) face = want
      x = (x + vx + W) % W
      const old = y
      vy -= PULL; y += vy
      for (const one of tiles) {
        if (one.kind === 'move') { one.x += one.v; if (one.x < one.w / 2 || one.x > W - one.w / 2) { one.v = -one.v; one.x += one.v * 2 } }
        if (one.fall) { one.fall += .16; one.y -= one.fall }
        else if (vy < 0 && old >= one.y && y <= one.y && Math.abs(x - one.x) < one.w / 2 + 3) {
          y = one.y; vy = one.sun ? 8 : UP; if (one.kind === 'loose') one.fall = .3
          if (one.sun) one.sun = false
          if (!play.still()) puffs.push({ x, y, age: 0 })
        }
      }
      puffs = puffs.filter(one => ++one.age < 12)
      top = Math.max(top, y); eye = Math.max(eye, y - 78); grow()
      tiles = tiles.filter(one => one.y > eye - 12)
      if (y < eye - 18) over(Math.floor(top / 10), '掉下来了')
    }
    const draw = () => {
      const night = top < 600, t = night ? .15 + top / 600 * .7 : Math.min(.5, .02 + (top - 600) / 3000)
      heaven(t, night)
      // 越高云越多，远处的云挪得慢
      ctx.fillStyle = night ? '#1a2148' : '#ffffff'
      for (let i = 0; i < 5; i++) { const cy = ((i * 53 + eye * .35) % 200) - 20, cx = i * 67 % 150; ctx.fillRect(cx, cy, 26, 5); ctx.fillRect(cx + 5, cy - 4, 14, 4) }
      for (const one of tiles) {
        const [main, deep, lit] = TONE[one.kind], left = Math.round(one.x - one.w / 2), py = Math.round(H - (one.y - eye))
        ctx.fillStyle = main; ctx.fillRect(left, py, one.w, 4); ctx.fillRect(left - 2, py - 2, 3, 3); ctx.fillRect(left + one.w - 1, py - 2, 3, 3)
        ctx.fillStyle = lit; ctx.fillRect(left, py, one.w, 1)
        ctx.fillStyle = deep; for (let i = 0; i < one.w - 2; i += 4) ctx.fillRect(left + i, py + 3, 3, 3)
        if (one.sun) art(SUN, { '#': night ? '#ffd479' : '#ff9d3f' }, one.x - 4, py - 6)
      }
      ctx.fillStyle = night ? '#a0a8d0' : '#5a6183'
      for (const one of puffs) { const py = Math.round(H - (one.y - eye)) - 2, d = 4 + one.age; ctx.fillRect(Math.round(one.x) - d, py, 2, 2); ctx.fillRect(Math.round(one.x) + d - 2, py, 2, 2) }
      const look = vy > .6 ? 'fall' : 'stand', py = H - (y - eye) - 16
      for (const side of [0, -W, W]) if (x + side > -8 && x + side < W + 8) sprite(look, x + side - 8, py, face < 0)
      text(`${Math.floor(top / 10)}米`, W - 5, 2, night ? '#eaedff' : '#1b1f3b', 1)
    }
    grow()
    return { tick, draw }
  }
}
