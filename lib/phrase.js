// 标题在哪里换行：到标点为止的一小句，手机上一行放得下就不拆；放不下才在词和词之间拆，单个的字不独自站着
import { esc, raw } from './html.js'

const zh = new Intl.Segmenter('zh', { granularity: 'word' })
const width = text => [...text].reduce((sum, char) => sum + (char > '\u2e7f' ? 1 : .5), 0)
const one = word => /^[\u4e00-\u9fff]$/.test(word)
// 收尾的字，后面可以断；开头的字和词，跟后面的连着；两头都连着
const END = /^[的了吗呢吧着过地们里上下中后前时]$/
const HEAD = /^([第没两这那几每在到从把让用给和与或被以为很太再又先别还就只也都会能要我你他最更及源A-Za-z]|.?[一二两三四五六七八九十几这那每]个?)$/
const BOTH = /^[不得]$/

// 文章的标签、分类和关键词都是现成的词，不拆开
const terms = new Set()
export const learn = list => list.filter(term => /^[\u4e00-\u9fff]{3,8}$/.test(term)).forEach(term => terms.add(term))
const words = clause => {
  const parts = [...zh.segment(clause)].map(part => part.segment), out = []
  for (let i = 0; i < parts.length;) {
    let n = Math.min(8, parts.length - i)
    while (n > 1 && !terms.has(parts.slice(i, i + n).join(''))) n--
    out.push(parts.slice(i, i += n).join(''))
  }
  return out
}

const units = clause => {
  const out = []
  let prev = ''
  for (const word of words(clause)) {
    const last = out.at(-1) ?? ''
    const small = width(last.trim()) < 7, done = END.test(prev) || /[的了]$|\s$/.test(last)
    const glue = /^[\s，。：；！？、）】》”’.,:;!?)\]]/.test(word) || /[（【《“‘([]$/.test(last) || /[!-~]$/.test(last) && /^[!-~]/.test(word)
      || /\d$/.test(last) && /^[年月日代]$/.test(word) || /\d[年月]$/.test(last) && /^\d/.test(word) || /第[一二三四五六七八九十]*$/.test(last) && /^[一二三四五六七八九十]/.test(word)
      || small && (HEAD.test(prev) || BOTH.test(prev) || BOTH.test(word) || END.test(word) || one(last.trim()) || one(word) && !HEAD.test(word) && !done)
    if (last && glue) out[out.length - 1] += word
    else out.push(word)
    if (word.trim()) prev = word
  }
  // 最后剩下的太短，并到前一段去
  if (out.length > 1 && width(out.at(-1).trim()) <= 3 && width(out.at(-2) + out.at(-1)) <= 7) out.push(out.splice(-2).join(''))
  return out
}

// room 是手机上一行放得下几个字
export const split = (text, room = 8.6) => (text.match(/[（【《]?[^，。：；！？（）【】《》]*[，。：；！？）】》”’]*\s*/g) || [text]).filter(Boolean)
  .flatMap(clause => (width(clause.trim()) <= room ? [clause] : units(clause)))

// 一段里有空格也不断开的，用 whole 包起来
export const phrase = (text, room) => raw(split(text, room).map(part => {
  const word = part.trim(), [head, tail] = part.split(word || ' ')
  return /\s/.test(word) ? `${head}<span class="whole">${esc(word)}</span>${tail}` : esc(part)
}).join('<wbr>'))
// 搜索和订阅里用不着这些记号，还原成原来的字
export const plainly = html => html.replace(/<wbr>|<span class="whole">([^<]*)<\/span>/g, '$1')
