// 随机文章：新发的、最近改过的多抽到，过时的、很久没动的少抽到。哪篇多重在生成时算好，看过哪些只记在访客自己的浏览器里
import fs from 'node:fs'
import path from 'node:path'
import { html, raw } from '../lib/html.js'
import { at } from '../lib/time.js'

const between = (value, low, high) => typeof value === 'number' && value >= low && value <= high
// 每过 half 天轻一半，最轻也有 least，都在 0 到 1 之间
export const weigh = (site, { half, least, bulk, views }, now = Date.now()) => {
  const fade = day => .5 ** (Math.max(0, now - Date.parse(at(day, '00:00', site.zone))) / 864e5 / half)
  // 同一天改了一大批，多半是搬家或者统一格式，不算真改过
  const batch = Map.groupBy(site.open.filter(p => p.edited), p => p.updated), real = p => p.edited && batch.get(p.updated).length <= Math.max(3, site.open.length * bulk)
  const reads = views ? site.data(views) : {}, most = Math.max(1, ...Object.values(reads))
  return site.open.map(p => {
    const fresh = site.stale?.(p, now) ? 0 : Math.max(fade(p.date), real(p) ? fade(p.updated) : 0)
    // 给了阅读量的话，看的人最多的那篇重一倍
    const liked = 1 + Math.log(1 + (reads[p.url] ?? 0)) / Math.log(1 + most)
    return [p, Number(((least + (1 - least) * fresh) * liked).toFixed(4))]
  })
}

export default {
  // rest 天内看过的不再出现，过了这些天，按 again 打折；views 是 data/ 里阅读量文件的名字，写 { 地址: 次数 }
  name: 'random', title: '随机文章', protocol: '0.1', options: { url: '/random/', title: '随机文章', half: 180, least: .03, bulk: .25, rest: 30, again: .3, views: '' },
  read(site, { url, half, least, bulk, rest, again }) {
    if (!/^\/.+\/$/.test(url)) throw new Error('小插件 random：url 前后都要有 /')
    if (!(half > 0) || !between(least, .0001, 1) || !between(bulk, 0, 1) || !between(again, 0, 1) || !(rest >= 0)) throw new Error('小插件 random：half 要大于 0，least 大于 0，least、bulk、again 不超过 1，rest 不小于 0')
    site.hidden.push(url)
  },
  pages: (site, { url, title, rest, again, ...set }) => {
    // 没开脚本的去时间线，没有时间线就回首页
    const back = site.has('timeline') ? '/archives/' : '/'
    const pool = html`<nav id="random" data-rest="${rest}" data-again="${again}" data-back="${back}" hidden>${weigh(site, set).map(([p, w]) => html`<a href="${p.url}" data-id="${p.id}" data-w="${w}">${p.title}</a>`)}</nav><script src="/assets/random.js"></script>`
    const head = raw(`<noscript><meta http-equiv="refresh" content="0;url=${back}"></noscript>`)
    return { [url]: site.view('random', () => ({ title, url, head, body: html`<h1>${title}</h1><p><a href="${back}">浏览全部文章</a></p>${pool}` }), { url, title, back, head, pool }) }
  },
  slots: {
    'post.acts': (site, { url, title }, p) => !p.locked && !p.opened && site.open.length > 1 && site.part('lucky', () => html`<a class="button" href="${url}">${title}</a>`, { url, title }, p),
    // 记下打开过这一篇
    'post.end': (site, set, p) => !p.locked && !p.opened && html`<script src="/assets/random.js" data-id="${p.id}"></script>`
  },
  files: () => ({ 'assets/random.js': fs.readFileSync(path.join(import.meta.dirname, 'random/pick.js')) })
}
