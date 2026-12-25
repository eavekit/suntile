// 分享：手机上调出系统的分享，电脑上复制链接
import fs from 'node:fs'
import path from 'node:path'
import { html } from '../lib/html.js'

export default {
  name: 'share', title: '分享', protocol: '0.1',
  slots: { 'post.acts': (site, set, p) => !p.locked && !p.opened && site.part('share', () => html`<button type="button" data-share>复制链接</button><script src="/assets/share.js"></script>`, p) },
  files: site => (site.draws('share') ? {} : { 'assets/share.js': fs.readFileSync(path.join(import.meta.dirname, 'plain/share.js')) })
}
