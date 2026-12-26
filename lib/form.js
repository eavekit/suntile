// 表单：data/名字.form.yml 说 data/名字.yml 里有哪些字段，后台照它画编辑页，生成时照它再查一遍，写错了说清是哪一条
import fs from 'node:fs'
import path from 'node:path'
import { load } from './posts.js'

const LINK = /^(?:https?:\/\/[^\s\\]+|\/(?![/\\])[^\s\\]*)$/i, IMAGE = /^\/(?!.*\.\.)[^\s\\?#'"<>]+\.(?:png|webp|jpe?g)$/i, COLOR = /^#[\da-f]{6}$/i
const real = day => /^\d{4}-\d\d-\d\d$/.test(day) && new Date(`${day}T00:00Z`).toJSON()?.slice(0, 10) === day
const when = text => /^\d{4}(-\d\d){0,2}$/.test(text) && real(`${text}-01-01`.slice(0, 10))
const KINDS = ['line', 'long', 'lines', 'switch', 'url', 'color', 'date', 'when', 'number', 'pick', 'image', 'pixels', 'list']
// 像素图：# 实心，+ 半透明，o 会动，. 空着，每行一样长
const pixels = text => { const lines = text.split('\n').map(line => line.trim()); return lines.length <= 32 && lines.every(line => /^[.#+o]{1,32}$/.test(line) && line.length === lines[0].length) }
// 每种要写成什么样，不对时接在字段名后面说
const RULES = {
  url: [text => LINK.test(text), '只能是 https://、http:// 或 / 开头的地址'],
  color: [text => COLOR.test(text), '要写成 #6f86ea 这样，两边加引号'],
  date: [real, '要写成 2026-01-31 这样，而且真有这一天'],
  pixels: [pixels, '是一张像素图，只能用 # + o .，每行一样长，最多 32 格见方'],
  when: [when, '要写成 2026、2026-01 或 2026-01-31']
}

// 照 fields 查一份内容，空着的填上默认值，说明里没有的原样留着。at 是说给人听的位置
export const fill = (fields, given, at, root) => {
  if (typeof (given ??= {}) !== 'object' || Array.isArray(given)) throw new Error(`${at.replace(/的$/, '')}要写成 名字: 内容`)
  const all = { ...given }
  for (const { key, name, kind, most = Infinity, must, default: none, choices, fields: inner } of fields) {
    const value = given[key] ?? '', stop = why => { throw new Error(`${at}${name}${why}`) }
    const text = (one, long) => {
      if (!['string', 'number'].includes(typeof one)) stop('要写成文字')
      const clean = long ? String(one).trimEnd() : String(one).trim()
      if ([...clean].length > most) stop(`最多 ${most} 个字`)
      if (!long && clean.includes('\n')) stop('只能写一行')
      return clean
    }
    if (kind === 'switch') { if (!['', true, false].includes(value)) stop('要写 true 或 false'); all[key] = value === '' ? none === true : value; continue }
    if (kind === 'list') { all[key] = rows({ most, fields: inner }, value || [], `${at}${name}`, root); if (must && !all[key].length) stop('不能为空'); continue }
    if (kind === 'lines') { if (value && !Array.isArray(value)) stop('要一句一行，每句前面加 -'); all[key] = value.length ? value.map(one => text(one)) : none ?? []; if (must && !all[key].length) stop('不能为空'); continue }
    if (kind === 'number') { if (value !== '' && !Number.isInteger(value)) stop('要写成整数'); if (must && value === '') stop('不能为空'); all[key] = value === '' ? none ?? '' : value; continue }
    const now = text(value, kind === 'long' || kind === 'pixels')
    if (!now) { if (must) stop('不能为空'); all[key] = String(none ?? ''); continue }
    if (RULES[kind] && !RULES[kind][0](now)) stop(RULES[kind][1])
    if (kind === 'pick' && !choices.includes(now)) stop(`只能是${choices.join('、')}`)
    if (kind === 'image' && !(IMAGE.test(now) && fs.existsSync(path.join(root, 'public', now)))) stop(`指到的 ${now} 不存在`)
    all[key] = now
  }
  for (const { key, name, after } of fields) if (after && all[key] && all[after] && all[key] < all[after]) throw new Error(`${at}${name}不能早于${fields.find(one => one.key === after)?.name}`)
  return all
}
const rows = ({ most = Infinity, fields }, given, at, root) => {
  if (!Array.isArray(given)) throw new Error(`${at}要一条一条地写，每条前面加 -`)
  if (given.length > most) throw new Error(`${at}最多 ${most} 条`)
  return given.map((row, i) => fill(fields, row, `${at}第 ${i + 1} 条的`, root))
}

// 说明本身写得对不对，后台那边也照这几条
export const fieldsOf = (fields, at, deep = false) => {
  if (!Array.isArray(fields)) throw new Error(`${at}：fields 要一条一条地写`)
  for (const one of fields) {
    if (!one?.key || !one.name || !KINDS.includes(one.kind)) throw new Error(`${at}：${one?.key ?? '有一项'} 要写 key、name 和 kind，kind 只能是 ${KINDS.join('、')}`)
    if ((one.kind === 'pick') !== Array.isArray(one.choices)) throw new Error(`${at}：${one.key} 只有 pick 要写 choices，也必须写`)
    if (one.kind !== 'list') continue
    if (deep) throw new Error(`${at}：${one.key} list 里面不能再套 list`)
    fieldsOf(one.fields, at, true)
  }
  return fields
}

// site.form(名字)：查过、填好默认值的一份。网站没写说明的，用示例网站里那份
export const forms = site => {
  const folder = path.join(site.root, 'data'), own = path.join(import.meta.dirname, '../example/data'), done = new Map()
  site.form = name => {
    if (!done.has(name)) {
      const file = [folder, own].map(dir => path.join(dir, `${name}.form.yml`)).find(fs.existsSync)
      if (!file) throw new Error(`没有 data/${name}.form.yml`)
      const form = load(file), { rows: list, groups } = Array.isArray(form) ? { groups: form } : form ?? {}, at = `data/${name}.yml：`, told = `data/${name}.form.yml`
      if (!list === !groups) throw new Error(`${told} 要写 groups，整个文件是一个列表的写 rows`)
      if (list) fieldsOf(list.fields, told, true)
      else if (!Array.isArray(groups)) throw new Error(`${told}：groups 要一组一组地写`)
      done.set(name, list ? rows(list, site.data(name), at, site.root) : fill(fieldsOf(groups.flatMap(group => group?.fields), told), site.data(name, {}), at, site.root))
    }
    return done.get(name)
  }
  // 有说明的都查一遍，没有小插件用到的也查
  if (fs.existsSync(folder)) for (const file of fs.readdirSync(folder).sort()) if (file.endsWith('.form.yml')) site.form(file.slice(0, -9))
}
