#!/usr/bin/env node
// 命令行。都在网站的文件夹里运行
import path from 'node:path'
import { build } from '../lib/build.js'
import { check } from '../lib/check.js'
import { compare } from '../lib/compare.js'
import { dev } from '../lib/dev.js'
import { create, init } from '../lib/new.js'

const HELP = `明瓦 SunTile

suntile init 文件夹      拿示例开一个新网站
suntile dev              边改边看，http://localhost:4000
suntile new 标题         写新文章
suntile build            生成到 dist/，加 --drafts 带上草稿
suntile check            上线前检查：加密文章有没有漏、链接有没有断、样式名有没有撞
suntile compare 旧的     拿 dist/ 和另一次生成的比，看哪些文件变了`

const root = process.cwd(), [what, ...rest] = process.argv.slice(2), words = rest.filter(one => !one.startsWith('--'))
const stop = text => { console.error(text); process.exitCode = 1 }
const DO = {
  async build() {
    const start = performance.now(), { pages, files } = await build(root, { drafts: rest.includes('--drafts') })
    console.log(`${pages} 页，${files} 个文件，用时 ${Math.round(performance.now() - start)} ms`)
  },
  check() {
    const { files, wrong } = check(root)
    if (wrong.length) stop(wrong.join('\n')); else console.log(`${files} 个文件，没有问题`)
  },
  async compare() {
    if (!words[0]) return stop('后面写上旧的那份在哪个文件夹')
    const { gone, added, order, changed, same } = await compare(root, path.resolve(words[0]))
    for (const [name, list] of [['少了', gone], ['多了', added], ['只换了先后', order], ['变了', changed]]) if (list.length) console.log(`${name} ${list.length} 个：\n${list.map(file => `  ${file}`).join('\n')}`)
    console.log(`${same} 个一样`)
    if (gone.length || changed.length) process.exitCode = 1
  },
  dev() { dev(root, Number(process.env.PORT) || 4000, process.env.HOST || '127.0.0.1') },
  new() { if (!words.length) return stop('suntile new 标题'); const { file, url } = create(root, words.join(' ')); console.log(`${file}\n${url}`) },
  init() { if (!words[0]) return stop('suntile init 文件夹'); init(path.resolve(words[0])); console.log(`好了。接着：\n\n  cd ${words[0]}\n  npm install 明瓦的安装包\n  npm run dev`) }
}
try { if (Object.hasOwn(DO, what ?? '')) await DO[what](); else { console.log(HELP); if (what && what !== 'help' && what !== '--help') process.exitCode = 1 } } catch (error) { stop(process.env.DEBUG ? error.stack : `没做成：${error.message}`) }
