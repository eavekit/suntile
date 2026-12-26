// 游戏机：/play/，一个外壳装好几个游戏。游戏在网站的 plugins/arcade/名字.js，没有才用这里 arcade/ 自带的
// 不进站点地图。外壳的脚本总是这里出，主题只画机身
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { html, raw } from '../lib/html.js'

const own = path.join(import.meta.dirname, 'arcade'), shell = path.join(own, 'shell')
const SHELL = '玩一局最高分再来暂停新纪录加载失败，请重试×0123456789AB '
const plain = title => html`<h1>${title}</h1><section><div class="console">
<div class="glass"><canvas width="160" height="144" tabindex="0" role="application" aria-label="游戏屏幕，方向键移动，空格确定，回车开始和暂停，Esc 返回"></canvas></div>
<div class="cross" aria-hidden="true"></div>
<div class="keys"><button type="button" tabindex="-1" data-press="b">B</button><button type="button" tabindex="-1" data-press="a">A</button></div>
<div class="pills"><button type="button" tabindex="-1" data-press="select">返回</button><button type="button" tabindex="-1" data-press="start">开始</button></div>
<output aria-live="polite"></output>
</div></section>`

export default {
  // games 里写了哪些就有哪些，按写的先后排：{ sun: {}, life: { sets: [...] } }
  name: 'arcade', title: '玩一局', protocol: '0.1', options: { url: '/play/', games: { sun: {}, life: {}, roof: {} } },
  async read(site, { url, games }) {
    const list = await Promise.all(Object.entries(games).filter(([, set]) => set !== false).map(async ([name, set]) => {
      const wrong = text => { throw new Error(`小插件 arcade 的游戏 ${name}：${text}`) }
      if (!/^[a-z][a-z0-9-]*$/.test(name)) wrong('名字只能用小写字母、数字和横线')
      const file = [path.join(site.root, 'plugins/arcade', `${name}.js`), path.join(own, `${name}.js`)].find(fs.existsSync)
      if (!file) wrong('没有这个游戏')
      const { default: one } = await import(pathToFileURL(file))
      if (!one?.title || typeof one.start !== 'function') wrong('要写 title 和 start')
      return { name, file, title: one.title, unit: one.unit ?? '', set: set ?? {}, words: one.words ?? '' }
    }))
    if (!list.length) throw new Error('小插件 arcade：games 里至少要有一个游戏')
    // words 是屏幕上会出现的字，主题用裁过的点阵字体时要带上它们
    site.arcade = { url, title: this.title, games: list, words: [...new Set(SHELL + list.map(one => one.title + one.unit + one.words + JSON.stringify(one.set)).join(''))].filter(one => one.trim()).join('') }
    site.hidden.push(url)
  },
  pages: site => ({ [site.arcade.url]: site.view('arcade', () => ({
    title: site.arcade.title, url: site.arcade.url, head: raw('<meta name="robots" content="noindex"><link rel="stylesheet" href="/assets/play.css">'),
    body: html`${plain(site.arcade.title)}<script src="/assets/play.js"></script>`
  }), site.arcade) }),
  files: site => ({
    'assets/play.js': fs.readFileSync(path.join(shell, 'play.js'), 'utf8').replace('__GAMES__', () => JSON.stringify(site.arcade.games.map(one => [one.name, one.title, one.unit, one.set]))),
    ...Object.fromEntries(site.arcade.games.map(one => [`assets/play-${one.name}.js`, fs.readFileSync(one.file)])),
    ...(!site.draws('arcade') && { 'assets/play.css': fs.readFileSync(path.join(shell, 'play.css')) })
  })
}
