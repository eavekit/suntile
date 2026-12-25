// 上线前的检查：加密文章的原文和密码没有漏出去，站内链接和旧网站的每个地址都还在，样式名没有撞
import fs from 'node:fs'
import path from 'node:path'
import { front, markdowns } from './posts.js'
import { clash } from './styles.js'

export const walk = dir => fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter(one => one.isFile()).map(one => path.relative(dir, path.join(one.parentPath, one.name)).replaceAll('\\', '/')).sort()

// 返回 { files: 有几个文件, wrong: 不对的地方 }
export const check = root => {
  const dist = path.join(root, 'dist'), wrong = new Set()
  if (!fs.existsSync(dist)) throw new Error('还没有 dist，先生成一遍')
  const files = walk(dist), known = new Set(files)
  const texts = files.filter(file => /\.(html|md|js|json|xml|txt|css)$/.test(file)).map(file => [file, fs.readFileSync(path.join(dist, file), 'utf8')])

  for (const post of markdowns(path.join(root, 'content/posts')).map(front).filter(post => post.password)) {
    const lines = post.body.split('\n').map(line => line.replace(/[#>*`[\]()!-]/g, '').trim()).filter(line => line.length >= 8)
    const word = new RegExp(`password["']?\\s*[:=]\\s*["']?${String(post.password).replace(/\W/g, '\\$&')}`)
    for (const [file, text] of texts) {
      if (lines.some(line => text.includes(line))) wrong.add(`${file} 里有加密文章的原文`)
      if (word.test(text)) wrong.add(`${file} 里有加密文章的密码`)
    }
  }

  const there = to => known.has(to) || known.has(path.posix.join(to, 'index.html')), old = path.join(root, 'data/old-urls.txt')
  if (fs.existsSync(old)) for (const url of fs.readFileSync(old, 'utf8').split('\n').map(line => line.trim()).filter(Boolean)) if (!there(url.slice(1))) wrong.add(`旧地址 ${url} 没有了，补进 data/moved.yml`)

  // public/ 里原样拷过来的不归这里管，公式的样式是别人的，也不管
  const ours = file => !fs.existsSync(path.join(root, 'public', file)), css = new Map(texts.filter(([file]) => file.endsWith('.css') && !file.startsWith('assets/katex/') && ours(file))), seen = new Set()
  for (const [file, text] of texts.filter(([file]) => file.endsWith('.html') && ours(file))) {
    // 一页用到的样式表放在一起看，同一组只看一次
    const sheets = [...text.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*>/g)].map(([tag]) => tag.match(/\bhref="\/([^"?#]+)/)?.[1]).filter(name => css.has(name)), key = sheets.join()
    if (!seen.has(key)) { seen.add(key); for (const [name, places] of clash(sheets.map(sheet => [sheet, css.get(sheet)]))) wrong.add(`样式名 ${name} 写了不止一处：${places.join('、')}。是两样东西就换个名字，是一样的就并成一条`) }
    for (const [, url] of text.matchAll(/\b(?:href|src)="(\/(?!\/)[^"?#]*)/g)) {
      const to = decodeURIComponent(url).replaceAll('&amp;', '&').slice(1)
      if (!there(to)) wrong.add(`${file} 指到的 ${decodeURIComponent(url)} 不存在`)
    }
  }
  return { files: files.length, wrong: [...wrong] }
}
