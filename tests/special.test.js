import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build, make } from '../lib/build.js'
import { check } from '../lib/check.js'
import { config, has, out, post, site } from './helper.js'

const page = (more, body = '正文。') => `---\ntitle: 一篇\n${more}---\n\n${body}\n`
const with_ = (plugins, files) => site({ 'data/site.yml': config(plugins), ...files })

test('独立页面：能新加、排先后、放进页脚和侧边栏，停用以后入口都收起来', async () => {
  const files = { 'data/side.yml': 'links:\n  - { group: 逛逛, name: 规矩, url: /rules/ }\n  - { group: 逛逛, name: 标签, url: /tags/ }\n', 'content/pages/rules.md': page('type: page\nfoot: true\norder: 0\n'), 'content/pages/map.md': page('type: page\nside: 地图\n') }
  const root = with_({ pages: {}, side: {} }, files)
  await build(root)
  const home = out(root, 'index.html')
  assert.match(out(root, 'rules/index.html'), /<h1>一篇<\/h1>/)
  assert.match(home, /<footer>[\s\S]*\/rules\/[\s\S]*\/privacy\//)
  assert.match(home, /<b>地图<\/b><ul><li><a href="\/map\/">/)
  const off = with_({ pages: {}, side: {} }, { ...files, 'content/pages/rules.md': page('type: page\nfoot: true\ndraft: true\n') })
  await build(off)
  assert.ok(!has(off, 'rules/index.html'))
  assert.doesNotMatch(out(off, 'index.html'), /\/rules\//)
  assert.deepEqual(check(off).wrong, [])
  assert.ok((await make(off, { drafts: true })).pages['/rules/'])
})

test('独立页面：主题没画的由小插件画，画了的不重复', async () => {
  const theme = `export * from '${new URL('../theme/index.js', import.meta.url).href}'\nimport { pages as all } from '${new URL('../theme/index.js', import.meta.url).href}'\nexport const pages = site => { const { '/rules/': gone, ...rest } = all(site); return rest }\n`
  const root = with_({ pages: {} }, { 'theme/index.js': theme, 'content/pages/rules.md': page('type: page\n') })
  await build(root)
  assert.match(out(root, 'rules/index.html'), /<h1>一篇<\/h1><div class="prose"><p>正文。/)
})

test('面板：放在写的地方，按次序，停用的和关掉小插件时都没有，自己没有一页，加密文章不放', async () => {
  const files = { 'content/pages/one.md': page('type: panel\nwhere: 文章末尾\norder: 2\n', '第二块'), 'content/pages/two.md': page('type: panel\nwhere: 文章末尾\norder: 1\nbare: true\nurl: /tags/\n', '第一块'), 'content/pages/off.md': page('type: panel\nwhere: 文章末尾\ndraft: true\n', '停用的'), 'content/posts/s.md': post('悄悄话', 'password: longpassword\nabbrlink: hush\n') }
  const root = with_({ panels: {}, side: {} }, files)
  await build(root)
  const html = out(root, 'posts/tomato/index.html')
  assert.match(html, /第一块[\s\S]*<a href="\/tags\/">查看详情<\/a>[\s\S]*<h2>一篇<\/h2>[\s\S]*第二块/)
  assert.doesNotMatch(html, /停用的/)
  assert.doesNotMatch(out(root, 'posts/hush/index.html'), /第一块/)
  assert.ok(!has(root, 'one/index.html'))
  assert.match(out(root, 'index.html'), /来串门/)
  const none = with_({}, files)
  await build(none)
  assert.doesNotMatch(out(none, 'posts/tomato/index.html'), /第一块/)
  assert.ok(!has(none, 'one/index.html'))
})

test('特殊类型写错了就停下，说清是哪个文件、哪一项', async () => {
  const bad = (more, why) => assert.rejects(build(with_({ pages: {}, panels: {} }, { 'content/pages/x.md': page(more) })), why)
  await bad('type: card\n', /x\.md：没有 card 这种类型/)
  await bad('type: panel\n', /x\.md：显示位置不能为空/)
  await bad('type: panel\nwhere: 屋顶\n', /x\.md：显示位置只能是首页/)
  await bad('type: page\norder: 第一\n', /x\.md：排序要写成整数/)
  await bad('type: page\ndraft: 是\n', /x\.md：draft 要写/)
  // 没写 type 的照旧
  await build(with_({ pages: {} }, { 'content/pages/x.md': page('order: 随便\n') }))
})

test('自己的小插件能加新类型', async () => {
  const code = "export default { name: 'cards', title: '卡片', protocol: '0.1', files: site => ({ 'cards.txt': site.special.card.map(one => one.id + one.tone).join() }) }"
  const root = with_({ cards: {} }, { 'plugins/cards.js': code, 'data/types.yml': '- { type: page, name: 独立页面 }\n- { type: panel, name: 面板 }\n- { type: card, name: 卡片, fields: [{ key: tone, name: 颜色, kind: color, default: "#ffffff" }] }\n', 'content/pages/a.md': page('type: card\norder: 2\n'), 'content/pages/b.md': page("type: card\norder: 1\ntone: '#123456'\n") })
  await build(root)
  assert.equal(out(root, 'cards.txt'), 'b#123456,a#ffffff')
})

test('表单：每种字段写错都说得清，对的填好默认值，没写进说明的键留着', async () => {
  const fields = [['line', '甲'], ['long', '甲\n乙'], ['lines', ['甲']], ['switch', true], ['url', '/a/'], ['color', '#123456'], ['date', '2026-02-28'], ['when', 2026], ['number', 3], ['pick', '甲']]
  const form = JSON.stringify({ title: '试', groups: [{ group: '一', fields: [...fields.map(([kind]) => ({ key: kind, name: kind, kind, ...(kind === 'line' && { most: 5 }), ...(kind === 'pick' && { choices: ['甲'] }) })), { key: 'art', name: 'art', kind: 'pixels', size: 2, color: 'color' }, { key: 'to', name: '止', kind: 'date', after: 'date' }, { key: 'rows', name: '条目', kind: 'list', most: 2, fields: [{ key: 'name', name: '名字', kind: 'line', must: true }] }] }] })
  const put = data => site({ 'data/x.form.yml': form, 'data/x.yml': JSON.stringify(data) }), good = Object.fromEntries(fields)
  const { site: one } = await make(put({ ...good, art: '#+\no.\n', extra: { a: 1 }, rows: [{ name: '甲', icon: '#' }] }))
  assert.deepEqual(one.form('x').rows, [{ name: '甲', icon: '#' }])
  assert.deepEqual(one.form('x').extra, { a: 1 })
  assert.equal(one.form('x').when, '2026')
  const bad = (data, why) => assert.rejects(make(put(data)), why)
  await bad({ line: '一二三四五六' }, /data\/x\.yml：line最多 5 个字/)
  await bad({ line: '甲\n乙' }, /line只能写一行/)
  await bad({ lines: '甲' }, /lines要一句一行/)
  await bad({ switch: '开' }, /switch要写 true/)
  await bad({ url: 'a.b' }, /url只能是/)
  await bad({ when: '2026-13' }, /when要写成/)
  await bad({ number: '3' }, /number要写成整数/)
  await bad({ art: '##\n#' }, /art是一张像素图/)
  await bad({ art: '#x' }, /art是一张像素图/)
  await bad({ pick: '乙' }, /pick只能是甲/)
  await bad({ rows: [{ name: '甲' }, {}] }, /条目第 2 条的名字不能为空/)
  await bad({ rows: [{ name: '甲' }, { name: '甲' }, { name: '甲' }] }, /条目最多 2 条/)
  await bad(['甲'], /data\/x\.yml：要写成 名字: 内容/)
})

test('表单：整个文件是一个列表的也行，说明本身写错会说', async () => {
  const rows = "title: 友链\nrows: { name: 友链, most: 9, fields: [{ key: name, name: 名字, kind: line, must: true }] }\n"
  await make(site({ 'data/links.form.yml': rows }))
  await assert.rejects(make(site({ 'data/links.form.yml': rows, 'data/links.yml': '- { url: /a/ }' })), /data\/links\.yml：第 1 条的名字不能为空/)
  await assert.rejects(make(site({ 'data/links.form.yml': 'title: 友链\n' })), /links\.form\.yml 要写 groups/)
  await assert.rejects(make(site({ 'data/links.form.yml': rows.replace('kind: line', 'kind: 字') })), /links\.form\.yml：name 要写 key、name 和 kind/)
})

test('进行中的项目和赞助：关着什么都没有，开了有页面和入口，收款码点了才露出来', async () => {
  const on = 'show: true\ntext: 谢谢\nways:\n  - { name: 微信, show: true, url: https://example.com/pay }\n  - { name: 不显示的, url: https://example.com/no }\npeople: [{ name: 小满, date: 2026-01-01 }]\nstar_show: true\n'
  const plugins = { projects: {}, sponsor: {}, doing: {}, side: {} }, side = { 'data/side.yml': 'links: [{ group: 逛逛, name: 赞助, url: /sponsor/ }]' }
  const root = with_(plugins, { ...side, 'data/sponsor.yml': on, 'content/posts/w.md': post('浇水', 'abbrlink: w\nproject: watering\n'), 'data/projects.yml': "- { id: watering, name: 浇水提醒, tagline: 该浇水了, since: 2025-01-01, day: '#123456', night: '#abcdef', repo: 'https://example.com/w' }" })
  await build(root)
  assert.match(out(root, 'sponsor/index.html'), /<details><summary>微信[\s\S]*小满/)
  assert.doesNotMatch(out(root, 'sponsor/index.html'), /不显示的/)
  assert.match(out(root, 'posts/w/index.html'), /<a href="https:\/\/example\.com\/w">觉得有用的话，欢迎点个 Star<\/a>/)
  assert.match(out(root, 'index.html'), /进行中的项目[\s\S]*雨水桶/)
  const off = with_(plugins, { ...side, 'data/doing.yml': 'show: false\nitems: []\n' })
  await build(off)
  assert.ok(!has(off, 'sponsor/index.html'))
  assert.doesNotMatch(out(off, 'index.html'), /sponsor|进行中的项目/)
  assert.deepEqual(check(off).wrong, [])
})
