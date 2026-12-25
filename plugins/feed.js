// 订阅：/atom.xml，带最近 20 篇的全文
import { esc, html } from '../lib/html.js'
import { plainly } from '../lib/phrase.js'
import { at as local } from '../lib/time.js'

const full = (site, body) => body.replace(/(href|src)="\/(?!\/)/g, `$1="${site.config.url}/`)

export default {
  name: 'feed', title: '订阅', protocol: '0.1', options: { count: 20 },
  slots: { head: site => html`<link rel="alternate" type="application/atom+xml" href="/atom.xml" title="${site.config.title}">` },
  files(site, { count }) {
    const { url, title } = site.config, name = esc(title), list = site.recent.slice(0, count), at = (date, time = '08:00:00') => local(date, time, site.zone)
    return { 'atom.xml': `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
<title>${name}</title><id>${url}/</id><link href="${url}/"/><link href="${url}/atom.xml" rel="self"/><updated>${at(list.map(p => p.updated).sort().at(-1) ?? '1970-01-01')}</updated><author><name>${name}</name></author><icon>${url}/assets/icon.png</icon>
${list.map(p => `<entry><title>${esc(p.title)}</title><id>${url}${p.url}</id><link href="${url}${p.url}"/><published>${at(p.date, p.time)}</published><updated>${at(p.updated, p.edited ? undefined : p.time)}</updated>${p.tags.map(tag => `<category term="${esc(tag)}"/>`).join('')}<summary>${esc(p.summary)}</summary><content type="html">${esc(full(site, plainly(p.html)))}</content></entry>`).join('\n')}
</feed>
` }
  }
}
