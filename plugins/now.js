// 近况：首页上的一句话，自己写。text 空着就不出现
import { html } from '../lib/html.js'

export default {
  name: 'now', title: '近况', protocol: '0.1', options: { text: '', date: '' },
  slots: { 'home.start': (site, set) => set.text && site.part('now', () => html`<p class="note now">${set.text}${set.date && html` <time datetime="${set.date}">${set.date}</time>`}</p>`, set) }
}
