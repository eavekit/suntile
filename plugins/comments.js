// 评论框：放在文章末尾和留言板。收评论的后端另外装，adapter 是和它说话的脚本
// 用哪个脚本：主题的 scripts/comments-名字.js，没有就用这里 comments/名字.js
import fs from 'node:fs'
import path from 'node:path'
import { html, raw } from '../lib/html.js'

const own = path.join(import.meta.dirname, 'comments')
const plain = (set, url, zone) => html`<section id="comments" data-path="${url}" data-server="${set.server}" data-zone="${zone}" data-adapter="/assets/comments-${set.adapter}.js">
<h2>评论</h2>
<form><textarea name="text" rows="4" maxlength="500" required aria-label="评论内容"></textarea>
<p><input name="nick" placeholder="昵称" autocomplete="nickname" maxlength="24" required aria-label="昵称"> <input name="mail" type="email" placeholder="邮箱" autocomplete="email" required aria-label="邮箱"> <input name="link" type="url" placeholder="网址" autocomplete="url" aria-label="网址"> <button>发送</button></p>
<input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" hidden><output></output></form>
<ol></ol></section><script type="module" src="/assets/comments.js"></script>`
// 审核评论用 Twikoo 自带的管理面板
const review = server => ({ title: '审核评论', url: '/review/', head: raw('<meta name="robots" content="noindex">'), body: html`<h1>审核评论</h1><section id="review"></section><script src="/assets/twikoo.min.js"></script><script>twikoo.init({ el: '#review', envId: ${raw(JSON.stringify(server))}, path: '/review/', lang: 'zh-CN' })</script>` })
const box = (site, set, url) => site.part('comments', () => plain(set, url, site.zone), set, url)

export default {
  name: 'comments', title: '评论', protocol: '0.1', options: { adapter: 'twikoo', server: '' },
  read(site, { adapter, server }) {
    if (!/^[a-z0-9-]+$/.test(adapter)) throw new Error('小插件 comments：adapter 只能用小写字母、数字和横线')
    if (!server && adapter !== 'demo') throw new Error('小插件 comments：要写 server，就是收评论的后端的网址。没有后端就先写 comments: false')
  },
  slots: { 'post.end': (site, set, post) => post.comments && !post.locked && box(site, set, post.url), 'message.end': (site, set) => box(site, set, '/message/') },
  files(site, { adapter, server }) {
    const files = {}, script = `comments-${adapter}.js`, mine = name => fs.existsSync(path.join(site.root, 'theme/scripts', name))
    if (['plain', 'login'].includes(adapter)) throw new Error(`小插件 comments：adapter 不能叫 ${adapter}`)
    if (!mine(script)) {
      const file = path.join(own, `${adapter}.js`)
      if (!fs.existsSync(file)) throw new Error(`小插件 comments：没有 ${adapter} 的脚本，放一份到 theme/scripts/${script}`)
      files[`assets/${script}`] = fs.readFileSync(file)
    }
    // 主题自己画评论框的，脚本也由主题出
    if (!site.draws('comments')) { files['assets/comments.js'] = fs.readFileSync(path.join(own, 'plain.js')); files['assets/comments-login.js'] = fs.readFileSync(path.join(own, 'login.js')) }
    if (adapter !== 'twikoo') return files
    // Twikoo 自带的管理面板在 /review/，网站装了 twikoo 这个包才有
    const pack = path.join(site.root, 'node_modules/twikoo')
    if (!fs.existsSync(pack)) { console.warn('没装 twikoo 这个包，所以没有 /review/ 审核页。要的话 npm install twikoo'); return files }
    files['review/index.html'] = String(site.view('review', () => review(server), server))
    files['assets/twikoo.min.js'] = fs.readFileSync(path.join(pack, 'dist/twikoo.min.js')); files['assets/licenses/twikoo.txt'] = fs.readFileSync(path.join(pack, 'LICENSE'))
    return files
  }
}
