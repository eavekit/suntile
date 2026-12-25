// 奖项：读 data/awards.yml，多一页 /awards/，写到月的也排进时间线
import zlib from 'node:zlib'
import { html } from '../lib/html.js'

export default {
  name: 'awards', title: '奖项', protocol: '0.1',
  read(site) {
    const won = site.data('awards').map(item => ({ ...item, id: `a-${zlib.crc32(`${item.name}${item.prize}`).toString(36)}` })), shown = item => !item.only
    site.awards = won.filter(shown)
    // 同一场比赛的两个奖并成一条
    const dated = Map.groupBy(won.filter(item => String(item.date ?? '').length > 4), item => `${item.date}${item.name}`)
    site.line.push(...[...dated.values()].map(([item, ...more]) => ({ date: item.date, kind: '比赛', title: [item.name, [item, ...more].map(one => one.prize).filter(Boolean).join('、')].filter(Boolean).join(' '), url: shown(item) ? `/awards/#${item.id}` : item.url || '/awards/', flag: item.flag })))
    if (site.awards.length) site.find.push({ t: '奖项', k: '', s: '', x: site.awards.map(item => [item.name, item.prize].filter(Boolean).join(' ')).join('，'), u: '/awards/' })
  },
  pages: site => ({ '/awards/': site.view('awards', () => ({
    title: '奖项', url: '/awards/', description: '参加比赛拿过的奖。',
    body: html`<h1>奖项</h1>${[...Map.groupBy(site.awards, item => item.group)].map(([group, items]) => html`<section><h2>${group}</h2><ul>${items.map(item => html`<li id="${item.id}">${item.name} <b>${item.prize}</b>${item.date && html` <time>${String(item.date).slice(0, 4)}</time>`}</li>`)}</ul></section>`)}`
  })) })
}
