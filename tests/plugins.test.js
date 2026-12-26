import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from '../lib/build.js'
import { check } from '../lib/check.js'
import { config, has, out, site } from './helper.js'

const ALL = { feed: {}, sitemap: {}, markdown: {}, search: {}, projects: {}, awards: {}, timeline: {}, links: {}, comments: { server: 'https://c.example.com' }, updates: {}, version: {}, calendar: {}, stale: {}, stats: {}, share: {}, wrong: {}, now: { text: '在浇水' }, side: { groups: [{ name: '逛', links: [{ name: '关于', url: '/about/' }] }] }, edit: { url: 'https://admin.example.com' }, arcade: {} }
const awards = '- { date: 2026-07, group: 全国, prize: 一等奖, name: 示例比赛 }\n- { date: 2024, group: 校级, prize: 二等奖, name: 小比赛, only: 时间线 }\n'

test('每个都能单独关掉，网站照样生成，没有断掉的链接', async () => {
  for (const name of Object.keys(ALL)) {
    const root = site({ 'data/site.yml': config({ ...ALL, [name]: false }), 'data/awards.yml': awards })
    await build(root)
    assert.deepEqual(check(root).wrong, [], name)
  }
})

test('一个都不装也能用', async () => {
  const root = site({ 'data/site.yml': config({}) })
  await build(root)
  assert.deepEqual(check(root).wrong, [])
  assert.ok(!has(root, 'atom.xml'))
})

test('奖项：有自己的一页，进时间线和搜索，only 的不晾出来', async () => {
  const root = site({ 'data/site.yml': config(ALL), 'data/awards.yml': awards })
  await build(root)
  assert.match(out(root, 'awards/index.html'), /示例比赛/)
  assert.doesNotMatch(out(root, 'awards/index.html'), /小比赛/)
  assert.match(out(root, 'archives/index.html'), /<small>竞赛<\/small> [^\n]*示例比赛 一等奖/)
  assert.match(out(root, 'search.json'), /示例比赛 一等奖/)
})

test('评论框在文章末尾，脚本也带上', async () => {
  const root = site({ 'data/site.yml': config(ALL) })
  await build(root)
  assert.match(out(root, 'posts/tomato/index.html'), /data-server="https:\/\/c\.example\.com" data-zone="Asia\/Shanghai" data-adapter="\/assets\/comments-twikoo\.js"/)
  assert.ok(has(root, 'assets/comments-twikoo.js') && has(root, 'assets/comments.js'))
})

test('网站自己的小插件：四步都接得上', async () => {
  const root = site({
    'data/site.yml': config({ hello: { word: '你好呀' }, search: {} }),
    'plugins/hello.js': `export default { name: 'hello', title: '问好', protocol: '0.1', options: { word: '' },
      read(site, { word }) { site.find.push({ t: word, u: '/hello/' }) },
      pages: (site, { word }) => ({ '/hello/': site.view('hello', () => ({ title: word, url: '/hello/', body: word })) }),
      slots: { 'post.end': (site, { word }, post) => word + post.id },
      files: (site, { word }) => ({ 'hello.txt': word }) }`
  })
  await build(root)
  assert.match(out(root, 'hello/index.html'), /<main id="main">你好呀<\/main>/)
  assert.match(out(root, 'posts/tomato/index.html'), /你好呀tomato/)
  assert.match(out(root, 'search.json'), /你好呀/)
  assert.equal(out(root, 'hello.txt'), '你好呀')
})

test('写错了就停下，说出是哪个', async () => {
  const plugin = (text, plugins = { x: {} }) => build(site({ 'data/site.yml': config(plugins), 'plugins/x.js': `export default { name: 'x', protocol: '0.1', ${text} }` }))
  await assert.rejects(plugin('', { nope: {} }), /没有叫 nope 的小插件/)
  await assert.rejects(plugin('', { feed: { colour: 1 } }), /feed：没有 colour 这个设置/)
  await assert.rejects(plugin('', { feed: 3 }), /feed 的设置要写成/)
  await assert.rejects(plugin('page: 1'), /x：没有 page 这一项/)
  await assert.rejects(plugin(`protocol: '9'`), /x：协议是 9/)
  await assert.rejects(plugin(`pages: () => ({ '/about/': '' })`), /主题.*小插件 x.*\/about\//)
  await assert.rejects(plugin(`files: () => ({ '../../../x': '' })`), /写到了网站外面/)
  await assert.rejects(plugin('', { comments: {} }), /要写 server/)
})
