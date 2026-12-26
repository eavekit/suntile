import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { build } from '../lib/build.js'
import { check, walk } from '../lib/check.js'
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

test('写了 password 就不会当成没加密：读不成文字的、空的都停下，只说是哪一篇', async () => {
  const file = 'content/posts/s.md', at = 'content/posts/s.md：', quote = `${at}password 要写成两边加引号的文字，不能空着`
  const run = async (line, options) => { const root = site({ [file]: SECRET.replace(/^password:.*$/m, () => line) }); try { await build(root, options); return root } catch (error) { assert.ok(!has(root, 'index.html')); return error.message } }
  for (const value of ['0000', '0', 'false', 'true', '', '""', "'  '", 'null', '~', '12345678', '1e5', '0x1f', '1.50', '[]', '[悄悄话]', '{ a: 悄悄话 }', '\n  - 悄悄话', '|\n']) assert.equal(await run(`password: ${value}`), quote, value)
  // 草稿、跳过加密文章的预览也一样
  assert.equal(await run('draft: true\npassword: 0000'), quote)
  assert.equal(await run('password: 0000', { locked: false }), quote)
  for (const key of ['Password', 'PASSWORD', '"password "', 'pass\u200bword', '\u2060password', 'ｐａｓｓｗｏｒｄ']) assert.equal(await run(`${key}: 悄悄话悄悄话`), `${at}要加密的话，password 用半角小写，前后不留空`)
  // 缩进错了，跑到别的里面去了
  for (const value of ['categories:\n  password: 悄悄话悄悄话', 'categories:\n  - password: 悄悄话悄悄话', 'categories: [{ a: { Password: 悄悄话悄悄话 } }]', 'description: |\n  说明\n  password: 悄悄话悄悄话', '<<: { password: 悄悄话悄悄话 }', 'categories:\n  pass\u200bword： 悄悄话悄悄话']) assert.equal(await run(value), `${at}password 要单独写一行，前面不缩进`, value)
  // 整段写成列表
  await assert.rejects(build(site({ [file]: '---\n- title: 悄悄话\n- password: "0000"\n---\n谁都不该看到\n' })), { message: `${at}开头那段要写成 名字: 内容` })
  await assert.rejects(build(site({ 'content/pages/s.md': '---\ntitle: 悄悄话\npassword: "00000000"\n---\n谁都不该看到\n' })), { message: 'content/pages/s.md：单页不能加密，要加密就写成文章' })
  // 只是提到这个词的，照样公开
  assert.doesNotMatch(out(await run('description: 忘了 password 怎么办，password 是什么'), 'posts/hush/index.html'), /id="sealed"/)
  // 加了引号的 0000、false 照样加密
  for (const value of ['"0000"', "'false'", '悄悄话悄悄话悄悄']) {
    const root = await run(`password: ${value}`)
    assert.match(out(root, 'posts/hush/index.html'), /id="sealed"/, value)
    for (const one of walk(path.join(root, 'dist'))) assert.ok(!fs.readFileSync(path.join(root, 'dist', one), 'utf8').includes('谁都不该'), one)
    assert.deepEqual(check(root).wrong, [])
  }
})

test('图片地址带着内容的短码，原名换了图就变；没有的图、外站的、已经带了问号的不动', async () => {
  const { default: sharp } = await import('sharp')
  const paint = color => sharp({ create: { width: 400, height: 300, channels: 3, background: color } }).png({ compressionLevel: 0 }).toBuffer()
  const body = '![大图](/assets/big.png)\n\n<img src=\'/assets/code.png\' alt=""> <img src="/assets/a.svg" alt=""> <img src="/assets/old.webp?v=1" alt=""> <img src="https://example.org/a.png" alt=""> <img src="//example.org/b.png" alt="">'
  const root = site({ 'content/posts/a.md': post('图', 'abbrlink: pic\n', body), 'public/assets/big.png': await paint('#f00'), 'public/assets/code.png': await paint('#0f0'), 'public/assets/a.svg': '<svg xmlns="http://www.w3.org/2000/svg"/>', 'public/assets/old.webp': 'x' })
  const page = () => out(root, 'posts/pic/index.html'), codeOf = (name, quote = '"') => page().match(new RegExp(`src=${quote}/assets/${name.replaceAll('.', '\\.')}\\?v=([\\da-f]{8})${quote}`))?.[1]
  await build(root)
  const first = ['big.png.webp', 'a.svg'].map(name => codeOf(name)), money = codeOf('code.png', "'")
  assert.ok(first.every(Boolean) && money)
  assert.match(page(), /old\.webp\?v=1"/); assert.match(page(), /src="https:\/\/example\.org\/a\.png"/); assert.match(page(), /src="\/\/example\.org\/b\.png"/)
  assert.deepEqual(check(root).wrong, [])
  // 没变的再生成一次，短码不变；换了图才变，比较时只列出图
  const old = path.join(root, 'before'); fs.renameSync(path.join(root, 'dist'), old); await build(root)
  assert.equal(codeOf('big.png.webp'), first[0])
  fs.writeFileSync(path.join(root, 'public/assets/big.png'), await paint('#00f')); await build(root)
  assert.notEqual(codeOf('big.png.webp'), first[0]); assert.deepEqual([codeOf('a.svg'), codeOf('code.png', "'")], [first[1], money])
  assert.deepEqual((await compare(root, old)).changed.sort(), ['assets/big.png', 'assets/big.png.webp'])
  // 指到没有的图，照旧说得出来
  fs.writeFileSync(path.join(root, 'content/posts/b.md'), post('缺图', 'abbrlink: lost\n', '<img src="/assets/none.webp" alt="">')); await build(root)
  assert.match(check(root).wrong.join(), /none\.webp 不存在/)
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
