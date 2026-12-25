// 友链：读 data/links.yml，一家也没有时不生成 /link/
import { html } from '../lib/html.js'

export default {
  name: 'links', title: '友链', protocol: '0.1',
  read(site) {
    site.links = site.data('links')
    if (site.links.length) site.find.push({ t: '友链', k: '', s: '', x: '', u: '/link/' })
  },
  pages: site => (site.links.length ? { '/link/': site.view('links', () => ({
    title: '友链', url: '/link/', description: '朋友们的网站。',
    body: html`<h1>友链</h1><ul>${site.links.map(({ name, url, text }) => html`<li><a href="${url}" target="_blank" rel="noopener">${name}</a> ${text}</li>`)}</ul>`
  })) } : {})
}
