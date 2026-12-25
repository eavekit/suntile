// 网站的版本，跟着更新记录走：日子后面写了版本（### 12-25 v2.0）就照写的，没写的比前一条加一，最早那条是 1.0。要写在 updates 后面
// 另外生成 version.json，看线上是哪一版：{ version, commit, built }，提交号后面带 + 是还有没提交的改动
import { execFileSync } from 'node:child_process'
import { html } from '../lib/html.js'

const next = version => version.replace(/\d+$/, last => Number(last) + 1)
const later = (a, b) => a.localeCompare(b, 'en', { numeric: true }) > 0
// 不在仓库里生成的就空着
const git = (root, ...args) => { try { return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() } catch { return '' } }

export default {
  name: 'version', title: '网站的版本', protocol: '0.1',
  read(site) {
    if (site.has('updates') && !site.updates && site.single.updates) throw new Error('小插件 version：要写在 updates 后面')
    // 从最早的一条往后数
    for (const one of (site.updates?.years ?? []).flatMap(year => year.days).toReversed()) {
      // 只写了 v3 就是 3.0
      const wrote = one.version && (one.version.includes('.') ? one.version : `${one.version}.0`)
      if (wrote && site.version && !later(wrote, site.version)) throw new Error(`小插件 version：更新记录 ${one.date} 写的是 ${wrote}，要比前一条的 ${site.version} 大`)
      one.version = site.version = wrote ?? (site.version ? next(site.version) : '1.0')
    }
  },
  slots: { 'page.foot': site => site.version && site.part('version', () => html`<p class="version"><a href="${site.updates.url}">v${site.version}</a></p>`, site.version) },
  files(site) {
    // 不在仓库里生成时，提交号写在环境变量 SITE_COMMIT 里
    const given = process.env.SITE_COMMIT ?? '', commit = given || git(site.root, 'rev-parse', 'HEAD'), more = !given && commit && git(site.root, 'status', '--porcelain')
    return { 'version.json': `${JSON.stringify({ version: site.version ?? '', commit: `${commit.slice(0, 7)}${more ? '+' : ''}`, built: `${new Date().toISOString().slice(0, 19)}Z` })}\n` }
  }
}
