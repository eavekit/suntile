// 侧边栏：顶上放不下的入口，一组一组列。自带的样子是一个能展开的“更多”
import { html, raw } from '../lib/html.js'

const plain = (groups, url) => html`<details class="side"><summary>更多</summary>${groups.map(({ name, links }) => html`<nav aria-label="${name}"><b>${name}</b><ul>${links.map(it => html`<li><a href="${it.url}"${it.url === url && raw(' aria-current="page"')}>${it.name}</a></li>`)}</ul></nav>`)}</details>`

export default {
  name: 'side', title: '侧边栏', protocol: '0.1', options: { groups: [] },
  read(site, { groups }) {
    for (const one of groups) if (!one?.name || !one.links?.every(it => it.name && it.url)) throw new Error('小插件 side：groups 里每一组写成 { name, links: [{ name, url }] }')
  },
  slots: { 'page.nav': (site, { groups }, url) => groups.length > 0 && site.part('side', () => plain(groups, url), groups, url) }
}
