// 比两次生成的结果，升级明瓦或拆东西之后看网页变了没有。加密文章每次的密文都不同，在内存里解开再比，只说一样不一样
import fs from 'node:fs'
import path from 'node:path'
import { walk } from './check.js'
import { unseal } from './lock.js'
import { front, idOf, markdowns } from './posts.js'

// 版本那份里的提交号和时间每次都不一样
const edition = text => { try { return JSON.parse(text).version } catch { return text } }
const SEALED = /(<script type="application\/json" id="sealed">)([\s\S]*?)(<\/script>)/

export const compare = async (root, before, after = path.join(root, 'dist')) => {
  const [a, b] = [before, after].map(dir => new Set(walk(dir))), out = { gone: [...a].filter(file => !b.has(file)), added: [...b].filter(file => !a.has(file)), order: [], changed: [], same: 0 }
  const words = new Map(markdowns(path.join(root, 'content/posts')).map(front).filter(post => post.password).map(post => [`posts/${idOf(post)}/index.html`, String(post.password)]))
  for (const file of a) {
    if (!b.has(file)) continue
    const [old, now] = [before, after].map(dir => fs.readFileSync(path.join(dir, file)))
    if (old.equals(now)) { out.same++; continue }
    // 图片地址后面的短码不比，图变了的话那张图自己会列出来
    let texts = [old, now].map(text => (file.endsWith('.html') ? String(text).replace(/\?v=[\da-f]{8}(?=["'])/g, '') : String(text)))
    if (texts[0] === texts[1] && file.endsWith('.html')) { out.same++; continue }
    if (words.has(file) && texts.every(text => SEALED.test(text))) {
      const plain = await Promise.all(texts.map(async text => text.replace(SEALED, '$1$3') + await unseal(JSON.parse(text.match(SEALED)[2]), words.get(file)).catch(() => Math.random())))
      if (plain[0] === plain[1]) { out.same++; continue }
    }
    if (file === 'version.json' && edition(texts[0]) === edition(texts[1])) { out.same++; continue }
    // 站点地图这类一行一个的，只是先后换了
    const [x, y] = texts.map(text => text.split('\n').sort().join('\n'))
    out[/sitemap/.test(file) && x === y ? 'order' : 'changed'].push(file)
  }
  return out
}
