# 怎么写主题

网站里有 `theme/index.js` 就用它，没有就用[自带的](../theme/index.js)，照着它改最快。

| 导出 | 必须 | 是什么 |
| --- | --- | --- |
| `pages(site)` | 是 | `{ 地址: 网页 }`，首页、文章、分类、标签、`/404.html` |
| `post(p, site)` | 是 | 单独一篇文章的网页，加密文章用它先排一遍再锁上 |
| `layout({ title, url, description, body, head }, site)` | 是 | 外壳，没画过的小插件页面放在里面 |
| `assets(pages, site)` | 是 | `{ 名字: 内容 }`，放到网站的 `/assets/` 下 |
| `files(pages, site)` | 否 | 同上，放在根目录 |
| `views` | 否 | `{ 名字: (site, ...) => 网页 }`，小插件的页面怎么画 |
| `hidden` | 否 | 不想让搜索引擎收的地址 |

`site` 上有什么，看[怎么写小插件](plugins.md)。

外壳里要有：

- `<!--head-->`，写在 `<head>` 里，小插件往这里加东西。
- `<main id="main">`，每页一个。加密文章锁的就是它里面的。
- 文章末尾放 `site.slot('post.end', p)`。

加密文章的 `p.sealed` 是密文，照样放进 `<script type="application/json" id="sealed">`，解开的写法看自带主题的 `lock.js`。

## `views` 收到什么

| 名字 | 除 `site` 外还收到 | 画什么 |
| --- | --- | --- |
| `project` | 一个项目 | 项目页 |
| `awards`、`timeline`、`links` | | 奖项墙、时间线、友链 |
| `comments` | 设置、文章的地址 | 评论框这一块，脚本也由主题出 |
| `review` | 后端网址 | Twikoo 的审核页 |
| `color` | 一篇文章 | 返回颜色，搜索结果里用 |
| `find` | | 返回搜索里除文章以外的列表 |

指到小插件页面的链接，先用 `site.has('awards')` 问一声，关掉时就不会断。
