// 过时提醒：文章太久没改，开头提一句。久不久在访客打开时才算，不用为它重新生成
import fs from 'node:fs'
import path from 'node:path'
import { html } from '../lib/html.js'
import { at } from '../lib/time.js'

const plain = (p, { days, text }, zone) => html`<p class="note stale" data-updated="${p.updated}" data-days="${days}" data-zone="${zone}" hidden>本文最后更新于 <b></b>前，${text}</p><script src="/assets/stale.js"></script>`
const minds = (p, kinds) => !kinds.length || p.path.some(name => kinds.includes(name))

export default {
  // kinds 是只管哪些分类，空着就每篇都管
  name: 'stale', title: '过时提醒', protocol: '0.1', options: { days: 180, kinds: [], text: '内容可能已发生变化。' },
  read(site, { days, kinds }) {
    if (!(days > 0)) throw new Error('小插件 stale：days 要写大于 0 的天数')
    // 生成的这一刻，这篇算不算过时，给别的小插件问
    site.stale = (p, now = Date.now()) => minds(p, kinds) && now - Date.parse(at(p.updated, '00:00', site.zone)) > days * 864e5
  },
  slots: { 'post.start': (site, set, p) => !p.locked && !p.opened && minds(p, set.kinds) && site.part('stale', () => plain(p, set, site.zone), p, set) },
  files: site => (site.draws('stale') ? {} : { 'assets/stale.js': fs.readFileSync(path.join(import.meta.dirname, 'plain/stale.js')) })
}
