// 这里写错了：选中一句再点，那句带进评论框。没装评论的不出现
import fs from 'node:fs'
import path from 'node:path'
import { html } from '../lib/html.js'

export default {
  name: 'wrong', title: '这里写错了', protocol: '0.1',
  slots: { 'post.acts': (site, set, p) => site.has('comments') && p.comments && !p.locked && !p.opened && site.part('wrong', () => html`<button type="button" data-wrong>这里写错了</button><script src="/assets/wrong.js"></script>`, p) },
  files: site => (site.draws('wrong') || !site.has('comments') ? {} : { 'assets/wrong.js': fs.readFileSync(path.join(import.meta.dirname, 'plain/wrong.js')) })
}
