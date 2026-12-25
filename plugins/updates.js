// 更新记录：读 content/pages/updates.md，一年一个 ##，一天一个 ###（写成 06-18，后面能带版本：06-18 v2.0），下面一条一条列
// 主题拿到的是拆好的 years，每条分好是加了、去了还是改了；没画的主题照原样排，一个字不少
import { html, raw } from '../lib/html.js'
import { plainly } from '../lib/phrase.js'

const bare = text => text.replace(/<[^>]+>/g, '').trim()
// 日子后面的版本要有 v 或者小数点，免得把别的数字认错
const when = head => { const [, day, version] = head.match(/^(.*?)[\s·]+(?:v(?=\d)|(?=\d+\.\d))(\d+(?:\.\d+)*)$/i) ?? [, head]; return { day, ...version && { version } } }
const split = (page, tests) => page.html.split(/(?=<h2)/).filter(part => part.startsWith('<h2')).map(part => {
  const [, head, body] = part.match(/^(<h2[\s\S]*?<\/h2>)([\s\S]*)$/), year = bare(head)
  return {
    year, head, days: [...body.matchAll(/<h3[^>]*>(.*?)<\/h3>\s*<ul>([\s\S]*?)<\/ul>/g)].map(([, title, list]) => [when(plainly(title)), list]).map(([one, list]) => ({
      ...one, date: `${year.match(/\d{4}/)?.[0]}-${one.day}`,
      items: [...list.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(([, text]) => ({ html: text.trim(), kind: tests.find(([test]) => test.test(bare(text)))?.[1] ?? 'fix' }))
    }))
  }
})

export default {
  // add 和 cut 是正则：一条的开头对上了就算加了、去了，都没对上算改了
  name: 'updates', title: '更新记录', protocol: '0.1', options: { url: '/updates/', add: '^(上线|新建|新增|加上|发布|开通)', cut: '^(下线|下架|删除|去掉|关闭)' },
  read(site, { url, add, cut }) {
    const page = site.single.updates
    if (!page) return
    // 这一页归小插件管，主题不用再生成
    delete site.single.updates
    const years = split(page, [[new RegExp(add), 'add'], [new RegExp(cut), 'cut']])
    site.updates = { url, page, years, first: years.flatMap(one => one.days.map(day => day.date)).filter(date => /^\d{4}-\d\d-\d\d$/.test(date)).sort()[0] }
  },
  pages: site => (site.updates ? { [site.updates.url]: site.view('updates', () => ({
    title: site.updates.page.title ?? '更新记录', url: site.updates.url, description: site.updates.page.description,
    body: html`<h1>${site.updates.page.title ?? '更新记录'}</h1><div class="prose">${raw(site.updates.page.html)}</div>`
  }), site.updates) } : {})
}
