// 编辑：能在后台改的页面上放一个按钮，点了去后台的那一篇，地址的写法和屋檐的写作插件一样
// 写了 cookie 就只有浏览器里有这个记号的人看得到。它只管显不显示，能不能改由后台说了算
import fs from 'node:fs'
import path from 'node:path'
import { html } from '../lib/html.js'

const DATA = { '/awards/': 'awards', '/archives/': 'moments', '/link/': 'links', '/projects/': 'projects', '/sponsor/': 'sponsor' }
const plain = (href, cookie) => html`<p class="edit"><a href="${href}" target="_blank" rel="noopener"${cookie && html` data-owner="${cookie}" hidden`}>编辑</a></p>${cookie && html`<script src="/assets/edit.js"></script>`}`

export default {
  // pages 是主题自己定了地址的页面：{ /updata/: 'edit=page:updates' }，写空的就没有按钮
  name: 'edit', title: '编辑', protocol: '0.1', options: { url: '', cookie: '', pages: {} },
  read(site, { url, pages }) {
    if (!/^https?:\/\//.test(url)) throw new Error('小插件 edit：要写 url，就是后台的网址。没有后台就先写 edit: false')
    const to = page => {
      if (Object.hasOwn(pages, page)) return pages[page]
      const post = site.posts.find(p => p.url === page)
      if (post) return !post.locked && `edit=${encodeURIComponent(post.id)}`
      if (site.updates?.url === page) return 'edit=page:updates'
      // 项目单独写了正文 content/pages/project-id.md 的，去改正文
      const project = site.projects?.find(p => p.page && p.url === page)
      if (project) return Object.hasOwn(site.single, `project-${project.id}`) ? `edit=page:project-${encodeURIComponent(project.id)}` : 'data=projects'
      const name = page.slice(1, -1)
      return Object.hasOwn(site.single, name) ? `edit=page:${encodeURIComponent(name)}` : DATA[page] && `data=${DATA[page]}`
    }
    // 这一页去后台的哪里，去不了是空的
    site.editing = page => { const at = to(page); return at ? `${url.replace(/\/$/, '')}/#${at}` : '' }
  },
  slots: { 'page.end': (site, { cookie }, page) => { const href = site.editing(page); return href && site.part('edit', () => plain(href, cookie), href, cookie) } },
  files: (site, { cookie }) => (site.draws('edit') || !cookie ? {} : { 'assets/edit.js': fs.readFileSync(path.join(import.meta.dirname, 'plain/edit.js')) })
}
