// 时间线：/archives/，文章、项目、比赛按日期排，再加上 data/moments.yml 里的节点。要写在往时间线里加东西的小插件后面
import { html } from '../lib/html.js'

export default {
  name: 'timeline', title: '时间线', protocol: '0.1',
  read(site) { site.line.push(...site.data('moments').map(item => ({ kind: '节点', ...item }))) },
  pages: site => ({ '/archives/': site.view('timeline', () => ({
    title: '时间线', url: '/archives/', description: '按时间排列的文章、项目和竞赛记录。',
    body: html`<h1>时间线</h1>${[...Map.groupBy([...site.line].reverse(), item => String(item.date).slice(0, 4))].map(([year, items]) => html`<section><h2 id="${year}">${year}</h2><ul class="list">${items.map(item => html`<li><time>${String(item.date).slice(5)}</time> <small>${item.kind}</small> ${item.url ? html`<a href="${item.url}">${item.title}</a>` : item.title}</li>`)}</ul></section>`)}`
  })) })
}
