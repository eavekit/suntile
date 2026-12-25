// 项目：读 data/projects.yml。写了 page: true 的有自己的一页 /projects/id/，没写的点开是 repo
import { html } from '../lib/html.js'

export default {
  name: 'projects', title: '项目', protocol: '0.1',
  read(site) {
    const every = site.data('projects').map(p => ({ ...p, full: [p.name, p.latin].filter(Boolean).join(' '), url: p.page ? `/projects/${p.id}/` : p.repo }))
    // 写了 only: 时间线 的，只在时间线上有
    site.projects = every.filter(p => !p.only)
    for (const post of site.posts) post.about = site.projects.find(p => p.id === post.project)
    site.line.push(...every.map(p => ({ date: p.since, kind: '项目', title: `${p.full}：${p.tagline}`, url: p.url, color: [p.day, p.night], flag: p.flag ?? (p.page ? p.name : undefined) })))
    site.find.push(...site.projects.map(p => ({ t: p.full, k: '项目', s: `${p.tagline}。${p.detail}`, x: '', u: p.url, c: p.day, d: p.since, q: p.page ? 1 : 0, first: true })))
  },
  pages: site => Object.fromEntries(site.projects.filter(p => p.page).map(p => [p.url, site.view('project', () => ({
    title: p.full, url: p.url, description: p.tagline,
    body: html`<h1>${p.full}</h1><p>${p.tagline}。${p.detail}</p>${p.repo && html`<p><a href="${p.repo}">${p.repo}</a></p>`}<ul>${site.open.filter(post => post.about === p).map(post => html`<li><a href="${post.url}">${post.title}</a></li>`)}</ul>`
  }), p)]))
}
