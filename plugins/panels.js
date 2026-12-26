// 面板：content/pages 里写了 type: panel 的，自己没有一页，嵌在别的页面里。where 是放在哪，order 小的在前
import { html, raw } from '../lib/html.js'

// 写在 where 里的名字，和主题里的位置
export const PLACES = { 首页: 'home.end', 关于: 'about.end', 文章末尾: 'post.end', 留言板: 'message.end', 侧边栏: 'side.end', 每一页: 'page.end' }
const plain = ({ title, bare, html: body, url, link }) => html`<section class="note panel">${!bare && html`<h2>${title}</h2>`}<div class="prose">${raw(body)}</div>${url && html`<p><a href="${url}">${link || '查看详情'}</a></p>`}</section>`
// 加密文章里外都不放
const put = where => (site, set, p) => {
  const list = p?.locked || p?.opened ? [] : site.panels.filter(one => one.where === where)
  return list.length > 0 && html`${list.map(one => site.part('panel', () => plain(one), one))}`
}

export default {
  name: 'panels', title: '面板', protocol: '0.1',
  read(site) {
    site.panels = site.special.panel ?? []
    for (const { id, where } of site.panels) if (!Object.hasOwn(PLACES, where)) throw new Error(`content/pages/${id}.md：where 只能是${Object.keys(PLACES).join('、')}`)
  },
  slots: Object.fromEntries(Object.entries(PLACES).map(([name, slot]) => [slot, put(name)]))
}
