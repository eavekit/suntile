// 边改边看：存一下文件，页面自己刷新
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'

const cli = path.join(import.meta.dirname, '../bin/suntile.js')
const TYPE = { html: 'text/html', md: 'text/markdown', txt: 'text/plain', css: 'text/css', js: 'text/javascript', json: 'application/json', xml: 'application/xml', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', ico: 'image/x-icon', woff2: 'font/woff2' }
const LIVE = '<script>new EventSource("/~live").onmessage=()=>location.reload()</script>'

export const dev = (root, port = 4000, host = '127.0.0.1') => {
  const dist = path.join(root, 'dist')
  const open = new Set()

  let busy = false, again = false
  const build = () => {
    if (busy) { again = true; return }
    busy = true
    spawn(process.execPath, [cli, 'build', '--drafts'], { cwd: root, stdio: 'inherit' }).on('close', code => {
      busy = false
      if (again) { again = false; build() } else if (code === 0) for (const page of open) page.write('data: 1\n\n')
    })
  }
  let soon
  fs.watch(root, { recursive: true }, (_, file) => {
    if (!file || /^(dist|preview|node_modules|\.cache|\.git)([\\/]|$)/.test(file)) return
    clearTimeout(soon); soon = setTimeout(build, 120)
  })
  build()

  const send = (res, code, file) => {
    const type = TYPE[path.extname(file).slice(1).toLowerCase()] ?? 'application/octet-stream', body = fs.readFileSync(file)
    res.writeHead(code, { 'Content-Type': /^(text|application\/(json|xml))/.test(type) ? `${type}; charset=utf-8` : type, 'Cache-Control': 'no-store' })
    res.end(type === 'text/html' ? body + LIVE : body)
  }
  http.createServer((req, res) => {
    if (req.url === '/~live') { res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' }); open.add(res); return void req.on('close', () => open.delete(res)) }
    let file
    try { file = path.join(dist, path.posix.normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname))) } catch { return void res.writeHead(400).end() }
    if (file.startsWith(dist) && fs.existsSync(file) && fs.statSync(file).isDirectory()) {
      if (!req.url.split('?')[0].endsWith('/')) return void res.writeHead(302, { Location: `${req.url}/` }).end()
      file = path.join(file, 'index.html')
    }
    const found = file.startsWith(dist) && fs.existsSync(file), page = found ? file : path.join(dist, '404.html')
    if (fs.existsSync(page)) send(res, found ? 200 : 404, page); else res.writeHead(503, { 'Content-Type': 'text/html' }).end(LIVE)
  }).listen(port, host, () => console.log(`http://localhost:${port}`))
}
