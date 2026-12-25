// 赞助：data/sponsor.yml 里写着怎么赞助、谁赞助过，和请人点 Star 的那句。show 不是 true 就没有这一页，各处的入口也跟着收起来
import fs from 'node:fs'
import path from 'node:path'
import { html } from '../lib/html.js'

// 微信、支付宝自己存下来的收款码是一张长图，主题要跟着留高。后台传上来的都是 png，宽高写在文件开头
const tall = file => { const b = fs.readFileSync(file); return b.length > 24 && b.readUInt32BE(0) === 0x89504e47 ? Math.min(2, Math.max(1, b.readUInt32BE(20) / b.readUInt32BE(16))) : 1 }
// 收款码点了才露出来。src 用单引号，就不会换成 webp：手机上长按存下来的要是原图
const plain = ({ text, ways, people }) => ({
  title: '赞助', url: '/sponsor/', description: text.replaceAll('\n', ''),
  body: html`<h1>赞助</h1>${text.split('\n').filter(Boolean).map(line => html`<p>${line}</p>`)}${ways.map(({ name, image, url, tall }) => html`<details><summary>${name}</summary>${image && html`<img src='${image}' width="240" height="${Math.round(240 * tall)}" alt="${name}收款码" loading="lazy">`}${url && html`<p><a href="${url}">打开${name}</a></p>`}</details>`)}${people.length > 0 && html`<h2>赞助过的人</h2><ul>${people.map(({ name, date }) => html`<li>${name}${date && html` <time datetime="${date}">${date}</time>`}</li>`)}</ul>`}`
})

export default {
  name: 'sponsor', title: '赞助', protocol: '0.1',
  read(site) {
    const { show, text, ways, people, star_show, star } = site.form('sponsor')
    site.sponsor = show ? { text, ways: ways.filter(way => way.show && (way.image || way.url)).map(way => ({ ...way, tall: way.image ? tall(path.join(site.root, 'public', way.image)) : 1 })), people } : null
    site.star = star_show ? star : ''
    if (site.sponsor) site.find.push({ t: '赞助', k: '', s: text.replaceAll('\n', ''), x: '', u: '/sponsor/' }); else site.off.add('/sponsor/')
  },
  pages: site => (site.sponsor ? { '/sponsor/': site.view('sponsor', () => plain(site.sponsor), site.sponsor) } : {}),
  // 写项目的文章，请人给那个项目点 Star。没有公开仓库的不出现
  slots: { 'post.acts': (site, set, p) => site.star && !p.locked && !p.opened && p.about?.repo && site.part('star', () => html`<a href="${p.about.repo}">${site.star}</a>`, p.about) }
}
