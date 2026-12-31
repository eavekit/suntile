import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { build, make } from '../lib/build.js'
import { check } from '../lib/check.js'
import { config, out, site } from './helper.js'

const root = path.join(import.meta.dirname, '..'), text = file => fs.readFileSync(path.join(root, file), 'utf8')

test('说明里的书单小插件能跑', async () => {
  const code = text('docs/plugins.md').match(/```js\n([\s\S]*?)```/)[1].replace("'suntile'", `'${path.join(root, 'index.js')}'`)
  const one = site({ 'plugins/books.js': code, 'data/books.yml': '- { name: 齐民要术 }', 'data/site.yml': config({ books: {} }) })
  await build(one)
  assert.match(out(one, 'books/index.html'), /<h1>读过的书<\/h1><ul><li>齐民要术<\/li>/)
  assert.deepEqual(check(one).wrong, [])
})

test('自带的小插件都写进了说明，说明里的文件都在', () => {
  const readme = text('README.md')
  for (const name of fs.readdirSync(path.join(root, 'plugins')).filter(name => name.endsWith('.js')).map(name => name.slice(0, -3))) {
    assert.ok(readme.includes(`<img src="docs/icons/${name}-tile.svg" width="40" alt=""> | \`${name}\` |`), name)
    for (const file of [`docs/icons/${name}.svg`, `docs/icons/${name}-tile.svg`]) assert.ok(fs.existsSync(path.join(root, file)), file)
  }
  for (const file of ['README.md', 'CHANGELOG.md', 'docs/plugins.md', 'docs/theme.md', 'docs/games.md', 'docs/admin.md']) for (const [, to] of text(file).matchAll(/\]\((?!https?:|#)([^)#]+)/g)) assert.ok(fs.existsSync(path.join(root, path.dirname(file), to)), `${file}：${to}`)
})

test('更新日志有当前版本，每个版本三项写全', () => {
  const [, ...parts] = text('CHANGELOG.md').split(/^## +/m), { version } = JSON.parse(text('package.json'))
  assert.match(parts[0], new RegExp(`^${version.replaceAll('.', '\\.')} - (\\d{4}-\\d{2}-\\d{2}|未发布)\n`))
  for (const part of parts) assert.deepEqual([...part.matchAll(/^\*\*(.+)\*\*$/gm)].map(one => one[1]), ['更新内容', '升级', '回退'], part.split('\n')[0])
})

test('说明里的游戏能装上', async () => {
  const [, code] = text('docs/games.md').match(/```js\n([\s\S]*?)```/)
  const one = site({ 'plugins/arcade/count.js': code, 'data/site.yml': config({ arcade: { games: { count: { goal: 2 } } } }) })
  await build(one)
  assert.match(out(one, 'assets/play.js'), /\["count","数到十","下",\{"goal":2\}\]/)
  const { default: { start } } = await import(path.join(one, 'plugins/arcade/count.js')), ends = []
  const game = start({ over: (...end) => ends.push(end) }, { goal: 2 })
  game.press('a'); game.press('a')
  assert.deepEqual(ends, [[2, '数完了']])
})

test('说明里的表单写法是对的', async () => {
  const [, form] = text('docs/admin.md').match(/```yaml\n(title: 借书登记[\s\S]*?)```/)
  const { site: one } = await make(site({ 'data/books.form.yml': form, 'data/books.yml': 'books: [{ name: 齐民要术, since: 2024 }]' }))
  assert.deepEqual(one.form('books'), { open: false, text: '随便借', books: [{ name: '齐民要术', since: '2024' }] })
})
