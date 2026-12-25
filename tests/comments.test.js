import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from '../lib/build.js'
import sunpane from '../plugins/comments/sunpane.js'
import { config, has, out, site } from './helper.js'

/** 假的后台：answer(带没带 Cookie) 给出回答，返回每次是怎么问的 */
const fake = (t, answer) => {
  const asked = []
  t.mock.method(globalThis, 'fetch', async (url, more = {}) => { const own = more.credentials === 'include'; asked.push([new URL(url).pathname, own]); return Response.json(answer(own)) })
  return asked
}
const page = more => ({ open: true, count: 0, items: [], next: null, token: 't', ...more })

test('晴窗的脚本自带，网站不用放', async () => {
  const root = site({ 'data/site.yml': config({ comments: { adapter: 'sunpane', server: 'https://talk.example.com' } }) })
  await build(root)
  assert.match(out(root, 'posts/tomato/index.html'), /data-adapter="\/assets\/comments-sunpane\.js"/)
  for (const name of ['comments', 'comments-sunpane', 'comments-login']) assert.ok(has(root, `assets/${name}.js`), name)
})

test('没开访客登录：一次都不带 Cookie，不然后台不收', async t => {
  const asked = fake(t, () => page()), api = sunpane('https://talk.example.com/')
  await api.list('/a/'); await api.submit({ path: '/a/', nick: '路人', text: '你好' })
  assert.deepEqual(asked, [['/v1/comments', false], ['/v1/comments', false]])
})

test('开了访客登录：认出来以后都带着，不多问', async t => {
  const asked = fake(t, () => page({ login: true, waiting: [] })), api = sunpane('https://talk.example.com')
  assert.equal((await api.list('/a/')).login, true)
  await api.list('/a/'); await api.submit({ path: '/a/', text: '你好' })
  assert.deepEqual(asked.map(([, own]) => own), [false, true, true, true])
})

test('登录用不了，或者带着 Cookie 连不上：照样能看，不能写', async t => {
  const asked = fake(t, () => page({ open: false, login: true, away: true, waiting: [] }))
  assert.equal((await sunpane('https://talk.example.com').list('/a/')).away, true)
  assert.equal(asked.length, 1)
  t.mock.reset()
  fake(t, own => { if (own) throw new TypeError('fetch failed'); return page({ login: true, waiting: [], items: [{ id: 'a', nick: '小林', replies: [] }] }) })
  const got = await sunpane('https://talk.example.com').list('/a/')
  assert.ok(got.away && !got.open && got.items.length === 1)
})
