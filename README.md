# 明瓦 SunTile

[![版本](https://img.shields.io/github/v/release/eavekit/suntile?label=%E7%89%88%E6%9C%AC)](https://github.com/eavekit/suntile/releases/latest)
[![测试](https://img.shields.io/github/actions/workflow/status/eavekit/suntile/check.yml?event=pull_request&label=%E6%B5%8B%E8%AF%95)](https://github.com/eavekit/suntile/actions/workflows/check.yml)
[![Node.js](https://img.shields.io/badge/dynamic/regex?url=https%3A%2F%2Fraw.githubusercontent.com%2Feavekit%2Fsuntile%2Fmain%2Fpackage.json&search=%22node%22%3A%20%22%3E%3D%28%5B0-9.%5D%2B%29&replace=%E2%89%A5%20$1&label=Node.js&color=blue)](https://nodejs.org/)
[![许可证](https://img.shields.io/github/license/eavekit/suntile?label=%E8%AE%B8%E5%8F%AF%E8%AF%81)](LICENSE)

[屋檐](https://github.com/eavekit/eavekit)的静态网站生成器。文章使用 Markdown 编写，生成的网页可以部署到任何静态网站服务。

## 做什么

- 将 Markdown 文章和页面生成为静态网页，服务器上无需运行程序。
- 奖项墙、时间线、订阅、评论框等功能由小插件提供，可以分别启用或停用。
- 支持加密文章，网页中只包含密文，在访客的浏览器中解密。
- 支持自定义主题、小插件和游戏。
- 上线前检查加密文章是否泄露、链接是否失效、样式名是否冲突。

不包含后台。需要在后台修改内容时，见[在后台修改内容](docs/admin.md)。

## 安装和使用

需要 Node.js 22 以上。先从 [Releases](https://github.com/eavekit/suntile/releases) 下载安装包，然后创建网站，将 `版本` 换成下载的版本号：

```bash
npx ./suntile-版本.tgz init mysite
cd mysite
npm install ../suntile-版本.tgz
npm run dev            # http://localhost:4000，保存文件后页面自动刷新
```

将 `data/site.yml` 中的网址和名称改为自己的，删除示例文章，然后编写文章：

```bash
npm run new 第一篇      # 完成后删除 draft 一行，文章才会显示在网站上
npm run build          # 生成到 dist/
npm run check          # 检查加密文章、链接和样式名
```

将 `dist/` 文件夹上传到服务器或静态网站服务即可上线。

## 目录结构

| 文件夹 | 内容 |
| --- | --- |
| `content/posts/` | 文章 |
| `content/pages/` | 独立页面，`about.md` 对应 `/about/`；也包括嵌入其他页面的面板 |
| `data/site.yml` | 网址、名称和小插件的开关 |
| `data/*.yml` | 项目、奖项、友链和时间线等数据 |
| `public/` | 图片等文件，原样复制到网站根目录 |
| `theme/` | 自定义主题，没有时使用内置主题 |
| `plugins/` | 自定义小插件 |

网站中的日期按 `data/site.yml` 中的 `timezone` 计算，不填写时为北京时间，与生成网站的机器和访客所在地区无关。其他地区填写时区名称，例如 `timezone: Europe/Paris`。

## 文章

文章开头填写以下内容：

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
| `title`、`date` | 必填 |
| `updated` | 修改正文后填写，页面上显示更新时间 |
| `abbrlink` | 文章地址，例如 `/posts/tomato/`。不填写时根据标题生成，修改标题后地址会变化，建议填写 |
| `description` | 摘要 |
| `sticky` | 置顶，填写 `true` 或数字，数字大的在前。只影响文章列表，RSS、时间线和搜索不受影响；加密文章不能置顶 |
| `project` | 文章介绍的项目，填写 `data/projects.yml` 中的 id |
| `password` | 加密文章。网页中只包含密文，访客输入正确的密码后，在自己的浏览器中解密。密码需要加引号，长度 8 位以上，过短时可能被猜出。单独写一行，前面不缩进。密码为空，或没有加引号而被识别为数字时，停止生成 |
| `comments: false` | 不显示评论框 |

## 小插件

| | 名称 | 功能 | 数据 |
| --- | --- | --- | --- |
| <img src="docs/icons/feed-tile.svg" width="40" alt=""> | `feed` | `/atom.xml` 订阅 | |
| <img src="docs/icons/sitemap-tile.svg" width="40" alt=""> | `sitemap` | 供搜索引擎使用的站点地图和 `robots.txt` | |
| <img src="docs/icons/markdown-tile.svg" width="40" alt=""> | `markdown` | 每篇文章的 Markdown 原文和目录 `/llms.txt` | |
| <img src="docs/icons/search-tile.svg" width="40" alt=""> | `search` | 搜索用的 `/search.json` | |
| <img src="docs/icons/projects-tile.svg" width="40" alt=""> | `projects` | 项目 `/projects/` 和每个项目的页面 | `data/projects.yml` |
| <img src="docs/icons/awards-tile.svg" width="40" alt=""> | `awards` | 奖项墙 `/awards/` | `data/awards.yml` |
| <img src="docs/icons/timeline-tile.svg" width="40" alt=""> | `timeline` | 时间线 `/archives/` | `data/moments.yml` |
| <img src="docs/icons/links-tile.svg" width="40" alt=""> | `links` | 友链 `/link/` | `data/links.yml` |
| <img src="docs/icons/updates-tile.svg" width="40" alt=""> | `updates` | 更新记录 `/updates/` | `content/pages/updates.md` |
| <img src="docs/icons/version-tile.svg" width="40" alt=""> | `version` | 网站的版本，在页脚显示，例如 `v2.0`，并生成 `/version.json` | 更新记录中的日期之后 |
| <img src="docs/icons/pages-tile.svg" width="40" alt=""> | `pages` | 自定义独立页面，可放在页脚和侧边栏，可停用 | `content/pages/` |
| <img src="docs/icons/panels-tile.svg" width="40" alt=""> | `panels` | 面板，可放在首页、文章末尾、侧边栏等位置 | `content/pages/` |
| <img src="docs/icons/calendar-tile.svg" width="40" alt=""> | `calendar` | 发布日历，每年一张，每天一格 | |
| <img src="docs/icons/stats-tile.svg" width="40" alt=""> | `stats` | 建站天数、文章数和字数 | |
| <img src="docs/icons/stale-tile.svg" width="40" alt=""> | `stale` | 在长时间未更新的文章开头显示提醒 | |
| <img src="docs/icons/now-tile.svg" width="40" alt=""> | `now` | 在首页显示近况 | |
| <img src="docs/icons/side-tile.svg" width="40" alt=""> | `side` | 侧边栏，放置顶部导航以外的入口 | `data/side.yml` |
| <img src="docs/icons/doing-tile.svg" width="40" alt=""> | `doing` | “进行中的项目” | `data/doing.yml` |
| <img src="docs/icons/sponsor-tile.svg" width="40" alt=""> | `sponsor` | 赞助页 `/sponsor/`，并在介绍项目的文章末尾邀请点 Star | `data/sponsor.yml` |
| <img src="docs/icons/share-tile.svg" width="40" alt=""> | `share` | 分享，手机上打开系统分享，电脑上复制链接 | |
| <img src="docs/icons/comments-tile.svg" width="40" alt=""> | `comments` | 文章末尾的评论框，后端需要另外安装 | |
| <img src="docs/icons/wrong-tile.svg" width="40" alt=""> | `wrong` | “内容纠错”，将选中的文字带入评论框，需要启用 `comments` | |
| <img src="docs/icons/edit-tile.svg" width="40" alt=""> | `edit` | “编辑”，打开后台中对应的文章 | |
| <img src="docs/icons/random-tile.svg" width="40" alt=""> | `random` | “随机文章” `/random/`，新文章概率较高，过时的较低，近期看过的不出现 | |
| <img src="docs/icons/words-tile.svg" width="40" alt=""> | `words` | 一条可关闭的公告，以及控制台（F12）中显示的文字 | `data/words.yml` |
| <img src="docs/icons/arcade-tile.svg" width="40" alt=""> | `arcade` | 游戏机 `/play/`，内置三个游戏，可以添加 | |

在 `data/site.yml` 中启用或停用：

```yaml
plugins:
  feed: { count: 30 }
  awards: {}
  timeline: {}
  comments: false
```

以下小插件有设置，写在名称后面：

| 小插件 | 设置 |
| --- | --- |
| `updates` | `url` 为页面地址；`add`、`cut` 为正则表达式，匹配条目的开头，分别标记为新增和移除 |
| `version` | 没有设置，需要写在 `updates` 之后。版本取自更新记录：日期后写有版本时使用该版本，例如 `### 12-25 v2.0`；没有写时比前一条加一，最早一条为 1.0。`/version.json` 的内容为 `{ version, commit, built }`，不在 git 仓库中生成时，将提交号写入环境变量 `SITE_COMMIT` |
| `stats` | `since: 2025-01-31` 为建站日期，不填写时使用更新记录中最早的日期 |
| `stale` | `days` 为超过多少天未更新时提醒，`kinds: [教程]` 限定分类，`text` 为提醒的后半句 |
| `now` | `text` 为近况内容，`date` 为填写日期 |
| `side` | 不填写时读取 `data/side.yml`；`groups: [{ name: 逛逛, links: [{ name: 奖项, url: /awards/ }] }]` 为旧写法，仍可使用；`projects: 项目` 指定在哪一组前列出项目，需要主题支持 |
| `edit` | `url` 为后台网址；`cookie: 名字=值` 表示只向带有该 Cookie 的浏览器显示；`pages: { /updata/: 'edit=page:updates' }` 为自定义地址的页面指定编辑位置 |
| `random` | `url` 为页面地址，`title` 为名称；`half` 为概率减半的天数，`least` 为最低概率与最高概率的比值；同一天修改的文章比例超过 `bulk`（默认四分之一）时，不视为更新；`rest` 天内看过的文章不出现，之后按 `again` 降低概率；`views: 名字` 读取 `data/名字.yml` 中的阅读量 `{ 地址: 次数 }` |
| `arcade` | `url` 为页面地址；`games: { sun: {}, life: {} }` 指定启用的游戏和顺序 |

`words` 没有设置，公告和控制台文字都写在 `data/words.yml` 中，不需要的可以省略：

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

公告只在起止日期内显示，包含首尾两天，按网站的时区计算。每位访客只看到一次，修改内容或链接后再次显示。内容均为纯文字，不支持网页代码。

修改设置后，需要重新生成并上线才能生效。

扩展方法：

- [在后台修改内容](docs/admin.md)
- [编写小插件](docs/plugins.md)
- [编写游戏](docs/games.md)
- [编写主题](docs/theme.md)

## 旧网址

从其他程序迁移时，将旧地址逐行写入 `data/old-urls.txt`，`npm run check` 会检查这些地址是否仍然存在。地址有变化时写入 `data/moved.yml`，访问旧地址时自动跳转：

```yaml
/2023/hello/: /posts/hello/
/about/#版权: /copyright/
```

## 升级

升级前保留当前的 `dist/`，升级后重新生成并比较：

```bash
cp -r dist /tmp/before
npm install ../suntile-新版本.tgz
npm run build
npx suntile compare /tmp/before
```

加密文章每次生成的密文不同，比较时先在内存中解密。

## 升级记录

各版本的更新内容、升级方法和能否回退，见 [CHANGELOG.md](CHANGELOG.md)。

## 开发

```bash
npm ci
npm test
```

修改版本号时，同时在 `CHANGELOG.md` 中添加该版本。发布时将该版本的内容作为发布说明。

## 许可证

[Apache-2.0](LICENSE)
