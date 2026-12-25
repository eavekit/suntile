import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { mock, test } from 'node:test'
import vm from 'node:vm'
import { build, make } from '../lib/build.js'
import { check } from '../lib/check.js'
import { create } from '../lib/new.js'
import { read } from '../lib/posts.js'
import { at } from '../lib/time.js'
import { weigh } from '../plugins/random.js'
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
  assert.match(out(root, 'posts/setup/index.html'), /data-updated="2026-01-02" data-days="30" data-zone="Asia\/Shanghai" hidden/)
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

test('版本：写了的照写，没写的加一，跟着更新记录走；version.json 说线上是哪一版', async () => {
  const log = (...heads) => ({ 'content/pages/updates.md': `---\ntitle: 更新记录\n---\n\n## 2025\n\n${heads.map(head => `### ${head}\n\n- 新增甲\n`).join('\n')}` })
  const root = make_({ updates: {}, version: {}, stats: {} }, log('09-09', '08-08 v2.9', '03-03', '02-02')), { site: one } = await make(root)
  assert.deepEqual(one.updates.years[0].days.map(({ day, date, version }) => [day, date, version]), [['09-09', '2025-09-09', '2.10'], ['08-08', '2025-08-08', '2.9'], ['03-03', '2025-03-03', '1.1'], ['02-02', '2025-02-02', '1.0']])
  assert.equal(one.stats.first, '2025-02-02')
  process.env.SITE_COMMIT = '0123456789abcdef'
  try { await build(root) } finally { delete process.env.SITE_COMMIT }
  const { version, commit, built } = JSON.parse(out(root, 'version.json'))
  assert.deepEqual([version, commit], ['2.10', '0123456'])
  assert.match(built, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/)
  assert.match(out(root, 'index.html'), /<a href="\/updates\/">v2\.10<\/a>/)
  // 只装 updates 时，写了的照样分得开
  const { site: two } = await make(make_({ updates: {} }, log('02-02 v3')))
  assert.deepEqual([two.updates.first, two.updates.years[0].days[0].version], ['2025-02-02', '3'])
  await assert.rejects(build(make_({ updates: {}, version: {} }, log('09-09 v2.0', '08-08 v2.0'))), /version：更新记录 2025-09-09 写的是 2\.0，要比前一条的 2\.0 大/)
  await assert.rejects(build(make_({ version: {}, updates: {} })), /version：要写在 updates 后面/)
  // 没有更新记录就没有版本号，提交号照样有
  const none = make_({ version: {} }); await build(none)
  assert.equal(JSON.parse(out(none, 'version.json')).version, '')
  assert.doesNotMatch(out(none, 'index.html'), /class="version"/)
})

test('项目和奖项少填几样，不会漏出 undefined，也没有空链接', async () => {
  const root = make_({ projects: {}, awards: {}, timeline: {}, search: {}, markdown: {} }, {
    'data/projects.yml': '- { id: a, name: 甲, since: 2025-01-01 }\n- { id: b, name: 乙, tagline: 一句话, since: 2025-01-02, page: true }\n- { id: c, name: 丙, since: 2025-01-03, only: 时间线 }\n- { id: d, name: 丁 }\n',
    'data/awards.yml': '- { date: 2025-05, group: 校级, name: 小比赛, only: 时间线 }\n- { date: 2025-06, group: 校级, name: 大比赛 }\n'
  })
  await build(root)
  for (const file of ['index.html', 'archives/index.html', 'projects/index.html', 'projects/b/index.html', 'awards/index.html', 'search.json', 'llms.txt']) assert.doesNotMatch(out(root, file), /undefined|href=""/, file)
  assert.match(out(root, 'archives/index.html'), /href="\/awards\/">小比赛<[\s\S]*href="\/projects\/#a">甲</)
  assert.match(out(root, 'projects/index.html'), /<li id="a">甲/)
  assert.deepEqual(check(root).wrong, [])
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
  const root = make_({ now: {}, side: { groups: [] } })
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

test('置顶的文章排在最前，RSS、时间线、搜索和相关文章里照样有', async () => {
  const words = '番茄在阳台上长大，每天浇水，等它变红。'.repeat(8)
  const of = (name, date, sticky) => ({ [`content/posts/${name}.md`]: `---\ntitle: ${name}\nabbrlink: ${name}\ndate: ${date}\ntags: [种菜]\n${sticky === undefined ? '' : `sticky: ${sticky}\n`}---\n${words}\n` })
  const root = site({ ...of('top', '2027-01-04', 'true'), ...of('next', '2027-01-05') })
  await build(root)
  for (const file of ['atom.xml', 'archives/index.html', 'search.json', 'posts/next/index.html']) assert.match(out(root, file), /posts\/top\//, file)
  assert.equal(JSON.parse(out(root, 'search.json')).find(one => one.u === '/posts/top/').q, 1)
  // 日历也在首页上，只看文章列表那一段
  const front = out(root, 'index.html').split('<ul class="list">')[1]
  assert.ok(front.indexOf('/posts/top/') < front.indexOf('/posts/next/'))
  assert.equal(front.match(/posts\/top\//g).length, 1); assert.equal(front.match(/置顶/g).length, 1)
})

test('置顶的次序：数字大的在前，true 当 1，一样大的新的在前；false、0、加密的不算', () => {
  const of = (name, date, more) => ({ [`content/posts/${name}.md`]: `---\ntitle: ${name}\nabbrlink: ${name}\ndate: ${date}\n${more}---\n正文。\n` })
  const { pinned } = read(site({ ...of('yes', '2027-01-01', 'sticky: true\n'), ...of('one', '2027-01-02', 'sticky: 1\n'), ...of('ten', '2020-01-01', 'sticky: 10\n'), ...of('no', '2027-01-03', 'sticky: false\n'), ...of('zero', '2027-01-03', 'sticky: 0\n'), ...of('shut', '2027-01-03', 'sticky: 99\npassword: longpassword\n') }))
  assert.deepEqual(pinned.map(p => p.id), ['ten', 'one', 'yes'])
})

// 随机文章：真跑一遍访客浏览器里的那段脚本。random 换成固定的数列，每次结果一样
const pickOf = () => fs.readFileSync(path.join(import.meta.dirname, '../plugins/random/pick.js'), 'utf8')
const dice = () => { let n = 7; return () => (n = n * 48271 % 2147483647) / 2147483647 }
const visit = ({ posts, store, now = Date.UTC(2027, 0, 1), referrer = '', random = dice(), id, rest = 30, again = .3 }) => {
  const links = posts.map(([name, w]) => ({ href: `https://e.com/${name}`, dataset: { id: name, w: String(w) } })); let went
  const clock = class extends Date { static now() { return now } }, math = Object.create(Math, { random: { value: random } })
  vm.runInNewContext(pickOf(), { Date: clock, Math: math, URL, localStorage: store, location: { href: 'https://e.com/random/', replace: to => { went = String(to).slice(14) } }, document: { referrer, currentScript: { dataset: { id } }, getElementById: () => ({ dataset: { rest: String(rest), again: String(again), back: '/archives/' }, querySelectorAll: () => links }) } })
  return went
}
const memory = (start = {}) => { const all = { ...start }; return { all, getItem: key => all[key] ?? null, setItem: (key, value) => { all[key] = value } } }
const many = (times, set) => { const random = dice(), count = {}; for (let i = 0; i < times; i++) { const to = visit({ ...set, random }); count[to] = (count[to] ?? 0) + 1 } return count }

test('随机文章：抽到的次数和轻重成正比', () => {
  const count = many(20000, { posts: [['a', 1], ['b', .5], ['c', .03]], store: memory() })
  for (const [name, w] of [['a', 1], ['b', .5], ['c', .03]]) assert.ok(Math.abs(count[name] / 20000 - w / 1.53) < .012, `${name} ${count[name]}`)
})

test('随机文章：刚看过的不出现，过了 rest 天打折，都看过了从头再来', () => {
  const now = Date.UTC(2027, 0, 1), ago = days => now - days * 864e5, posts = [['a', 1], ['b', 1], ['c', 1]]
  const count = many(20000, { posts, now, store: memory({ seen: JSON.stringify({ a: ago(2), b: ago(40) }) }) })
  assert.equal(count.a, undefined); assert.ok(Math.abs(count.b / 20000 - .3 / 1.3) < .012, count.b)
  // 一篇一篇看下去：看完一轮之前不重复，看完了还能接着抽，也不会连着抽到同一篇
  const store = memory(), random = dice(), walk = []
  for (let i = 0; i < 30; i++) { const to = visit({ posts, now: now + i * 1000, store, random, referrer: walk.length ? `https://e.com/${walk.at(-1)}` : '' }); walk.push(to); visit({ posts, now: now + i * 1000, store, id: to }) }
  assert.equal(new Set(walk.slice(0, 3)).size, 3)
  assert.ok(walk.every((to, i) => to !== walk[i - 1]))
})

test('随机文章：禁了存储、记录坏了、只有一篇、一篇都没有，也不出错', () => {
  const shut = { getItem() { throw new Error('no') }, setItem() { throw new Error('no') } }
  const count = many(300, { posts: [['a', 1], ['b', 1]], store: shut, referrer: 'https://e.com/a?x#y' })
  assert.deepEqual(count, { b: 300 })
  assert.equal(visit({ posts: [['a', 1]], store: shut, id: 'a' }), undefined)
  for (const bad of ['{', '[]', '3', 'null']) assert.equal(visit({ posts: [['a', 1]], store: memory({ seen: bad }), referrer: 'https://e.com/a' }), 'a')
  assert.equal(visit({ posts: [], store: memory() }), 'archives/')
})

test('随机文章：新的重，真改过的重，过时的和一大批一起改的轻，加密的不在里面', async () => {
  const now = Date.parse('2027-01-01T00:00+08:00'), open = Array.from({ length: 12 }, (_, i) => ({ id: `n${i}`, url: `/${i}/`, date: '2020-01-01', updated: '2020-01-01', edited: false }))
  Object.assign(open[0], { date: '2027-01-01', updated: '2027-01-01' }); Object.assign(open[1], { date: '2026-07-05', updated: '2026-07-05' }); Object.assign(open[2], { updated: '2027-01-01', edited: true })
  for (const p of open.slice(3, 8)) Object.assign(p, { updated: '2026-12-31', edited: true })
  const set = { half: 180, least: .03, bulk: .25, views: '' }, of = (more = {}, now_ = now) => weigh({ open, data: () => ({ '/9/': 100, '/10/': 9 }), ...more }, { ...set, views: more.views ?? '' }, now_).map(([, w]) => w)
  const w = of()
  assert.deepEqual([w[0], w[1], w[2], w[3], w[9]], [1, .515, 1, .0301, .0301])
  assert.equal(of({ stale: p => p.id === 'n2' })[2], .03)
  const liked = of({ views: 'reads' }); assert.equal(liked[9], .0601); assert.ok(liked[10] > .04 && liked[10] < liked[9]); assert.equal(liked[8], w[8])

  const root = make_({ random: {}, timeline: {}, sitemap: {} }, { 'content/posts/s.md': LOCKED })
  await build(root)
  assert.deepEqual(check(root).wrong, [])
  const page = out(root, 'random/index.html')
  assert.match(page, /<noscript><meta http-equiv="refresh" content="0;url=\/archives\/">/); assert.match(page, /data-id="tomato" data-w="/)
  assert.doesNotMatch(page, /hush|悄悄话/); assert.doesNotMatch(out(root, 'sitemap.txt'), /random/)
  assert.match(out(root, 'posts/tomato/index.html'), /href="\/random\/"[\s\S]*random\.js" data-id="tomato"/)
  assert.doesNotMatch(out(root, 'posts/hush/index.html'), /random/)
  await assert.rejects(build(make_({ random: { least: 0 } })), /小插件 random/)
})

const WORDS = { notice_on: true, notice: '周六 <b>开放</b>\n来玩', notice_url: '/posts/tomato/', notice_link: '看看番茄', console: '你好 %c </script><script>alert(1)</script>\n第二行' }
const words = more => make_({ words: {} }, { 'data/words.yml': JSON.stringify({ ...WORDS, ...more }) })

test('公告和控制台文字：全当纯文字，关掉或空着就什么都没有', async () => {
  const root = words()
  await build(root)
  assert.deepEqual(check(root).wrong, [])
  const page = out(root, 'index.html')
  assert.match(page, /周六 &lt;b&gt;开放/); assert.match(page, /<a href="\/posts\/tomato\/">看看番茄/)
  assert.doesNotMatch(out(root, 'posts/tomato/index.html'), /data-notice/)
  // 控制台那段照原样印出来，不会提前结束脚本
  const said = []; vm.runInNewContext(page.match(/<script>(console\.log\([\s\S]*?)<\/script>/)[1], { console: { log: (...all) => said.push(all) } })
  assert.deepEqual(said.map(one => [...one]), [['%s', WORDS.console]])
  for (const more of [{ notice_on: false }, { notice: ' ' }, { notice_on: null }]) { const off = words({ ...more, console: '' }); await build(off); assert.doesNotMatch(out(off, 'index.html'), /data-notice|console\.log/); assert.ok(!has(off, 'assets/notice.js')) }
  const drawn = words({ console: '\n \n   /\\_/\\\n  ( o.o )\n\n' }); await build(drawn); assert.ok(out(drawn, 'index.html').includes(JSON.stringify('   /\\_/\\\n  ( o.o )')))
  const none = make_({ words: {} }); fs.rmSync(path.join(none, 'data/words.yml')); await build(none)
})

test('公告：地址、日期、字数写错就停下，说出是哪一项', async () => {
  for (const url of ['javascript:alert(1)', '//evil.com', '/\\evil.com', 'data:text/html,x', 'posts/', 'https://a b']) await assert.rejects(build(words({ notice_url: url })), /notice_url/, url)
  await assert.rejects(build(words({ notice_from: '2026-02-30' })), /notice_from/)
  await assert.rejects(build(words({ notice_from: '2026-02-02', notice_to: '2026-02-01' })), /notice_to/)
  await assert.rejects(build(words({ notice: '长'.repeat(201) })), /notice 最多/)
  await assert.rejects(build(words({ notice_on: 'yes' })), /notice_on/)
  await assert.rejects(build(words({ console: { a: 1 } })), /console/)
})

test('公告：起止两天都算在内，按北京时间；每位访客只看到一次，换了内容才再来；记不下来时只在进站那一页', () => {
  const code = fs.readFileSync(path.join(import.meta.dirname, '../plugins/words/notice.js'), 'utf8')
  const open = (now, dataset, store, { referrer = '', type = 'navigate', state = 'visible' } = {}) => {
    const on = {}, box = { hidden: true, dataset, querySelector: () => ({ addEventListener: (_, run) => { on.shut = run } }) }, clock = class extends Date { static now() { return Date.parse(now) } }
    const document = { referrer, visibilityState: state, querySelector: () => box, addEventListener: (_, run) => { on.see = run }, removeEventListener: () => { on.see = null } }
    vm.runInNewContext(code, { Date: clock, document, location: { origin: 'https://e.com' }, performance: { getEntriesByType: () => [{ type }] }, addEventListener: (_, run) => { on.leave = run }, ...(store && { localStorage: store }) }); return { box, on, document }
  }
  const set = { notice: 'one', from: '2026-05-01', to: '2026-05-09' }, day = '2026-05-02T00:00Z', seen = (now, more = {}, store = memory(), how) => !open(now, { ...set, ...more }, store, how).box.hidden
  assert.deepEqual(['2026-04-30T23:59+08:00', '2026-05-01T00:00+08:00', '2026-05-09T23:59+08:00', '2026-05-10T00:00+08:00'].map(now => seen(now)), [false, true, true, false])
  assert.ok(seen('2030-01-01T00:00Z', { from: '', to: '' }))
  assert.deepEqual(['2026-05-01T03:59Z', '2026-05-01T04:00Z'].map(now => seen(now, { zone: 'America/New_York' })), [false, true])
  // 没点关，下一页、刷新也不再有；还没到日子的不算看过；换了内容，刷新一下就看得到
  const store = memory()
  assert.deepEqual([seen('2026-04-01T00:00Z', {}, store), seen(day, {}, store), seen(day, {}, store), seen(day, {}, store, { type: 'reload' }), seen(day, { notice: 'two' }, store, { type: 'reload' }), seen(day, { notice: 'two' }, store)], [false, true, false, false, true, false])
  const one = open(day, set, memory()); one.on.shut(); assert.ok(one.box.hidden)
  const left = open(day, set, memory()); left.on.leave(); assert.ok(left.box.hidden)
  // 后台开的标签，切过去才算看过
  const both = memory(), back = open(day, set, both, { state: 'hidden' }); assert.ok(back.box.hidden); assert.deepEqual(both.all, {})
  back.document.visibilityState = 'visible'; back.on.see(); assert.ok(!back.box.hidden); assert.ok(!seen(day, {}, both))
  // 整个被禁、能读不能写、写了不留，都只在进站那一页
  const no = () => { throw new Error('no') }
  for (const bad of [null, { getItem: no, setItem: no }, { getItem: () => null, setItem: no }, { getItem: () => null, setItem() {} }]) assert.deepEqual([{}, { referrer: 'https://other.com/' }, { referrer: 'https://e.com/a/' }, { type: 'reload' }, { type: 'back_forward' }].map(how => seen(day, {}, bad, how)), [true, true, false, false, false])
})

// 换一台机器：tz 是那台机器的时区，now 是那一刻
const moved = async (tz, now, run) => {
  const was = process.env.TZ
  process.env.TZ = tz; mock.timers.enable({ apis: ['Date'], now: Date.parse(now) })
  try { return await run() } finally { mock.timers.reset(); if (was == null) delete process.env.TZ; else process.env.TZ = was }
}
const PLACES = ['UTC', 'America/New_York', 'Asia/Shanghai', 'Pacific/Kiritimati']

test('时区：生成那台机器在哪都一样，照网站写的算，没写就是北京时间', async () => {
  const plugins = { stats: { since: '2026-12-31' }, feed: {}, stale: {}, words: {}, comments: { server: 'https://c.example.com', adapter: 'sunpane' } }, words = { 'data/words.yml': 'notice_on: true\nnotice: 院子开放\n' }
  const zoned = zone => make_(plugins, { ...words, 'data/site.yml': `${config(plugins)}timezone: ${zone}\n` })
  // 北京已经是元旦，纽约还是除夕
  for (const tz of PLACES) await moved(tz, '2026-12-31T16:30:00Z', async () => {
    const home = make_(plugins, words), away = zoned('America/New_York')
    await build(home); await build(away)
    assert.match(out(home, 'index.html'), /© 2027 /, tz); assert.match(out(away, 'index.html'), /© 2026 /, tz)
    assert.match(out(home, 'index.html'), /data-zone="Asia\/Shanghai">2</, tz); assert.match(out(away, 'index.html'), /data-zone="America\/New_York">1</, tz)
    assert.match(out(home, 'atom.xml'), /T20:00:00\+08:00/, tz); assert.match(out(away, 'atom.xml'), /T20:00:00-04:00/, tz)
    assert.match(out(away, 'posts/tomato/index.html'), /<section id="comments"[^>]* data-zone="America\/New_York"/)
    // 公告只在不是北京时间时多写一样
    assert.doesNotMatch(out(home, 'index.html').match(/<aside[^>]*>/)[0], /data-zone/); assert.match(out(away, 'index.html').match(/<aside[^>]*>/)[0], /data-zone="America\/New_York"/)
    for (const [root, date] of [[home, '2027-01-01 00:30:00'], [away, '2026-12-31 11:30:00']]) assert.match(fs.readFileSync(path.join(root, create(root, '新的').file), 'utf8'), new RegExp(`date: ${date}`), tz)
  })
  for (const bad of ['北京', 'Asia/Nowhere', '8', '"+08:00"']) await assert.rejects(build(zoned(bad)), /timezone 要写成/, bad)
  // 夏令时照那一天算，没补零的钟点不出错
  assert.deepEqual([at('2026-01-01', '08:00:00', 'Europe/Paris'), at('2026-07-01', '08:00:00', 'Europe/Paris'), at('2026-07-01', '00:00:00', 'UTC'), at('2026-07-01', '9:30:00')], ['2026-01-01T08:00:00+01:00', '2026-07-01T08:00:00+02:00', '2026-07-01T00:00:00+00:00', '2026-07-01T9:30:00+08:00'])
})

test('时区：访客的电脑在哪，评论日期、建站天数、过时提醒、公告都一样', async () => {
  const code = name => fs.readFileSync(path.join(import.meta.dirname, '../plugins', name), 'utf8')
  const comment = async zone => {
    const nodes = [], make = tag => { const node = { tag, append() {}, replaceChildren() {}, addEventListener() {}, querySelector: () => make('x') }; nodes.push(node); return node }, box = { ...make('section'), dataset: { path: '/', server: '', adapter: 'x.js', zone } }
    const run = new (async () => {}).constructor('document', 'DOMParser', 'bring', code('comments/plain.js').replaceAll('import(', 'bring('))
    await run({ getElementById: () => box, createElement: make, baseURI: 'https://e.com/' }, class { parseFromString() { return { body: { textContent: '好' } } } }, async () => ({ default: () => ({ list: async () => ({ items: [{ nick: '甲', time: Date.parse('2026-12-31T16:30:00Z') }] }) }) }))
    await new Promise(setImmediate)
    return nodes.find(node => node.tag === 'time').textContent
  }
  const script = (name, dataset) => { const b = {}, note = { dataset, hidden: true, querySelector: () => b }, days = { dataset }; new Function('document', code(name))({ currentScript: { previousElementSibling: name.includes('stats') ? { querySelector: () => days } : note } }); return name.includes('stats') ? days.textContent : b.textContent }
  for (const tz of PLACES) await moved(tz, '2026-12-31T16:30:00Z', async () => {
    assert.deepEqual([await comment('Asia/Shanghai'), await comment('America/New_York')], ['2027-01-01', '2026-12-31'], tz)
    assert.deepEqual(['Asia/Shanghai', 'America/New_York'].map(zone => script('plain/stats.js', { first: '2026-12-31', zone })), [2, 1], tz)
    assert.deepEqual(['Asia/Shanghai', 'America/New_York'].map(zone => script('plain/stale.js', { updated: '2026-12-01', days: '10', zone })), ['31 天', '30 天'], tz)
  })
})
