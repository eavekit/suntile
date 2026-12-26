// 自带的朴素主题。网站自己有 theme/index.js 时不用它
import fs from 'node:fs'
import path from 'node:path'
import { html, raw } from '../lib/html.js'
import { pathUrl, tagUrl } from '../lib/posts.js'

const NAMES = { about: '关于', message: '留言板', updates: '更新记录' }
const nav = ({ config, single, has, ...site }) => config.menu?.filter(({ url }) => !site.off.has(url)) ?? [{ name: '标签', url: '/tags/' }, ...(has('timeline') ? [{ name: '时间线', url: '/archives/' }] : []), ...(has('awards') ? [{ name: '奖项', url: '/awards/' }] : []), ...(site.links?.length ? [{ name: '友链', url: '/link/' }] : []), ...(site.updates ? [{ name: NAMES.updates, url: site.updates.url }] : []), ...Object.keys(NAMES).filter(name => single[name]).map(name => ({ name: NAMES[name], url: `/${name}/` })), ...(has('search') ? [{ name: '搜索', url: '/search/' }] : []), ...(site.arcade ? [{ name: site.arcade.title, url: site.arcade.url }] : [])]

// 小插件自带的样子也放进这个外壳里
export const layout = ({ title, url, description, body, head }, site) => {
  const { config } = site
  return html`<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title === config.title ? title : `${title} · ${config.title}`}</title>
${description && html`<meta name="description" content="${description}">`}
<link rel="canonical" href="${config.url}${url}">
<meta property="og:title" content="${title}"><meta property="og:site_name" content="${config.title}"><meta property="og:url" content="${config.url}${url}">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="/assets/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/site.css">
${raw('<!--head-->')}${head}
</head>
<body>
<a class="skip" href="#main">跳到正文</a>
<header><a class="brand" href="/">${config.title}</a><nav aria-label="主导航">${nav(site).map(({ name, url: to }) => html`<a href="${to}"${to === url && raw(' aria-current="page"')}>${name}</a>`)}</nav>${site.slot('page.nav', url)}</header>
<main id="main">${body}</main>
${site.slot('page.end', url)}
<footer><p>© ${config.since && `${config.since}–`}${site.today().slice(0, 4)} ${config.title}</p>${config.links?.length > 0 && html`<p>${config.links.map(({ name, url: to }) => html`<a href="${to}">${name}</a> `)}</p>`}${site.slot('page.foot', url)}</footer>
</body>
</html>
`
}

const list = (posts, pinned = []) => html`<ul class="list">${posts.map(p => html`<li><time datetime="${p.date}">${p.date}</time> <a href="${p.url}">${p.title}</a>${pinned.includes(p) && html` <small>置顶</small>`}${p.locked && ' 🔒'}${p.summary && html`<p>${p.summary}</p>`}</li>`)}</ul>`

const row = acts => acts.length > 0 && html`<div class="acts">${acts}</div>`

export const post = (p, site) => layout({
  title: p.title, url: p.url, description: p.summary || p.text.slice(0, 110),
  head: html`${p.locked && raw('<meta name="robots" content="noindex">')}${/class="katex/.test(p.html) && raw('<link rel="stylesheet" href="/assets/katex/katex.min.css">')}`,
  body: html`<article>
<h1>${p.title}</h1>
<p class="when"><time datetime="${p.date}">${p.date}</time>${p.edited && html`，更新于 <time datetime="${p.updated}">${p.updated}</time>`}${p.path.map((name, i) => html` <a href="${pathUrl(p.path, i)}">${name}</a>`)}</p>
${p.toc.length > 2 && html`<details class="toc"><summary>目录</summary><ol>${p.toc.filter(h => h.level < 4).map(h => html`<li class="h${h.level}"><a href="#${h.id}">${h.title}</a></li>`)}</ol></details>`}
<div class="prose">${site.slot('post.start', p)}${raw(p.html)}${p.sealed && html`<form class="lock"><label>密码 <input type="password" autocomplete="off" required></label> <button>解锁</button> <output></output></form><script type="application/json" id="sealed">${raw(JSON.stringify(p.sealed))}</script><script src="/assets/lock.js"></script>`}</div>
${p.tags.length > 0 && html`<p class="tags">${p.tags.map(tag => html`<a href="${tagUrl(tag)}">${tag}</a> `)}</p>`}
${row(site.slot('post.acts', p))}
</article>
${p.related?.length > 0 && html`<h2>相关文章</h2>${list(p.related)}`}
${site.slot('post.end', p)}`
}, site)

const group = (posts, keys) => Map.groupBy(posts.flatMap(p => keys(p).map(key => [key, p])), ([key]) => key)

export const pages = site => {
  const { config, posts, single, pinned } = site
  const tags = [...group(posts, p => [...new Set(p.tags.map(tag => tagUrl(tag)))])].map(([url, items]) => [url, items[0][1].tags.find(tag => tagUrl(tag) === url), items.map(([, p]) => p)]).sort((a, b) => b[2].length - a[2].length)
  const kinds = [...group(posts, p => p.path.map((_, i) => pathUrl(p.path, i)))].map(([url, items]) => [url, items[0][1].path.find((_, i) => pathUrl(items[0][1].path, i) === url), items.map(([, p]) => p)])
  const some = ([url, name, items]) => [url, layout({ title: name, url, description: `${name}，共 ${items.length} 篇。`, body: html`<h1>${name}</h1>${list(items)}` }, site)]
  return {
    '/': layout({ title: config.title, url: '/', description: config.description, body: html`${config.description && html`<p class="lead">${config.description}</p>`}${site.slot('home.start')}${site.projects?.length > 0 && html`<h2>项目</h2><ul>${site.projects.map(p => html`<li><a href="${p.url}">${p.full}</a> ${p.tagline}</li>`)}</ul>`}<h2>文章</h2>${site.slot('list.start')}${list([...pinned, ...posts.filter(p => !pinned.includes(p))], pinned)}${site.slot('home.end')}` }, site),
    ...Object.fromEntries(posts.map(p => [p.url, post(p, site)])),
    '/tags/': layout({ title: '标签', url: '/tags/', body: html`<h1>标签</h1><p class="tags">${tags.map(([url, name, items]) => html`<a href="${url}">${name} <small>${items.length}</small></a> `)}</p>` }, site),
    ...Object.fromEntries(tags.map(some)), ...Object.fromEntries(kinds.map(some)),
    // content/pages 里每个文件一页
    ...Object.fromEntries(Object.entries(single).map(([name, page]) => [`/${name}/`, layout({ title: page.title ?? NAMES[name] ?? name, url: `/${name}/`, description: page.description, body: html`<h1>${page.title ?? NAMES[name] ?? name}</h1><div class="prose">${raw(page.html)}</div>${site.slot(`${name}.end`)}` }, site)])),
    ...(site.has('search') && { '/search/': layout({ title: '搜索', url: '/search/', body: html`<h1>搜索</h1><input type="search" id="find" aria-label="搜索" autofocus><ul class="list" id="hits" aria-live="polite"></ul><script src="/assets/search.js"></script>` }, site) }),
    '/404.html': layout({ title: '404', url: '/404.html', body: html`<h1>404</h1><p>页面不存在。<a href="/">返回首页</a></p>` }, site)
  }
}
export const hidden = ['/search/']

export const assets = () => Object.fromEntries(['site.css', 'icon.svg', 'lock.js', 'search.js'].map(name => [name, fs.readFileSync(path.join(import.meta.dirname, name))]))
