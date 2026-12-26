// 正在做：data/doing.yml 里还没做完的东西，自带主题放在首页。show 不是 true 就都不出现
import { html } from '../lib/html.js'

const COLOR = /^(#[\da-f]{6})?$/i
const plain = items => html`<section><h2>进行中的项目</h2><ul>${items.map(({ name, text, step, url }) => html`<li>${url ? html`<a href="${url}">${name}</a>` : html`<b>${name}</b>`} ${text}${step && html` <small>${step}</small>`}</li>`)}</ul></section>`

export default {
  name: 'doing', title: '进行中的项目', protocol: '0.1',
  read(site) {
    const { show, items } = site.form('doing')
    for (const { name, day = '', night = '' } of items) if (!COLOR.test(day) || !COLOR.test(night)) throw new Error(`data/doing.yml：${name}的 day 和 night 要写成 '#5b74f0' 这样`)
    site.doing = show ? items.filter(item => item.show) : []
  },
  slots: { 'home.end': site => site.doing.length > 0 && site.part('doing', () => plain(site.doing), site.doing) }
}
