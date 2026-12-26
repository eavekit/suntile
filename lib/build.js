// 生成整站
import fs from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { gone, hop } from './hop.js'
import { code, shrink } from './image.js'
import { seal } from './lock.js'
import { merge, plug } from './plugins.js'
import { load, read } from './posts.js'
import { forms } from './form.js'
import { special } from './special.js'

const need = createRequire(import.meta.url), plain = path.join(import.meta.dirname, '../theme/index.js')
const fileOf = url => `${decodeURIComponent(url.slice(1))}${url.endsWith('/') ? 'index.html' : ''}`
const IMAGE = /(?<= src=")\/[^"]+\.(?:png|jpe?g|gif)(?=")/g
const SHOWN = /(?<= src=(["']))\/(?!\/)[^"'?#]+\.(?:png|jpe?g|gif|webp|svg)(?=\1)/g

// 算出每个文件的内容，不写到硬盘。adjust 能在装小插件之前改设置，例如预览时换掉评论的后端
export const make = async (root, { drafts = false, locked = true, adjust } = {}) => {
  root = path.resolve(root)
  const site = read(root, { drafts, locked }), mine = path.join(root, 'theme/index.js')
  adjust?.(site.config)
  forms(site); special(site, drafts)
  const theme = await import(pathToFileURL(fs.existsSync(mine) ? mine : plain)), more = await plug(site, theme)
  for (const p of site.posts) if (p.locked) p.sealed = await seal(p, theme.post(p.secret.open(), site))

  const drawn = theme.pages(site)
  // 主题已经画了的地址，小插件不用再画
  site.drawn = new Set(Object.keys(drawn))
  const pages = merge([['主题', drawn], ...more.pages()])
  // hidden 是不想让搜索引擎收的页面，主题和小插件都能加，加密文章也不列出去
  site.hidden = [...new Set([...theme.hidden ?? [], ...site.hidden])]
  const hidden = new Set(['/404.html', ...site.hidden, ...site.posts.filter(p => p.locked).map(p => p.url)])
  site.listed = Object.keys(pages).filter(url => !hidden.has(url))
  const files = new Map(Object.entries(merge([['页面', Object.fromEntries(Object.entries(pages).map(([url, body]) => [fileOf(url), String(body)]))], ...more.files(pages), ['主题', Object.fromEntries(Object.entries(await theme.assets(pages, site)).map(([name, body]) => [`assets/${name}`, body]))], ['主题', await theme.files?.(pages, site)]])))

  // 旧地址带到新位置，指错了就停下
  const moved = path.join(root, 'data/moved.yml'), has = (url, id) => pages[url] && (!id || String(pages[url]).includes(`id="${id}"`)), hops = []
  for (const [from, to] of Object.entries((fs.existsSync(moved) && load(moved)) || {})) {
    const [url, id] = to.split('#'), [old, part] = from.split('#')
    if (!has(url, id) || has(old, part) || (part && !pages[old])) throw new Error(`data/moved.yml：${from} 指到的 ${to} 不对`)
    if (part) files.set(fileOf(old), files.get(fileOf(old)).replace('</main>', `${gone(part, to)}</main>`))
    else { hops.push(fileOf(from)); files.set(fileOf(from), String(hop(to, site))) }
  }
  // 小插件往每一页的 <head> 里加的，和认站点用的码
  const verify = Object.entries(site.config.verify ?? {}).flatMap(([name, codes]) => [codes].flat().map(code => `<meta name="${name}" content="${code}">`)).join('')
  const head = site.slot('head').map(String).join('')
  for (const [file, body] of files) if (file.endsWith('.html')) files.set(file, body.replace('<!--head-->', () => head))
  if (verify && files.has('index.html')) files.set('index.html', files.get('index.html').replace('</title>', () => `</title>\n${verify}`))

  // 公式的样式和字体
  const katex = path.dirname(need.resolve('katex/package.json'))
  files.set('assets/katex/katex.min.css', fs.readFileSync(path.join(katex, 'dist/katex.min.css'), 'utf8').replace(/,url\([^)]*\.(?:woff|ttf)\) format\("(?:woff|truetype)"\)/g, ''))
  files.set('assets/licenses/katex.txt', fs.readFileSync(path.join(katex, 'LICENSE')))
  for (const name of fs.readdirSync(path.join(katex, 'dist/fonts'))) if (name.endsWith('.woff2')) files.set(`assets/katex/fonts/${name}`, fs.readFileSync(path.join(katex, 'dist/fonts', name)))

  // 页面里用小图，原图还在原来的地址
  const open = path.join(root, 'public'), small = new Map()
  for (const [file, body] of files) if (file.endsWith('.html')) for (const [url] of body.matchAll(IMAGE)) if (!files.has(fileOf(url)) && fs.existsSync(path.join(open, fileOf(url)))) small.set(url)
  await Promise.all([...small.keys()].map(async url => {
    const file = fileOf(url), data = await shrink(path.join(open, file), path.join(root, '.cache'))
    if (data) { small.set(url, `${url}.webp`); files.set(`${file}.webp`, data) }
  }))
  for (const [file, body] of files) if (file.endsWith('.html')) files.set(file, body.replace(IMAGE, url => small.get(url) ?? url))
  // 图片在访客的浏览器里会存很久。地址带上内容的短码，原名换了图也马上看得到新的
  const codes = new Map(), stamp = url => {
    const file = fileOf(url), from = path.join(open, file)
    if (!codes.has(url)) codes.set(url, files.has(file) ? `?v=${code(files.get(file))}` : fs.existsSync(from) ? `?v=${code(fs.readFileSync(from))}` : '')
    return url + codes.get(url)
  }
  for (const [file, body] of files) if (file.endsWith('.html')) files.set(file, body.replace(SHOWN, stamp))
  for (const file of files.keys()) if (path.isAbsolute(file) || path.normalize(file).startsWith('..')) throw new Error(`${file} 写到了网站外面`)
  return { site, pages, files, hops, open }
}

export const write = (out, files) => {
  for (const [file, body] of files) {
    const to = path.join(out, file)
    fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, body)
  }
}

export const build = async (root, options = {}) => {
  const { pages, files, open } = await make(root, options), out = path.join(path.resolve(root), 'dist')
  // 都算好了才清掉旧的，中途出错时上一次的还在
  fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true })
  if (fs.existsSync(open)) fs.cpSync(open, out, { recursive: true })
  write(out, files)
  return { pages: Object.keys(pages).length, files: files.size }
}
