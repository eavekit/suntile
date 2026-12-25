import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { build, make } from '../lib/build.js'
import { check } from '../lib/check.js'
import { config, has, out, post, site } from './helper.js'

const make_ = (plugins, files) => site({ 'data/site.yml': config(plugins), ...files })
const LOCKED = post('悄悄话', 'password: longpassword\nabbrlink: hush\ncategories: [教程]\n', '这一句谁都不该在外面看到。')

test('日历：每篇落在对的那一周和那一天，闰年 366 格', async () => {
  const { site: one } = await make(make_({ calendar: {} }, { 'content/posts/a.md': post('闰日', 'abbrlink: leap\n').replace('2026-01-02', '2024-02-29') }))
  const year = one.calendar.find(year => year.year === 2024), day = year.days[0]
  assert.equal(year.count, 366)
  // 2024-01-01 是周一，02-29 是第 60 天，周四
  assert.deepEqual(day.seat, [8, 3])
  assert.deepEqual([day.date, day.posts[0].title], ['2024-02-29', '闰日'])
})

test('过时提醒：只管写了的分类，加密的不提', async () => {
  const root = make_({ stale: { kinds: ['教程'], days: 30 } }, { 'content/posts/a.md': post('装系统', 'abbrlink: setup\ncategories: [教程]\n'), 'content/posts/s.md': LOCKED })
  await build(root)
  assert.match(out(root, 'posts/setup/index.html'), /data-updated="2026-01-02" data-days="30" hidden/)
  for (const id of ['tomato', 'hush']) assert.doesNotMatch(out(root, `posts/${id}/index.html`), /data-updated/)
  await assert.rejects(build(make_({ stale: { days: 0 } })), /stale：days/)
})

test('建站天数：写了的优先，再看更新记录，最后看最早的文章；写在哪个前面都一样', async () => {
  const first = async plugins => (await make(make_(plugins))).site.stats.first
  assert.equal(await first({ stats: { since: '2024-05-06' }, updates: {} }), '2024-05-06')
  assert.equal(await first({ stats: {}, updates: {} }), '2025-03-01')
  const { site: one } = await make(make_({ stats: {} }))
  assert.equal(one.stats.first, one.posts.at(-1).date)
  assert.equal(one.stats.count, one.posts.length)
  await assert.rejects(build(make_({ stats: { since: '去年' } })), /stats：since/)
})

test('更新记录：分得出加、去、改，网页一个字不少', async () => {
  const root = make_({ updates: { url: '/log/' } }, { 'content/pages/updates.md': '---\ntitle: 更新记录\n---\n\n开头一句\n\n## 2025\n\n### 02-03\n\n- 新增 **甲**\n- 下线乙\n- 修好丙\n### 01-02\n\n- 改了丁\n' })
  const { site: one } = await make(root)
  assert.deepEqual(one.updates.years[0].days.map(day => [day.date, day.items.map(item => item.kind)]), [['2025-02-03', ['add', 'cut', 'fix']], ['2025-01-02', ['fix']]])
  await build(root)
  assert.match(out(root, 'log/index.html'), /开头一句/)
  assert.ok(!has(root, 'updates/index.html'))
})

test('这里写错了：没装评论、关了评论、加密的都没有', async () => {
  const root = make_({ comments: { server: 'https://c.example.com' }, share: {}, wrong: {} }, { 'content/posts/q.md': post('安静', 'abbrlink: quiet\ncomments: false\n'), 'content/posts/s.md': LOCKED })
  await build(root)
  assert.match(out(root, 'posts/tomato/index.html'), /data-share[\s\S]*data-wrong/)
  assert.doesNotMatch(out(root, 'posts/quiet/index.html'), /data-wrong/)
  assert.doesNotMatch(out(root, 'posts/hush/index.html'), /data-(wrong|share)/)
  const none = make_({ wrong: {} })
  await build(none)
  assert.doesNotMatch(out(none, 'posts/tomato/index.html'), /data-wrong/)
  assert.ok(!has(none, 'assets/wrong.js'))
})

test('编辑：每种页面去对的地方，加密的没有；写了 cookie 就先藏着', async () => {
  const root = make_({ edit: { url: 'https://admin.example.com/', cookie: 'owner=1', pages: { '/about/': '' } }, updates: {}, projects: {}, timeline: {} }, { 'content/posts/s.md': LOCKED })
  await build(root)
  const { site: one } = await make(root), to = page => one.editing(page).replace('https://admin.example.com/#', '')
  assert.deepEqual(['/posts/tomato/', '/updates/', '/archives/', '/projects/watering/', '/posts/hush/', '/about/', '/', '/404.html'].map(to), ['edit=tomato', 'edit=page:updates', 'data=moments', 'data=projects', '', '', '', ''])
  assert.match(out(root, 'posts/tomato/index.html'), /data-owner="owner=1" hidden/)
  assert.doesNotMatch(out(root, 'posts/hush/index.html'), /admin\.example\.com/)
  const { site: two } = await make(make_({ edit: { url: 'https://admin.example.com' }, projects: {} }, { 'content/pages/project-watering.md': '---\ntitle: 浇水提醒\n---\n正文\n' }))
  assert.match(two.editing('/projects/watering/'), /#edit=page:project-watering$/)
  await assert.rejects(build(make_({ edit: {} })), /edit：要写 url/)
})

test('近况和侧边栏空着就不出现，侧边栏写错会说', async () => {
  const root = make_({ now: {}, side: {} })
  await build(root)
  assert.doesNotMatch(out(root, 'index.html'), /class="(note now|side)"/)
  await assert.rejects(build(make_({ side: { groups: [{ name: '逛' }] } })), /side：groups/)
})

test('游戏机：能挑能加，网站自己的优先，不进站点地图', async () => {
  const mine = "export default { title: '翻牌', unit: '对', words: '翻', start: () => ({ tick() {}, draw() {} }) }"
  const root = make_({ sitemap: {}, arcade: { games: { cards: { size: 4 }, sun: {}, life: false } } }, { 'plugins/arcade/cards.js': mine })
  await build(root)
  assert.match(out(root, 'assets/play.js'), /const GAMES = \[\["cards","翻牌","对",\{"size":4\}\],\["sun","接阳光","",\{\}\]\]/)
  assert.ok(has(root, 'assets/play-cards.js') && !has(root, 'assets/play-life.js'))
  assert.doesNotMatch(out(root, 'sitemap.txt'), /play/)
  assert.match(out(root, 'robots.txt'), /Disallow: \/play\//)
  const { site: one } = await make(root)
  for (const char of '翻牌对接阳光') assert.ok(one.arcade.words.includes(char), char)
  await assert.rejects(build(make_({ arcade: { games: { nope: {} } } })), /没有这个游戏/)
  await assert.rejects(build(make_({ arcade: { games: { '../x': {} } } })), /名字只能用/)
})

test('自带的游戏：空转一千步不出错，画得出来', async () => {
  const folder = path.join(import.meta.dirname, '../plugins/arcade'), calls = { over: 0, draw: 0 }
  const ctx = new Proxy({}, { get: (_, key) => (key === 'fillRect' ? (...at) => { calls.draw++; assert.ok(at.every(Number.isFinite), String(at)) } : () => {}), set: () => true })
  for (const file of fs.readdirSync(folder).filter(name => name.endsWith('.js'))) {
    const { default: one } = await import(path.join(folder, file))
    const game = one.start({ W: 160, H: 144, ctx, held: { left: 0, right: 0 }, text() {}, ink: () => '#000', art() {}, sprite() {}, heaven() {}, over: () => { calls.over++ }, dark: () => false, still: () => false, finger: null }, {})
    game.press?.('start')
    calls.draw = 0
    for (let i = 0; i < 1000; i++) { game.tick(); if (i % 100 === 0) game.draw() }
    assert.ok(calls.draw > 0, file)
  }
})

test('主题画了的，用主题的样子，朴素的脚本不带', async () => {
  const theme = "import * as plain from 'PLAIN'\nexport * from 'PLAIN'\nexport const views = { stats: (site, { count }) => `<i>${count} 篇哦</i>`, arcade: (site, { words }) => plain.layout({ title: '机', url: '/play/', body: words }, site) }".replaceAll('PLAIN', path.join(import.meta.dirname, '../theme/index.js'))
  const root = make_({ stats: {}, arcade: {} }, { 'theme/index.js': theme })
  await build(root)
  assert.match(out(root, 'index.html'), /篇哦/)
  assert.ok(!has(root, 'assets/stats.js') && !has(root, 'assets/play.css') && has(root, 'assets/play.js'))
  assert.deepEqual(check(root).wrong, [])
})

test('样式名撞了要报错：同一张表、小插件和主题之间都查得出；补充写法不算', async () => {
  const theme = css => `import * as plain from 'PLAIN'\nexport * from 'PLAIN'\nexport const assets = () => ({ ...plain.assets(), 'site.css': ${JSON.stringify(css)} })`.replaceAll('PLAIN', path.join(import.meta.dirname, '../theme/index.js'))
  const wrong = async css => { const root = make_({ arcade: {} }, { 'theme/index.js': theme(css) }); await build(root); return check(root).wrong }
  const fine = '/* .a { } */\n.a { color: red }\n.b, .a { margin: 0 }\n.a:hover { }\n.x .a { }\n@media (width > 9px) {\n.a { color: blue }\n}\n.q::after { content: "} .a {" }\n.c { top: 0 } .c { left: 0 }\n'
  assert.deepEqual(await wrong(fine), [])
  assert.deepEqual(await wrong(`${fine}.a { display: grid }`), ['样式名 .a 写了不止一处：assets/site.css 第 2 行、assets/site.css 第 11 行。是两样东西就换个名字，是一样的就并成一条'])
  assert.match((await wrong('.pills { color: red }')).join(), /样式名 \.pills 写了不止一处：assets\/site\.css 第 1 行、assets\/play\.css 第 \d+ 行/)
})
