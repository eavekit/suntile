// 读文章和单页，算出摘要、目录和相关文章
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import yaml from 'js-yaml'
import { render, slug } from './markdown.js'
import { learn, plainly } from './phrase.js'
import { today, zoneOf } from './time.js'

// 报错时说的文件名：data/doing.yml、content/posts/某篇.md，不带前面的文件夹
const told = file => file.replaceAll('\\', '/').match(/(?:data|content\/[^/]+)\/[^/]+$/)?.[0] ?? path.basename(file)
// 常见的几种写错，js-yaml 说的是英文
const WHY = [
  [/within a (single|double) quoted/, '引号少了一半'],
  [/^duplicated mapping key/, '这个名字前面写过了'],
  [/^tab characters/, '缩进要用空格，不能用 Tab'],
  [/indentation|line break|comma|colon|multiline key|flow collection|document separator/, '看看这一行和上一行的缩进、冒号、引号和括号']
]
// skip 是这一段前面还有几行。原来的报错会带上那几行的内容，这里只留行号
const parse = (text, file, skip = 0) => {
  try { return yaml.load(text, { schema: yaml.CORE_SCHEMA }) } catch (error) {
    const line = error.mark?.line, why = WHY.find(([test]) => test.test(error.reason))?.[1]
    throw new Error(`${told(file)}${line == null ? ' ' : ` 第 ${Math.min(line, text.trimEnd().split('\n').length - 1) + 1 + skip} 行`}写得不对${why ? `：${why}` : ''}`)
  }
}
export const load = file => parse(fs.readFileSync(file, 'utf8'), file)
const list = value => (value == null ? [] : [value].flat().map(String))
// 写了 password 就是想加密。0000 不加引号会读成 0，false 会读成假，空着的更不算，都停下来，不能当成没写而公开出去。只说是哪一篇
// 全角的字母、看不见的字符，人眼里都是同一个 password
const clean = text => text.normalize('NFKC').replace(/\p{Cf}/gu, '')
const secret = key => clean(key).trim().toLowerCase() === 'password'
// 缩进错了，password 会跑到标签、分类或者一段说明里面去
const buried = value => (typeof value === 'string' ? /^\s*["']?password["']?\s*:/im.test(clean(value)) : value && typeof value === 'object' && Object.entries(value).some(([key, inner]) => secret(key) || buried(inner)))
const guard = (head, file) => {
  if (head != null && (typeof head !== 'object' || Array.isArray(head))) throw new Error(`${told(file)}：开头那段要写成 名字: 内容`)
  const key = Object.keys(head ?? {}).find(secret)
  if (key && key !== 'password') throw new Error(`${told(file)}：要加密的话，password 用半角小写，前后不留空`)
  if (key && (typeof head.password !== 'string' || !head.password.trim())) throw new Error(`${told(file)}：password 要写成两边加引号的文字，不能空着`)
  if (Object.entries(head ?? {}).some(([key, value]) => key !== 'password' && buried(value))) throw new Error(`${told(file)}：password 要单独写一行，前面不缩进`)
  return head
}
export const front = file => {
  const [, head, body] = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/) ?? []
  if (head == null) throw new Error(`${told(file)}：开头要有一段用 --- 围起来的设置`)
  // 加密文章只说是哪一篇，别的都不说
  if (/password/i.test(clean(head))) {
    let made
    try { made = parse(head, file) } catch { throw new Error(`${told(file)}：开头那段写得不对`) }
    return { ...guard(made, file), body, file }
  }
  return { ...guard(parse(head, file, 1), file), body, file }
}
export const markdowns = folder => (fs.existsSync(folder) ? fs.readdirSync(folder).filter(name => name.endsWith('.md')).map(name => path.join(folder, name)) : [])
const day = value => { const [y, m, d] = String(value).split(/[- T]/); return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}` }
// 书脊上写不下全名：去掉“2023年学习记录：”这类前缀，和冒号后面的副标题
const brief = title => {
  const parts = title.replace(/【.*?】|（.*?）/g, '').split('：').map(part => part.replace(/^\d{4}年/, '').trim()).filter(Boolean)
  return /学习记录$/.test(parts[0]) ? parts.at(-1) : parts[0]
}
// 摘要只是把标题又说了一遍
const bare = text => String(text).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
const same = (text, title) => bare(title).includes(bare(text))
// 没写 abbrlink 的文章用标题算一个，算法与原来的 hexo-abbrlink 相同
export const idOf = post => String(post.abbrlink ?? zlib.crc32(post.title).toString(16))
// 公式在网页里有给眼睛看的和给读屏的两份，搜索和摘要只要一份能直接读的文字
const SIGN = { le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠', times: '×', cdot: '·', sum: '∑', int: '∫', lfloor: '⌊', rfloor: '⌋' }
const flat = text => text.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '$1/$2').replace(/([\^_])\{([^{}]{2,})\}/g, '$1($2)').replace(/\\([a-z]+) ?/gi, (_, name) => SIGN[name] ?? name).replace(/[{}]/g, '')
const tex = html => html.split('<span class="katex">').map((part, i) => {
  if (!i) return part
  let depth = 1, end = 0
  for (const tag of part.matchAll(/<(\/?)span\b[^>]*>/g)) if (!(depth += tag[1] ? -1 : 1)) { end = tag.index + tag[0].length; break }
  return flat(part.match(/<annotation[^>]*>([\s\S]*?)<\/annotation>/)[1]) + part.slice(end)
}).join('')
const plain = html => tex(plainly(html)).replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()

// 读一个网站文件夹：data/site.yml、content/posts、content/pages。locked 传 false 就跳过加密文章
export const read = (root, { drafts = false, locked: keep = true, ...options } = {}) => {
  const folder = path.join(root, 'content/posts'), files = path.join(root, 'public')
  const data = (name, none = []) => { const file = path.join(root, 'data', `${name}.yml`); return fs.existsSync(file) ? load(file) ?? none : none }
  const config = data('site', null), notes = data('summaries', {})
  if (!config?.url || !config.title) throw new Error('data/site.yml 里要有 url 和 title')
  config.url = config.url.replace(/\/$/, '')
  const zone = zoneOf(config)
  const shape = post => {
    const id = idOf(post), locked = post.password != null
    // 加密文章平时只有标题和地址，正文和密码不跟着别的数据走
    const { html, toc } = locked ? { html: '', toc: [] } : render(post.body, { root: files, site: config.url, fold: post.highlight_shrink, ...options })
    const title = String(post.title).replace(/ - /, '：').replace(/】\s+/, '】'), date = day(post.date), updated = post.updated ? day(post.updated) : date
    const words = plain(html.replace(/<div class="code[\s\S]*?<\/pre><\/div>/g, '')), code = (html.match(/class="ln"/g) || []).length
    const item = {
      id, locked, html, toc, url: `/posts/${id}/`, title, raw: String(post.title), short: brief(title), date, time: String(post.date).split(' ')[1] || '08:00:00',
      // date 是发布时间，updated 是最后一次改正文的日子，没改过就和 date 一样
      updated, edited: updated > date,
      tags: list(post.tags), path: list(post.categories), project: post.project, sticky: Math.max(0, Number(post.sticky) || 0), comments: post.comments !== false, license: post.copyright !== false,
      summary: post.description && !same(post.description, title) ? post.description : notes[id] || '', source: locked ? '' : post.body.trim(), text: words, minutes: Math.max(1, Math.round(words.length / 420 + code / 60))
    }
    // 只有上锁那一步（lib/lock.js）会来取
    if (locked) Object.defineProperty(item, 'secret', { value: { password: String(post.password), open: () => ({ ...shape({ ...post, password: null }), source: '', comments: false, opened: true }) } })
    return item
  }
  const sources = markdowns(folder).map(front).filter(post => (drafts || !post.draft) && (keep || !post.password))
  for (const post of sources) {
    if (!post.title || !post.date) throw new Error(`${told(post.file)}：开头要写 title 和 date`)
    for (const key of ['date', 'updated']) if (post[key] && !/^\d{4}-\d{1,2}-\d{1,2}(?!\d)/.test(post[key])) throw new Error(`${told(post.file)}：${key} 要写成 2026-01-31 这样`)
  }
  learn(sources.filter(post => !post.password).flatMap(post => [post.tags, post.categories, post.keywords].flatMap(list)))
  const posts = sources.map(shape).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)), used = new Map()
  for (const post of posts) { if (used.has(post.url)) throw new Error(`《${post.title}》和《${used.get(post.url)}》的地址一样，改一下其中一篇的 abbrlink`); used.set(post.url, post.title) }
  const open = posts.filter(post => !post.locked)
  relate(open)
  // 单页：关于、留言板这些，文件名就是名字
  const single = Object.fromEntries(markdowns(path.join(root, 'content/pages')).map(file => {
    const page = front(file)
    if (page.password) throw new Error(`${told(file)}：单页不能加密，要加密就写成文章`)
    return [path.basename(file, '.md'), { ...page, ...render(page.body, { root: files, site: config.url, ...options }) }]
  }))
  return {
    // zone 是网站的时区，today() 是那里今天几号
    root, config, zone, today: () => today(zone), data, posts, open, recent: open, single,
    // 置顶只管排在最前面，别处和普通文章一样。数字大的在前，一样大的新的在前
    pinned: open.filter(post => post.sticky).sort((a, b) => b.sticky - a.sticky),
    // 小插件往这几样里加：line 是时间线，find 是搜索里除文章以外的，hidden 是不让搜索引擎收的地址
    line: open.map(p => ({ date: p.date, kind: '文章', title: p.title, url: p.url })), find: [], hidden: []
  }
}

// 相关文章：用二元词的 TF-IDF 比较正文，标签和分类相同的加分
const relate = posts => {
  const grams = text => { const out = new Map(); for (const word of text.toLowerCase().match(/[a-z][a-z0-9+#]*|[一-鿿]{2,}/g) || []) if (/[a-z]/.test(word)) out.set(word, (out.get(word) || 0) + 1); else for (let i = 0; i < word.length - 1; i++) { const g = word.slice(i, i + 2); out.set(g, (out.get(g) || 0) + 1) } return out }
  const docs = posts.map(p => grams(`${p.title} ${p.title} ${p.tags.join(' ')} ${p.toc.map(h => h.title).join(' ')} ${p.text}`)), seen = new Map()
  docs.forEach(doc => doc.forEach((_, g) => seen.set(g, (seen.get(g) || 0) + 1)))
  const vectors = docs.map(doc => { const v = new Map(); let sum = 0; doc.forEach((n, g) => { const w = (1 + Math.log(n)) * Math.log(posts.length / seen.get(g)); if (w > 0) { v.set(g, w); sum += w * w } }); return [v, Math.sqrt(sum)] })
  posts.forEach((post, i) => {
    post.related = posts.map((other, j) => {
      if (i === j) return [0, other]
      let dot = 0
      vectors[i][0].forEach((w, g) => { dot += w * (vectors[j][0].get(g) || 0) })
      const same = other.path.at(-1) === post.path.at(-1) ? .04 : 0
      return [dot / (vectors[i][1] * vectors[j][1] || 1) + same, other]
    }).filter(([score]) => score > .06).sort((a, b) => b[0] - a[0]).slice(0, 3).map(([, other]) => other)
  })
}

export const tagUrl = tag => `/tags/${slug(tag)}/`
export const pathUrl = (chain, i = chain.length - 1) => `/categories/${chain.slice(0, i + 1).map(slug).join('/')}/`
