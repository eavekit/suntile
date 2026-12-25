// 把文章转成 HTML：Markdown、公式、代码高亮，并兼容原来 Butterfly 主题的标签
import fs from 'node:fs'
import path from 'node:path'
import MarkdownIt from 'markdown-it'
import katex from 'katex'
import hljs from 'highlight.js/lib/core'
import cpp from 'highlight.js/lib/languages/cpp'
import bash from 'highlight.js/lib/languages/bash'
import dos from 'highlight.js/lib/languages/dos'
import powershell from 'highlight.js/lib/languages/powershell'
import javascript from 'highlight.js/lib/languages/javascript'
import python from 'highlight.js/lib/languages/python'
import json from 'highlight.js/lib/languages/json'
import yaml from 'highlight.js/lib/languages/yaml'
import { esc } from './html.js'
import { imageSize } from './image.js'
import { phrase } from './phrase.js'

Object.entries({ cpp, bash, dos, powershell, javascript, python, json, yaml }).forEach(([name, lang]) => hljs.registerLanguage(name, lang))
const LANG = { 'c++': ['cpp', 'C++'], cpp: ['cpp', 'C++'], c: ['cpp', 'C'], bash: ['bash', 'Bash'], cmd: ['dos', 'Cmd'], bat: ['dos', 'Bat'], powershell: ['powershell', 'PowerShell'], txt: [null, ''] }

// 与 Hexo 相同的地址规则，旧的标题锚点和标签地址才不会变
export const slug = text => text.replace(/[\u0000-\u001f]/g, '').replace(/[\s~`!@#$%^&*()\-_+=[\]{}|\;:"'<>,.?/]+/g, '-').replace(/^-+|-+$/g, '')

const math = (tex, displayMode) => katex.renderToString(tex.trim(), { displayMode, throwOnError: false, strict: false })

const mathRule = md => {
  md.inline.ruler.after('escape', 'math', (state, silent) => {
    const hit = state.src.slice(state.pos).match(/^\$\$([^$]+)\$\$|^\$((?:\\.|[^$\\\n])+)\$(?!\d)/)
    const tex = hit?.[1] ?? hit?.[2]
    if (!tex || (/^\s|\s$/.test(tex) && /[一-鿿]/.test(tex))) return false
    if (!silent) state.push('math', '', 0).content = math(tex, hit[1] != null)
    state.pos += hit[0].length
    return true
  })
  md.block.ruler.after('blockquote', 'math', (state, start, end, silent) => {
    const line = n => state.src.slice(state.bMarks[n] + state.tShift[n], state.eMarks[n]).trim()
    if (!line(start).startsWith('$$')) return false
    let stop = start, text = line(start).slice(2)
    while (!text.endsWith('$$')) { if (++stop >= end) return false; text += '\n' + line(stop) }
    if (silent) return true
    state.push('math', '', 0).content = math(text.slice(0, -2), true)
    state.line = stop + 1
    return true
  }, { alt: ['paragraph', 'reference', 'blockquote', 'list'] })
  md.renderer.rules.math = (tokens, i) => tokens[i].content
}

// 高亮结果按行切开，跨行的标记在行尾关上、下一行重新打开
const lines = code => {
  let open = []
  return code.split('\n').map(line => {
    const head = open.join('')
    for (const tag of line.match(/<span[^>]*>|<\/span>/g) || []) tag === '</span>' ? open.pop() : open.push(tag)
    return `<span class="ln">${head}${line}${'</span>'.repeat(open.length)}</span>`
  }).join('\n')
}

const md = new MarkdownIt({ html: true, linkify: true, breaks: true, typographer: true, quotes: '“”‘’' }).use(mathRule)

md.renderer.rules.fence = (tokens, i, options, env) => {
  const name = tokens[i].info.trim().toLowerCase(), [lang, label] = LANG[name] || [null, '']
  const code = tokens[i].content.replace(/\t/g, '    ').replace(/\n+$/, '')
  const body = lines(lang ? hljs.highlight(code, { language: lang }).value : esc(code))
  // 第一行太长，右上角的语言名会盖住它：手机上放不下就只在宽屏显示，宽屏也放不下就不显示
  const first = [...code.split('\n', 1)[0]].reduce((sum, char) => sum + (char > '\u2e80' ? 2 : 1), 0) * 8.4 + label.length * 6
  const block = `<div class="code${first > 590 ? ' long full' : first > 238 ? ' long' : ''}"${label ? ` data-lang="${label}"` : ''}><pre><code>${body}</code></pre></div>`
  return env.fold ? `<details class="fold"><summary>代码</summary>${block}</details>` : block
}

// 缩进出来的代码块和围栏写的一样显示
md.renderer.rules.code_block = md.renderer.rules.fence
md.renderer.rules.image = (tokens, i, options, env) => {
  const src = tokens[i].attrGet('src'), alt = tokens[i].content
  if (!src) return ''
  const size = src.startsWith('/') && imageSize(path.join(env.root, decodeURIComponent(src)))
  // 说明只是个文件名时不显示
  const note = alt && !/\.(png|jpe?g|gif|webp)$/i.test(alt)
  return `<figure><img src="${env.image?.(src) ?? src}" alt="${esc(alt)}"${size ? ` width="${size[0]}" height="${size[1]}"` : ''} loading="lazy">${note ? `<figcaption>${esc(alt)}</figcaption>` : ''}</figure>`
}
// 行内的代码：带连字符的词整个留在一行，不断成 -- 和 force；表格里太长的词只在斜杠、冒号这类符号后面换行，不从中间断开
md.core.ruler.push('cell', state => {
  let cell = false
  for (const token of state.tokens) {
    if (/^table_(open|close)$/.test(token.type)) cell = token.type === 'table_open'
    if (cell) token.children?.forEach(child => { child.meta = { cell } })
  }
})
md.renderer.rules.code_inline = (tokens, i) => {
  const { content, meta } = tokens[i], safe = md.utils.escapeHtml
  return `<code>${content.split(/(\s+)/).map(word => (word.includes('-') && word.length < 22 ? `<span class="whole">${safe(word)}</span>`
    : meta?.cell && word.length > 12 ? word.split(/(?<=[/:;,=.?&_-])(?=\w)/).map(safe).join('<wbr>') : safe(word))).join('')}</code>`
}
// 标题里的字标出可以换行的地方
md.renderer.rules.text = (tokens, i) => (tokens[i].meta?.room ? phrase(tokens[i].content, tokens[i].meta.room).text : md.utils.escapeHtml(tokens[i].content))
md.renderer.rules.table_open = () => '<div class="scroll"><table>'
md.renderer.rules.table_close = () => '</table></div>'
// env.site 是自己网站的地址，去别处的链接开新标签页
const host = url => URL.canParse(url) && new URL(url).hostname.replace(/^www\./, '')
md.renderer.rules.link_open = (tokens, i, options, env, self) => {
  const href = tokens[i].attrGet('href')
  if (/^https?:/.test(href) && host(href) !== host(env.site)) { tokens[i].attrSet('target', '_blank'); tokens[i].attrSet('rel', 'noopener') }
  return self.renderToken(tokens, i, options)
}

const block = html => `\n\n${html}\n\n`
const unquote = text => text.trim().replace(/^(['"])(.*)\1$/, '$2')
const WARN = ['warning', 'danger', 'red']
const convert = text => text
  // 列表符号后面多打了几个空格的中文，不当成代码
  .replace(/^(\s*[-*+]) {5,}(?=[\u4e00-\u9fff])/gm, '$1 ')
  .replace(/\{%\s*note\s*(.*?)\s*%\}([\s\S]*?)\{%\s*endnote\s*%\}/g, (_, args, body) => block(`<div class="note${WARN.includes(args.split(/\s+/)[0]) ? ' warn' : ''}">`) + body + block('</div>'))
  .replace(/\{%\s*timeline\s*(.*?)\s*%\}([\s\S]*?)\{%\s*endtimeline\s*%\}/g, (_, title, body) =>
    block(`<div class="line">${title ? `<p class="line-title">${title}</p>` : ''}`) + body
      .replace(/<!--\s*timeline\s+(.*?)\s*-->/g, (_, head) => block(`<div class="dot"><p class="dot-title">${head}</p>`))
      .replace(/<!--\s*endtimeline\s*-->/g, block('</div>')) + block('</div>'))
  .replace(/\{%\s*tabs.*?%\}([\s\S]*?)\{%\s*endtabs\s*%\}/g, (_, body) => body
    .replace(/<!--\s*tab\s+(.*?)\s*-->/g, (_, head) => block(`<details class="log"><summary>${head.split('@')[0]}</summary>`))
    .replace(/<!--\s*endtab\s*-->/g, block('</details>')))
  .replace(/\{%\s*mmedia\s+"bilibili"(.*?)%\}/g, (_, args) => {
    const get = key => args.match(new RegExp(`"${key}:(.*?)"`))?.[1]
    const bv = get('bvid'), page = get('page') || 1
    return block(`<a class="video" href="https://www.bilibili.com/video/${bv}/?p=${page}" data-src="https://player.bilibili.com/player.html?bvid=${bv}&amp;page=${page}&amp;autoplay=1" target="_blank" rel="noopener">在 B 站看 P${page}</a>`)
  })
  .replace(/\{%\s*btn\s+(.*?)\s*%\}/g, (_, args) => { const [url, label] = args.split(','); return `<a class="button" href="${unquote(url)}">${label.trim()}</a>` })
  .replace(/\{%\s*label\s+(.*?)\s*%\}/g, (_, args) => `<span class="tagline">${unquote(args.replace(/\s+(default|blue|pink|red|purple|orange|green)$/, ''))}</span>`)

export const render = (source, env) => {
  // 代码块里的内容不参与标签转换
  const keep = []
  const text = convert(source.replace(/\r\n/g, '\n').split(/(^[ \t]*```[\s\S]*?^[ \t]*```[ \t]*$)/m)
    .map((part, i) => (i % 2 ? `\u0001${keep.push(part) - 1}\u0001` : part)).join('')).replace(/\u0001(\d+)\u0001/g, (_, i) => keep[i])
  const tokens = md.parse(text, env), toc = [], used = {}
  tokens.forEach((token, i) => {
    if (token.type !== 'heading_open') return
    const title = tokens[i + 1].children.filter(t => t.type === 'text' || t.type === 'code_inline').map(t => t.content).join('').trim()
    const base = slug(title), id = used[base] ? `${base}-${used[base] + 1}` : base
    used[base] = (used[base] || 0) + 1
    token.attrSet('id', id)
    toc.push({ id, title, level: Number(token.tag[1]) })
    // 二级标题的字大，手机上一行只有八九个
    tokens[i + 1].children.forEach(child => { child.meta = { room: token.tag > 'h2' ? 14 : 8.6 } })
  })
  // figure 不能放在 p 里：从图片处把段落分开，图片独占一段时外面的 p 就没有了
  const html = md.renderer.render(tokens, md.options, env).replace(/<p>((?:(?!<\/p>)[\s\S])*?<figure>[\s\S]*?)<\/p>/g, (_, inside) => inside.split(/(<figure>[\s\S]*?<\/figure>)/)
    .map((part, i) => { const text = part.replace(/^(\s|<br>)+|(\s|<br>)+$/g, ''); return i % 2 || !text ? text : `<p>${text}</p>` }).filter(Boolean).join('\n')).replace(/<p>\s*<\/p>\n?/g, '')
  return { html, toc }
}
