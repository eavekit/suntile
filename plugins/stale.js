// 过时提醒：文章太久没改，开头提一句。久不久在访客打开时才算，不用为它重新生成
import fs from 'node:fs'
import path from 'node:path'
import { html } from '../lib/html.js'

const plain = (p, { days, text }) => html`<p class="note stale" data-updated="${p.updated}" data-days="${days}" hidden>上次更新是 <b></b>前，${text}</p><script src="/assets/stale.js"></script>`

export default {
  // kinds 是只管哪些分类，空着就每篇都管
  name: 'stale', title: '过时提醒', protocol: '0.1', options: { days: 180, kinds: [], text: '内容可能已经变了。' },
  read(site, { days }) { if (!(days > 0)) throw new Error('小插件 stale：days 要写大于 0 的天数') },
  slots: { 'post.start': (site, set, p) => !p.locked && !p.opened && (!set.kinds.length || p.path.some(name => set.kinds.includes(name))) && site.part('stale', () => plain(p, set), p, set) },
  files: site => (site.draws('stale') ? {} : { 'assets/stale.js': fs.readFileSync(path.join(import.meta.dirname, 'plain/stale.js')) })
}
