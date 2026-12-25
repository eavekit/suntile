// 小插件：data/site.yml 的 plugins 里写了哪些就装哪些，按写的先后来。网站自己 plugins/ 里的优先，没有才用自带的
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

export const PROTOCOL = '0.1'
const KNOWN = ['name', 'title', 'protocol', 'options', 'read', 'pages', 'slots', 'files']
const own = path.join(import.meta.dirname, '../plugins')

const load = async (root, name, given) => {
  if (!/^[a-z][a-z0-9-]*$/.test(name)) throw new Error(`小插件的名字 ${name} 只能用小写字母、数字和横线`)
  const file = [path.join(root, 'plugins', `${name}.js`), path.join(own, `${name}.js`)].find(fs.existsSync)
  if (!file) throw new Error(`没有叫 ${name} 的小插件。自带的有：${fs.readdirSync(own).filter(one => one.endsWith('.js')).map(one => one.slice(0, -3)).join('、')}`)
  const { default: one } = await import(pathToFileURL(file)), wrong = text => { throw new Error(`小插件 ${name}：${text}`) }
  if (one?.name !== name) wrong('里面写的 name 和文件名不一样')
  if (one.protocol !== PROTOCOL) wrong(`协议是 ${one.protocol}，这里只认 ${PROTOCOL}`)
  for (const key of Object.keys(one)) if (!KNOWN.includes(key)) wrong(`没有 ${key} 这一项`)
  for (const key of Object.keys(given)) if (!Object.hasOwn(one.options ?? {}, key)) wrong(`没有 ${key} 这个设置`)
  return { ...one, set: { ...one.options, ...given } }
}

// 几份 { 地址: 内容 } 合成一份，同一个地址出现两次就停下
export const merge = parts => {
  const all = {}, from = {}
  for (const [who, part] of parts) for (const [key, body] of Object.entries(part ?? {})) {
    if (Object.hasOwn(all, key)) throw new Error(`${from[key]}和${who}都要生成 ${key}`)
    all[key] = body; from[key] = who
  }
  return all
}

export const plug = async (site, theme) => {
  const list = []
  for (const [name, given] of Object.entries(site.config.plugins ?? {})) {
    if (given === false) continue
    if (given != null && given !== true && (typeof given !== 'object' || Array.isArray(given))) throw new Error(`小插件 ${name} 的设置要写成 { 名字: 值 }，关掉写 false`)
    list.push(await load(site.root, name, given === true ? {} : given ?? {}))
  }
  site.has = name => list.some(one => one.name === name)
  site.slot = (name, ...args) => list.map(one => one.slots?.[name]?.(site, one.set, ...args)).filter(Boolean)
  // 主题的 views 里画了就用主题的，没画用小插件自带的朴素样子。view 是一整页，part 是页面里的一块或一个值
  site.draws = name => Boolean(theme.views?.[name])
  site.part = (name, plain, ...args) => (site.draws(name) ? theme.views[name](site, ...args) : plain())
  site.view = (name, plain, ...args) => site.part(name, () => theme.layout(plain(), site), ...args)
  for (const one of list) await one.read?.(site, one.set)
  site.line.sort((a, b) => String(a.date).localeCompare(String(b.date)))
  const step = (name, ...args) => list.map(one => [`小插件 ${one.name} `, one[name]?.(site, one.set, ...args)])
  return { pages: () => step('pages'), files: pages => step('files', pages) }
}
