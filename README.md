# 明瓦 SunTile

旧时没有玻璃，把贝壳磨薄，一片片嵌在窗上、屋顶上，光就透进来了。这里的一片瓦是一页网页：提前磨好，放上去就亮，不用一直有人在屋里点灯。

明瓦是[屋檐](https://github.com/eavekit/eavekit)的静态网站生成器。文章是 Markdown，奖项墙、时间线、订阅、评论框是能开关的小插件，生成出来的是普通网页，放在哪都能看。

## 盖一个新网站

要 Node 22 以上。先从 Releases 下载安装包，然后：

```bash
npx ./suntile-0.5.5.tgz init mysite
cd mysite
npm install ../suntile-0.5.5.tgz
npm run dev            # http://localhost:4000 ，存一下文件，页面自己刷新
```

把 `data/site.yml` 里的网址和名字换成你的，删掉示例文章，写自己的：

```bash
npm run new 第一篇      # 写完把 draft 那行删掉，才会出现在网站上
npm run build          # 生成到 dist/
npm run check          # 加密文章有没有漏、链接有没有断、样式名有没有撞
```

`dist/` 整个文件夹就是网站，传到服务器或任何能放网页的地方。

## 东西放哪

| 文件夹 | 放什么 |
| --- | --- |
| `content/posts/` | 文章 |
| `content/pages/` | 独立页面，`about.md` 就是 `/about/`；还有嵌在别处的面板 |
| `data/site.yml` | 网址、名字、小插件的开关 |
| `data/*.yml` | 项目、奖项、友链、时间线上的节点 |
| `public/` | 图片这类，原样拷到网站根目录 |
| `theme/` | 自己的主题，没有就用自带的 |
| `plugins/` | 自己的小插件 |

网站上的日子都按 `data/site.yml` 里的 `timezone` 算，不写就是北京时间，和在哪台机器上生成、访客在哪都没有关系。别的地方写时区的名字，比如 `timezone: Europe/Paris`。

## 一篇文章的开头

```yaml
---
title: 阳台种番茄的一个夏天
date: 2025-08-20 20:00:00
tags: [番茄, 阳台]
categories: [种菜]
abbrlink: tomato
---
```

| 键 | 说明 |
| --- | --- |
| `title`、`date` | 必须写 |
| `updated` | 改过正文才写，页面上会多一个更新时间 |
| `abbrlink` | 地址，`/posts/tomato/`。不写就从标题算一个，改标题时地址会变，所以最好写上 |
| `description` | 摘要 |
| `sticky` | 置顶，写 `true` 或数字，数字大的在前。只管排在文章列表最前面，RSS、时间线、搜索里和普通文章一样；加密文章不能置顶 |
| `project` | 写的是哪个项目，填 `data/projects.yml` 里的 id |
| `password` | 加密。网页里只有密文，访客输对密码才在自己的浏览器里解开。密码两边加引号，要 8 位以上，短了能试出来。单独写一行，前面不缩进。写了却是空的，或者没加引号被读成了数字，会停下来不生成 |
| `comments: false` | 这篇不放评论框 |

## 小插件

| | 名字 | 多出什么 | 数据 |
| --- | --- | --- | --- |
| <img src="docs/icons/feed-tile.svg" width="40" alt=""> | `feed` | `/atom.xml` 订阅 | |
| <img src="docs/icons/sitemap-tile.svg" width="40" alt=""> | `sitemap` | 给搜索引擎的地址表和 `robots.txt` | |
| <img src="docs/icons/markdown-tile.svg" width="40" alt=""> | `markdown` | 每篇的 Markdown 原文，和目录 `/llms.txt` | |
| <img src="docs/icons/search-tile.svg" width="40" alt=""> | `search` | 搜索用的 `/search.json` | |
| <img src="docs/icons/projects-tile.svg" width="40" alt=""> | `projects` | 项目 `/projects/`，和它们的单独一页 | `data/projects.yml` |
| <img src="docs/icons/awards-tile.svg" width="40" alt=""> | `awards` | 奖项墙 `/awards/` | `data/awards.yml` |
| <img src="docs/icons/timeline-tile.svg" width="40" alt=""> | `timeline` | 时间线 `/archives/` | `data/moments.yml` |
| <img src="docs/icons/links-tile.svg" width="40" alt=""> | `links` | 友链 `/link/` | `data/links.yml` |
| <img src="docs/icons/updates-tile.svg" width="40" alt=""> | `updates` | 更新记录 `/updates/` | `content/pages/updates.md` |
| <img src="docs/icons/version-tile.svg" width="40" alt=""> | `version` | 网站的版本，页脚一个 `v2.0`，和 `/version.json` | 更新记录里的日子后面 |
| <img src="docs/icons/pages-tile.svg" width="40" alt=""> | `pages` | 自己加的独立页面，能放进页脚和侧边栏，能停用 | `content/pages/` |
| <img src="docs/icons/panels-tile.svg" width="40" alt=""> | `panels` | 面板，嵌在首页、文章末尾、侧边栏这些地方的一块 | `content/pages/` |
| <img src="docs/icons/calendar-tile.svg" width="40" alt=""> | `calendar` | 发布日历，一年一张，一格一天 | |
| <img src="docs/icons/stats-tile.svg" width="40" alt=""> | `stats` | 建站多少天、多少篇、多少字 | |
| <img src="docs/icons/stale-tile.svg" width="40" alt=""> | `stale` | 太久没改的文章，开头提醒一句 | |
| <img src="docs/icons/now-tile.svg" width="40" alt=""> | `now` | 首页上的一句近况 | |
| <img src="docs/icons/side-tile.svg" width="40" alt=""> | `side` | 侧边栏，放顶上放不下的入口 | `data/side.yml` |
| <img src="docs/icons/doing-tile.svg" width="40" alt=""> | `doing` | “进行中的项目”，还没做完的东西 | `data/doing.yml` |
| <img src="docs/icons/sponsor-tile.svg" width="40" alt=""> | `sponsor` | 赞助页 `/sponsor/`，和写项目的文章末尾请人点 Star | `data/sponsor.yml` |
| <img src="docs/icons/share-tile.svg" width="40" alt=""> | `share` | 手机上调出系统的分享，电脑上复制链接 | |
| <img src="docs/icons/comments-tile.svg" width="40" alt=""> | `comments` | 文章末尾的评论框，后端另外装 | |
| <img src="docs/icons/wrong-tile.svg" width="40" alt=""> | `wrong` | “内容纠错”，选中的那句带进评论框，要装 `comments` | |
| <img src="docs/icons/edit-tile.svg" width="40" alt=""> | `edit` | “编辑”，点了去后台的那一篇 | |
| <img src="docs/icons/random-tile.svg" width="40" alt=""> | `random` | “随机文章” `/random/`，新的多抽，过时的少抽，看过的先不抽 | |
| <img src="docs/icons/words-tile.svg" width="40" alt=""> | `words` | 一条能关掉的公告，和控制台（F12）里的几句话 | `data/words.yml` |
| <img src="docs/icons/arcade-tile.svg" width="40" alt=""> | `arcade` | 游戏机 `/play/`，自带三个游戏，能再加 | |

在 `data/site.yml` 里开关：

```yaml
plugins:
  feed: { count: 30 }
  awards: {}
  timeline: {}
  comments: false
```

新加的这些有设置可写，都写在名字后面：

| 小插件 | 设置 |
| --- | --- |
| `updates` | `url` 放在哪；`add`、`cut` 是正则，一条的开头对上了就算加了、去了 |
| `version` | 没有设置，要写在 `updates` 后面。版本跟着更新记录走，日子后面写 `### 12-25 v2.0` 就照写的，没写的比前一条加一，最早那条是 1.0。`/version.json` 是 `{ version, commit, built }`，不在 git 仓库里生成时，把提交号写进环境变量 `SITE_COMMIT` |
| `stats` | `since: 2025-01-31` 建站那天，不写就看更新记录最早的一条 |
| `stale` | `days` 多少天没改算久，`kinds: [教程]` 只管哪些分类，`text` 提醒的后半句 |
| `now` | `text` 那句话，`date` 哪天写的 |
| `side` | 不写就读 `data/side.yml`；`groups: [{ name: 逛逛, links: [{ name: 奖项, url: /awards/ }] }]` 是写在这里的老办法；`projects: 项目` 是哪一组前面先列项目，要主题会画 |
| `edit` | `url` 后台的网址；`cookie: 名字=值` 只给浏览器里有这个记号的人看；`pages: { /updata/: 'edit=page:updates' }` 给自己定了地址的页面指路 |
| `random` | `url` 放在哪，`title` 叫什么；`half` 过多少天轻一半，`least` 最轻是最重的多少；同一天改过的文章超过 `bulk`（默认四分之一）就不当真改过；`rest` 多少天内看过的不抽，之后按 `again` 打折；`views: 名字` 读 `data/名字.yml` 里的阅读量 `{ 地址: 次数 }` |
| `arcade` | `url` 放在哪；`games: { sun: {}, life: {} }` 要哪几个、谁在前 |

`words` 没有设置，两样文字都写在 `data/words.yml`，用不到的不写：

```yaml
notice_on: true
notice: 周六院子开放，想来的说一声。
notice_url: /message/
notice_link: 去留言
notice_from: 2026-05-01
notice_to: 2026-05-09
console: |
  你也喜欢翻控制台？
```

公告在起止日期里才出现，两头都算，按网站的时区。每位访客只看到一次，换了内容或链接才会再出现一次。都是纯文字，写不进网页代码。

改了要重新生成、重新上线才看得到。

想让这些内容能在后台改，看[让内容能在后台改](docs/admin.md)；想自己写一个，看[怎么写小插件](docs/plugins.md)；想加一个游戏，看[怎么写游戏](docs/games.md)；想换样子，看[怎么写主题](docs/theme.md)。

## 旧网址

搬过来的网站，把旧地址一行一个写进 `data/old-urls.txt`，`npm run check` 会查它们都还在。换了位置的写进 `data/moved.yml`，旧地址会自动跳过去：

```yaml
/2023/hello/: /posts/hello/
/about/#版权: /copyright/
```

## 升级

换安装包之前先留一份现在的 `dist/`，换完再生成一次，比一比：

```bash
cp -r dist /tmp/before
npm install ../suntile-新版本.tgz
npm run build
npx suntile compare /tmp/before
```

加密文章每次的密文都不同，比较时会先在内存里解开。

许可证：[Apache-2.0](LICENSE)。
