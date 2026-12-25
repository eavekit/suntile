// 新建文章。写完把 draft 那行删掉才会出现在网站上
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import yaml from 'js-yaml'
import { load } from './posts.js'
import { clock, zoneOf } from './time.js'

export const create = (root, title) => {
  const site = path.join(root, 'data/site.yml'), date = clock(zoneOf(fs.existsSync(site) ? load(site) : {})), id = zlib.crc32(title).toString(16)
  const name = `${title.replace(/[\\/:*?"<>|]/g, ' ').trim()}.md`, folder = path.join(root, 'content/posts')
  fs.mkdirSync(folder, { recursive: true })
  fs.writeFileSync(path.join(folder, name), `---
${yaml.dump({ title }).trim()}
date: ${date}
tags: []
categories: []
abbrlink: ${yaml.dump(id).trim()}
draft: true
---

`, { flag: 'wx' })
  return { file: `content/posts/${name}`, url: `/posts/${id}/` }
}

// 拿示例网站开一个新站，只往空文件夹里放
export const init = to => {
  if (fs.existsSync(to) && fs.readdirSync(to).some(name => name !== '.git')) throw new Error(`${to} 不是空的`)
  fs.cpSync(path.join(import.meta.dirname, '../example'), to, { recursive: true })
  // 安装包里带不了叫 .gitignore 的文件
  fs.renameSync(path.join(to, 'gitignore'), path.join(to, '.gitignore'))
}
