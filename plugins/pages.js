// 自己加的单页：content/pages 里写了 type: page 的，文件名就是地址。主题没专门画的照普通文章那样排
// foot: true 在页脚放一个链接，side 写侧边栏里哪一组的名字，order 小的在前。停用写 draft: true，各处的入口跟着收起来
import { html, raw } from '../lib/html.js'
import { byOrder } from '../lib/special.js'

const plain = links => html`<p>${links.map(({ name, url }) => html`<a href="${url}">${name}</a> `)}</p>`

export default {
  name: 'pages', title: '独立页面', protocol: '0.1',
  read(site) {
    const own = Object.values(site.single).filter(page => page.type === 'page').sort(byOrder)
    site.pages = own.map(page => ({ ...page, name: page.title, url: `/${page.id}/` }))
    site.find.push(...site.pages.map(page => ({ t: page.title, k: '', s: page.description ?? '', x: '', u: page.url })))
  },
  pages: site => Object.fromEntries(site.pages.filter(page => !site.drawn.has(page.url)).map(page => [page.url, site.view('page', () => ({
    title: page.title, url: page.url, description: page.description,
    body: html`<h1>${page.title}</h1><div class="prose">${raw(page.html)}</div>`
  }), page)])),
  slots: { 'page.foot': site => { const links = site.pages.filter(page => page.foot === true); return links.length > 0 && site.part('foot', () => plain(links), links) } }
}
