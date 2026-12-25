// 搬走的旧地址
import { html, raw } from './html.js'

// 页面里的一段搬走了：还从旧锚点进来的，带到新地方
export const gone = (id, to) => html`<a hidden id="${id}" href="${to}"></a><script>{const a=document.currentScript.previousElementSibling;if(decodeURIComponent(location.hash)==='#'+a.id)location.replace(a.href)}</script>`

// 整页搬走了：一张只管带路的小页
export const hop = (to, { config }) => html`<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<title>${config.title}</title>
<link rel="canonical" href="${config.url}${to.replace(/#.*/, '')}">
<meta http-equiv="refresh" content="0;url=${to}">
<script>location.replace(${raw(JSON.stringify(to))})</script>
<a href="${to}">${to}</a>
</html>
`
