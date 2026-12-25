// 侧边栏：顶上放不下的入口，一组一组列。自带的样子是一个能展开的“更多”
import { html, raw } from '../lib/html.js'
import { byOrder } from '../lib/special.js'

const plain = (groups, url, panels) => html`<details class="side"><summary>更多</summary>${groups.map(({ name, links }) => html`<nav aria-label="${name}"><b>${name}</b><ul>${links.map(it => html`<li><a href="${it.url}"${it.url === url && raw(' aria-current="page"')}>${it.name}</a></li>`)}</ul></nav>`)}${panels}</details>`

// 停用了的页面，指过去的入口跟着收起来
const open = (site, url) => !site.off.has(url.replace(/[?#].*$/, ''))
// data/side.yml 里一条一个入口，写着在哪一组；组的先后照第一次出现的
const grouped = links => [...Map.groupBy(links, link => link.group)].map(([name, links]) => ({ name, links }))

export default {
  // groups 不写就读 data/side.yml。projects 是哪一组前面先列项目，怎么列由主题定
  name: 'side', title: '侧边栏', protocol: '0.1', options: { groups: null, projects: '' },
  read(site, { groups, projects }) {
    const all = (groups ?? grouped(site.form('side').links)).map(one => ({ ...one, ...(projects && one.name === projects && { projects: true }) }))
    for (const one of all) if (!one?.name || !one.links?.every(it => it.name && it.url)) throw new Error('小插件 side：groups 里每一组写成 { name, links: [{ name, url }] }')
    // 单页自己写了 side 的，排在那一组后面
    for (const page of Object.values(site.single).filter(page => page.type === 'page' && page.side).sort(byOrder)) {
      let group = all.find(one => one.name === page.side)
      if (!group) all.push(group = { name: page.side, links: [] })
      group.links = [...group.links, { name: page.title, url: `/${page.id}/`, icon: page.icon }]
    }
    site.side = all
  },
  slots: {
    'page.nav': (site, set, url) => {
      const groups = site.side.map(one => ({ ...one, links: one.links.filter(it => open(site, it.url)) })).filter(one => one.links.length || one.projects)
      const panels = site.slot('side.end', url)
      return (groups.length > 0 || panels.length > 0) && site.part('side', () => plain(groups, url, panels), groups, url, panels)
    }
  }
}
