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
- 文章末尾放 `site.slot('post.end', p)`。别的位置看[这张表](plugins.md#位置)，想要哪个就放哪个。

加密文章的 `p.sealed` 是密文，照样放进 `<script type="application/json" id="sealed">`，解开的写法看自带主题的 `lock.js`。

页面里 `src` 写的站内图片，生成时会换成小图，地址后面再带上内容的短码（`?v=1a2b3c4d`），图片能让浏览器放心存很久。脚本里要按地址找图片的，记得问号后面还有一截；脚本自己拼的地址和加密文章里面的图不会带。

## `views` 收到什么

| 名字 | 除 `site` 外还收到 | 画什么 |
| --- | --- | --- |
| `project` | 一个项目 | 项目页 |
| `projects`、`awards`、`timeline`、`links` | | 项目的总页、奖项墙、时间线、友链。`/projects/` 也可以由主题的 `pages` 画，每个项目要有 `id`，没有单独一页也没有仓库的会指到那里 |
| `updates` | `{ url, page, years }` | 更新记录。`years` 里一年一项，有 `days`，每天有 `day`、`date`、`items`，写了版本的还有 `version`（装了小插件 `version` 就每天都有），每条是 `{ html, kind }`，`kind` 是 `add`、`cut` 或 `fix` |
| `version` | 最新的版本，比如 `2.0` | 页脚里的版本，点了去更新记录。`site.version` 也是它 |
| `calendar` | 一年一项的列表 | 发布日历。`weeks` 列，每列七天；`days` 里每个发了文章的日子有 `seat: [列, 行]` 和 `posts`，`months` 是每个月写在第几列 |
| `stats` | `{ first, days, count, words }` | 建站天数、篇数、字数 |
| `stale` | 一篇文章、设置 | 过时提醒，先藏着，脚本算过日子再露出来 |
| `now` | `{ text, date }` | 近况 |
| `side` | 一组一组的入口、这一页的地址、面板 | 侧边栏，`links` 里多写的键（比如图标）也会带过来，面板是画好的，放在最后 |
| `page` | 一篇独立页面 | 自己加的独立页面。`pages` 里已经画了的地址不会再来问 |
| `foot` | `[{ name, url }]` | 页脚里去独立页面的链接 |
| `panel` | 一块面板 `{ title, bare, html, url, link, where }` | 面板 |
| `doing` | 一条一条的 | “进行中的项目”，放在首页末尾 |
| `sponsor` | `{ text, ways, people }` | 赞助页。`ways` 里的 `tall` 是收款码高是宽的几倍 |
| `star` | 一个项目 | 文章末尾请人点 Star，那句话在 `site.star` |
| `share`、`wrong` | 一篇文章 | 一个按钮 |
| `random` | `{ url, title, back, head, pool }` | 随机文章那一页，抽中就走，只会一闪而过。`head` 放进 `<head>`，`pool` 放进正文，`back` 是没开脚本时去的地方 |
| `notice` | `{ text, url, name, attrs }`、这一页的地址 | 公告。`attrs` 写进最外层的标签，里面要有一个带 `data-notice-close` 的按钮，后面接 `<script src="/assets/notice.js"></script>`；平时藏着，脚本看过日期再露出来 |
| `lucky` | `{ url, title }`、一篇文章 | 文章末尾去抽一篇的链接，指到 `url` 就行 |
| `edit` | 后台的地址、cookie | “编辑”，cookie 不是空的就先藏着 |
| `arcade` | `{ url, title, games, words }` | 游戏机的机身，怎么画看[这里](games.md#换机身) |
| `comments` | 设置、文章的地址 | 评论框这一块，脚本也由主题出 |
| `review` | 后端网址 | Twikoo 的审核页 |
| `color` | 一篇文章 | 返回颜色，搜索结果里用 |
| `find` | | 返回搜索里除文章以外的列表 |

主题画了一块，那一块的脚本也由主题出；游戏机、随机文章和公告例外，脚本总是小插件的。算好的数据也直接放在 `site` 上：`site.calendar`、`site.stats`、`site.updates`、`site.arcade`，`site.editing(地址)` 是去后台的链接。

指到小插件页面的链接，先用 `site.has('awards')` 问一声，关掉时就不会断。

## 样式名

一页用到的样式表，主题的和小插件的都算，合在一起不能有两条只写 `.名字 { }` 的规则，`suntile check` 查到会报错。那多半是两样东西起了同一个名字，后写的会改掉先写的那个。换个名字，或者写窄一点：`.exam .case { }`。写在 `@media` 里的、和别的选择器写在一起的，不算。

小插件自带样式时，给类名带上小插件的名字最省事。
