// 发布日历：一年一张，一列一周，一格一天，发了文章的那天有颜色。哪天在第几列第几行在这里算好，主题只管画
import { html } from '../lib/html.js'

const DAY = 864e5, SIZE = 16, BOX = 13, TOP = 20
const chart = (year, posts) => {
  const first = Date.UTC(year, 0, 1), count = (Date.UTC(year + 1, 0, 1) - first) / DAY, lead = (new Date(first).getUTCDay() + 6) % 7
  // 一年里的第 n 天，从 0 数，周一在最上面
  const seat = n => [Math.floor((n + lead) / 7), (n + lead) % 7]
  return {
    year, count, lead, seat, posts, weeks: Math.ceil((lead + count) / 7),
    // 月份写在它第一个整周的上面
    months: Array.from({ length: 12 }, (_, m) => seat((Date.UTC(year, m, 1) - first) / DAY + 6)[0]),
    days: [...Map.groupBy(posts, p => p.date)].map(([date, list]) => ({ date, posts: list, seat: seat((Date.parse(date) - first) / DAY) }))
  }
}

const draw = ({ count, weeks, months, days, seat }, site) => {
  const cell = ([x, y], cls) => html`<rect class="${cls}" x="${x * SIZE}" y="${y * SIZE + TOP}" width="${BOX}" height="${BOX}" rx="2"/>`, busy = new Set(days.map(day => String(day.seat)))
  return html`<svg viewBox="0 0 ${weeks * SIZE} ${TOP + 7 * SIZE}">${months.map((x, m) => html`<text x="${x * SIZE}" y="12">${m + 1} 月</text>`)}${Array.from({ length: count }, (_, n) => seat(n)).filter(at => !busy.has(String(at))).map(at => cell(at, 'blank'))}${days.map(({ date, posts, seat: at }) => {
    const name = `${date} ${posts.map(p => p.title).join('、')}`
    return html`<a href="${posts.length > 1 && site.has('timeline') ? `/archives/#${date.slice(0, 4)}` : posts[0].url}" aria-label="${name}"><title>${name}</title>${cell(at, 'busy')}</a>`
  })}</svg>`
}
const plain = (years, site) => html`<section class="calendar" aria-label="发布日历">${years.map((one, i) => html`<details${i === 0 && html` open`}><summary>${one.year} <small>${one.posts.length} 篇</small></summary><div class="scroll">${draw(one, site)}</div></details>`)}</section>`

export default {
  name: 'calendar', title: '发布日历', protocol: '0.1',
  read(site) { site.calendar = [...Map.groupBy(site.posts.filter(p => !p.sticky), p => p.date.slice(0, 4))].map(([year, posts]) => chart(Number(year), posts)) },
  slots: { 'list.start': site => site.calendar.length > 0 && site.part('calendar', () => plain(site.calendar, site), site.calendar) }
}
