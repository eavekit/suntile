// 项目：读 data/projects.yml。写了 page: true 的有自己的一页 /projects/id/，没写的点开是 repo，都没有就去 /projects/ 里它那一条。id 和 name 以外的都可以不写
import { html } from '../lib/html.js'

const say = p => [p.tagline, p.detail].filter(Boolean).join('。')

export default {
  name: 'projects', title: '项目', protocol: '0.1',
  read(site) {
    const every = site.data('projects').map(p => ({ ...p, full: [p.name, p.latin].filter(Boolean).join(' '), url: p.page ? `/projects/${p.id}/` : p.repo || (p.only ? '/projects/' : `/projects/#${p.id}`), say: say(p) }))
    // 写了 only: 时间线 的，只在时间线上有
    site.projects = every.filter(p => !p.only)
    for (const post of site.posts) if (post.project) post.about = site.projects.find(p => p.id === post.project)
    site.line.push(...every.filter(p => p.since).map(p => ({ date: p.since, kind: '项目', title: [p.full, p.tagline].filter(Boolean).join('：'), url: p.url, color: [p.day, p.night], flag: p.flag ?? (p.page ? p.name : undefined) })))
    site.find.push(...site.projects.map(p => ({ t: p.full, k: '项目', s: p.say, x: '', u: p.url, c: p.day, d: p.since, q: p.page ? 1 : 0, first: true })))
  },
  pages: site => ({
    // 主题自己画了 /projects/ 的用它的
    ...!site.drawn.has('/projects/') && { '/projects/': site.view('projects', () => ({
      title: '项目', url: '/projects/', description: '全部项目的介绍。',
      body: html`<h1>项目</h1><ul>${site.projects.map(p => html`<li id="${p.id}">${p.page || p.repo ? html`<a href="${p.url}">${p.full}</a>` : p.full} ${p.say}</li>`)}</ul>`
    })) },
    ...Object.fromEntries(site.projects.filter(p => p.page).map(p => [p.url, site.view('project', () => ({
      title: p.full, url: p.url, description: p.tagline,
      body: html`<h1>${p.full}</h1><p>${p.say}</p>${p.repo && html`<p><a href="${p.repo}">${p.repo}</a></p>`}<ul>${site.open.filter(post => post.about === p).map(post => html`<li><a href="${post.url}">${post.title}</a></li>`)}</ul>`
    }), p)]))
  })
}
