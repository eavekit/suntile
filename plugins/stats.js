// 建站多少天、多少篇、多少字。天数在访客打开时再算一遍，网站几天没生成也是对的
import fs from 'node:fs'
import path from 'node:path'
import { html } from '../lib/html.js'

const span = first => Math.floor((Date.now() + 8 * 36e5 - Date.parse(first)) / 864e5) + 1
const long = words => (words < 1e4 ? `${words} 字` : `${(words / 1e4).toFixed(1)} 万字`)
const plain = ({ first, days, count, words }) => html`<p class="stats">建站 <b data-first="${first}">${days}</b> 天 · ${count} 篇 · ${long(words)}</p><script src="/assets/stats.js"></script>`

export default {
  // since 是建站那天，不写就看更新记录最早的一条，再没有就看最早的文章
  name: 'stats', title: '建站天数和总字数', protocol: '0.1', options: { since: '' },
  read(site, { since }) {
    if (since && !/^\d{4}-\d\d-\d\d$/.test(since)) throw new Error('小插件 stats：since 写成 2025-01-31 这样')
    let made
    // 等别的小插件都读完，画到的时候才算
    Object.defineProperty(site, 'stats', { get: () => (made ??= (() => {
      const first = since || site.updates?.first || site.posts.at(-1)?.date || new Date(Date.now() + 8 * 36e5).toISOString().slice(0, 10)
      return { first, days: span(first), count: site.posts.length, words: site.open.reduce((sum, p) => sum + p.text.replace(/\s/g, '').length, 0) }
    })()) })
  },
  slots: { 'page.foot': site => site.part('stats', () => plain(site.stats), site.stats) },
  files: site => (site.draws('stats') ? {} : { 'assets/stats.js': fs.readFileSync(path.join(import.meta.dirname, 'plain/stats.js')) })
}
