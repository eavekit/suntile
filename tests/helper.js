// 每条测试一个临时网站，从示例改出来
import { after } from 'node:test'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const made = []
after(() => made.forEach(dir => fs.rmSync(dir, { recursive: true, force: true })))
export const site = (files = {}) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'suntile-')); made.push(root)
  fs.cpSync(path.join(import.meta.dirname, '../example'), root, { recursive: true })
  for (const [file, text] of Object.entries(files)) { const to = path.join(root, file); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, text) }
  return root
}
export const config = plugins => `url: https://example.com\ntitle: 试试\nplugins: ${JSON.stringify(plugins)}\n`
export const post = (title, more = '', body = '正文。') => `---\ntitle: ${title}\ndate: 2026-01-02\n${more}---\n${body}\n`
export const out = (root, file) => fs.readFileSync(path.join(root, 'dist', file), 'utf8')
export const has = (root, file) => fs.existsSync(path.join(root, 'dist', file))
