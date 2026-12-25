import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { build } from '../lib/build.js'
import { check } from '../lib/check.js'
import { compare } from '../lib/compare.js'
import { create, init } from '../lib/new.js'
import { config, has, out, post, site } from './helper.js'

const SECRET = post('悄悄话', 'password: longpassword\nabbrlink: hush\ntags: [暗号]\n', '## 里面\n\n这一句谁都不该在外面看到。')

test('示例网站生成得出来，检查也过', async () => {
  const root = site()
  await build(root)
  assert.deepEqual(check(root).wrong, [])
  assert.match(out(root, 'posts/tomato/index.html'), /阳台种番茄的一个夏天/)
})

test('加密文章：原文和密码哪里都没有，也不进搜索、订阅、地图和原文目录', async () => {
  const root = site({ 'content/posts/s.md': SECRET })
  await build(root)
  assert.deepEqual(check(root).wrong, [])
  for (const file of ['search.json', 'atom.xml', 'sitemap.xml', 'sitemap.txt', 'llms.txt']) assert.doesNotMatch(out(root, file), /hush|悄悄话/, file)
  assert.ok(!has(root, 'posts/hush/index.md'))
  assert.match(out(root, 'posts/hush/index.html'), /id="sealed"/)
})

test('检查查得出漏出去的原文和密码', async () => {
  const root = site({ 'content/posts/s.md': SECRET })
  await build(root)
  fs.writeFileSync(path.join(root, 'dist/a.html'), '这一句谁都不该在外面看到。')
  fs.writeFileSync(path.join(root, 'dist/b.json'), '{"password":"longpassword"}')
  assert.deepEqual(check(root).wrong.sort(), ['a.html 里有加密文章的原文', 'b.json 里有加密文章的密码'])
})

test('草稿平时不出现', async () => {
  const root = site({ 'content/posts/d.md': post('没写完', 'abbrlink: later\ndraft: true\n') })
  await build(root); assert.ok(!has(root, 'posts/later/index.html'))
  await build(root, { drafts: true }); assert.ok(has(root, 'posts/later/index.html'))
})

test('旧地址：跳到新位置，指错了就停下，少了检查得出来', async () => {
  const root = site({ 'data/moved.yml': '/old/: /about/\n', 'data/old-urls.txt': '/old/\n/lost/\n' })
  await build(root)
  assert.match(out(root, 'old/index.html'), /url=\/about\//)
  assert.deepEqual(check(root).wrong, ['旧地址 /lost/ 没有了，补进 data/moved.yml'])
  await assert.rejects(build(site({ 'data/moved.yml': '/old/: /none/\n' })), /moved\.yml/)
})

test('出错时上一次生成的还在', async () => {
  const root = site()
  await build(root)
  fs.writeFileSync(path.join(root, 'content/posts/bad.md'), '没有开头')
  await assert.rejects(build(root), /bad\.md：开头/)
  assert.ok(has(root, 'index.html'))
})

test('两篇文章地址一样就停下', async () => {
  await assert.rejects(build(site({ 'content/posts/x.md': post('重复', 'abbrlink: tomato\n') })), /地址一样/)
})

test('写坏了会说是哪个文件第几行，不带里面的内容；加密文章只说是哪一篇', async () => {
  const wrong = async (file, text) => { try { await build(site({ [file]: text })) } catch (error) { return error.message } }
  assert.equal(await wrong('data/projects.yml', '- id: a\n  name: 甲\n- id: b\n  name: 乙: 丙\n  url: /\n'), 'data/projects.yml 第 4 行写得不对：看看这一行和上一行的缩进、冒号、引号和括号')
  assert.equal(await wrong('data/projects.yml', 'a: 1\nb: 2\na: 3\n'), 'data/projects.yml 第 3 行写得不对：这个名字前面写过了')
  assert.equal(await wrong('data/projects.yml', 'a: "少一半\nb: 2\n'), 'data/projects.yml 第 2 行写得不对：引号少了一半')
  assert.equal(await wrong('content/posts/a.md', post('甲', 'tags: [乙\nabbrlink: a\n')), 'content/posts/a.md 第 5 行写得不对：看看这一行和上一行的缩进、冒号、引号和括号')
  assert.match(await wrong('content/pages/about.md', '---\ntitle: 关于: 我\n---\n正文\n'), /^content\/pages\/about\.md 第 2 行写得不对/)
  assert.equal(await wrong('content/posts/a.md', SECRET.replace('abbrlink', ' abbrlink')), 'content/posts/a.md：开头那段写得不对')
  assert.equal(await wrong('content/posts/a.md', post('甲').replace('2026-01-02', '昨天')), 'content/posts/a.md：date 要写成 2026-01-31 这样')
})

test('比较：加密文章每次密文不同也算一样，改过的认得出来', async () => {
  const root = site({ 'content/posts/s.md': SECRET }), old = path.join(root, 'before')
  await build(root); fs.renameSync(path.join(root, 'dist'), old)
  await build(root)
  let got = await compare(root, old)
  assert.deepEqual([got.changed, got.gone, got.added], [[], [], []])
  fs.writeFileSync(path.join(root, 'content/posts/s.md'), SECRET.replace('谁都不该', '没人该'))
  await build(root); got = await compare(root, old)
  assert.deepEqual(got.changed, ['posts/hush/index.html'])
})

test('新文章是草稿，不盖掉已有的；init 不往有东西的文件夹里放', () => {
  const root = site(), { file } = create(root, '第一篇：开张?')
  assert.match(fs.readFileSync(path.join(root, file), 'utf8'), /draft: true/)
  assert.throws(() => create(root, '第一篇：开张?'))
  assert.throws(() => init(root), /不是空的/)
})

test('订阅里的标题转义过', async () => {
  const root = site({ 'data/site.yml': config({ feed: {} }).replace('试试', '甲 & 乙') })
  await build(root)
  assert.match(out(root, 'atom.xml'), /<title>甲 &amp; 乙<\/title>/)
})
