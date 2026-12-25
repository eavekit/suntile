// 特殊类型的文章：content/pages 里开头写了 type 的。有哪些类型、各有哪些字段写在 data/types.yml，后台照它画编辑页
import path from 'node:path'
import { fieldsOf, fill } from './form.js'

const OWN = ['page', 'panel']
export const special = (site, drafts) => {
  const types = new Map(site.data('types').map(one => {
    if (!/^[a-z][a-z0-9_-]*$/.test(one?.type) || !one.name) throw new Error('data/types.yml：每一种都要写 type 和 name，type 用小写字母')
    return [one.type, fieldsOf(one.fields ?? [], `data/types.yml 的 ${one.type}`, true)]
  }))
  // off 是停用了的单页的地址，指过去的入口跟着收起来
  site.special = {}; site.off = new Set()
  for (const [name, page] of Object.entries(site.single)) {
    if (page.type == null) continue
    const at = `content/pages/${path.basename(page.file)}：`
    if (!types.has(page.type) && !OWN.includes(page.type)) throw new Error(`${at}没有 ${page.type} 这种类型，写在 data/types.yml 里的有 ${[...types.keys()].join('、') || OWN.join('、')}`)
    if (!page.title) throw new Error(`${at}开头要写 title`)
    if (![undefined, null, true, false].includes(page.draft)) throw new Error(`${at}draft 要写 true 或 false`)
    const full = { ...fill(types.get(page.type) ?? [], page, at, site.root), id: name }
    delete site.single[name]
    if (page.draft && !drafts) { if (page.type === 'page') site.off.add(`/${name}/`) } else if (page.type === 'page') site.single[name] = full
    else (site.special[page.type] ??= []).push(full)
  }
  for (const list of Object.values(site.special)) list.sort(byOrder)
}
// 数字小的在前，没写的在最后
const place = one => (Number.isInteger(one.order) ? one.order : Infinity)
export const byOrder = (a, b) => (place(a) === place(b) ? 0 : place(a) - place(b)) || a.id.localeCompare(b.id)
