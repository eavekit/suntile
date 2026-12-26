// 自己写的两样文字：一条公告，和打开控制台（F12）看到的话，都写在 data/words.yml。全当纯文字
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { html, raw } from '../lib/html.js'
import { HOME } from '../lib/time.js'

const MOST = { notice: 200, notice_link: 12, console: 1000 }, DAY = /^\d{4}-\d\d-\d\d$/
const real = day => DAY.test(day) && new Date(`${day}T00:00Z`).toJSON()?.slice(0, 10) === day
const plain = ({ text, url, name, attrs }) => html`<aside class="note notice" aria-label="公告"${attrs}><p>${text}</p>${url && html`<a href="${url}">${name}</a>`}<button type="button" data-notice-close>关闭</button></aside><script src="/assets/notice.js"></script>`

export default {
  name: 'words', title: '公告和控制台文字', protocol: '0.1',
  read(site) {
    const data = site.data('words', {}) ?? {}, wrong = (key, why) => { throw new Error(`data/words.yml：${key} ${why}`) }
    const of = key => { const value = data[key] ?? ''; if (!['string', 'number'].includes(typeof value)) wrong(key, '要写成文字'); const text = String(value).replace(/^(?:[^\S\n]*\n)+/, '').trimEnd(); if ([...text].length > MOST[key]) wrong(key, `最多 ${MOST[key]} 个字`); return text }
    const [text, url, from, to, link] = ['notice', 'notice_url', 'notice_from', 'notice_to', 'notice_link'].map(key => of(key).trim()), name = link || '查看详情'
    if (![undefined, null, true, false].includes(data.notice_on)) wrong('notice_on', '写 true 或 false')
    if (url && !(/^https?:\/\/[^\s\\]+$/i.test(url) || /^\/(?![/\\])[^\s\\]*$/.test(url))) wrong('notice_url', '只能是 https://、http:// 或 / 开头的地址')
    for (const [key, day] of [['notice_from', from], ['notice_to', to]]) if (day && !real(day)) wrong(key, '写成 2026-01-31 这样')
    if (from && to && from > to) wrong('notice_to', '比 notice_from 还早')
    // 换了内容或链接，编号就变，关掉过的人会再看到一次
    const id = zlib.crc32(JSON.stringify([text, url, name])).toString(16)
    site.words = {
      notice: data.notice_on === true && text ? { text, url, name, attrs: html` data-notice="${id}" data-from="${from}" data-to="${to}"${site.zone !== HOME && html` data-zone="${site.zone}"`} hidden` } : null,
      // 第一行前面的空格留着，拿字符拼的图才不会歪
      console: of('console')
    }
  },
  slots: {
    // 已经在它指的那一页了就不出现
    'page.nav': (site, set, url) => site.words.notice && site.words.notice.url.replace(/[?#].*$/, '') !== url && site.part('notice', () => plain(site.words.notice), site.words.notice, url),
    // 先印在控制台里。%s 让里面的 %c 也只是普通字，< 换掉后不会提前结束脚本
    head: site => site.words.console && raw(`<script>console.log('%s',${JSON.stringify(site.words.console).replace(/[<\u2028\u2029]/g, c => `\\u${c.charCodeAt().toString(16).padStart(4, '0')}`)})</script>`)
  },
  files: site => (site.words.notice ? { 'assets/notice.js': fs.readFileSync(path.join(import.meta.dirname, 'words/notice.js')) } : {})
}
