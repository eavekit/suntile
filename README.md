# 明瓦 SunTile

旧时没有玻璃，把贝壳磨薄，一片片嵌在窗上、屋顶上，光就透进来了。这里的一片瓦是一页网页：提前磨好，放上去就亮，不用一直有人在屋里点灯。

明瓦是[屋檐](https://github.com/eavekit/eavekit)的静态网站生成器。文章是 Markdown，奖项墙、时间线、订阅、评论框是能开关的小插件，生成出来的是普通网页，放在哪都能看。

## 盖一个新网站

要 Node 22 以上。先从 Releases 下载安装包，然后：

```bash
npx ./suntile-0.1.0.tgz init mysite
cd mysite
npm install ../suntile-0.1.0.tgz
npm run dev            # http://localhost:4000 ，存一下文件，页面自己刷新
```

把 `data/site.yml` 里的网址和名字换成你的，删掉示例文章，写自己的：

```bash
npm run new 第一篇      # 写完把 draft 那行删掉，才会出现在网站上
npm run build          # 生成到 dist/
npm run check          # 加密文章有没有漏、链接有没有断
```

`dist/` 整个文件夹就是网站，传到服务器或任何能放网页的地方。

## 东西放哪

| 文件夹 | 放什么 |
| --- | --- |
| `content/posts/` | 文章 |
| `content/pages/` | 单页，`about.md` 就是 `/about/` |
| `data/site.yml` | 网址、名字、小插件的开关 |
| `data/*.yml` | 项目、奖项、友链、时间线上的节点 |
| `public/` | 图片这类，原样拷到网站根目录 |
| `theme/` | 自己的主题，没有就用自带的 |
| `plugins/` | 自己的小插件 |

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
| `sticky` | 置顶 |
| `project` | 写的是哪个项目，填 `data/projects.yml` 里的 id |
| `password` | 加密。网页里只有密文，访客输对密码才在自己的浏览器里解开。密码要 8 位以上，短了能试出来 |
| `comments: false` | 这篇不放评论框 |

## 小插件

| 名字 | 多出什么 | 数据 |
| --- | --- | --- |
| `feed` | `/atom.xml` 订阅 | |
| `sitemap` | 给搜索引擎的地址表和 `robots.txt` | |
| `markdown` | 每篇的 Markdown 原文，和目录 `/llms.txt` | |
| `search` | 搜索用的 `/search.json` | |
| `projects` | 项目和它们的单独一页 | `data/projects.yml` |
| `awards` | 奖项墙 `/awards/` | `data/awards.yml` |
| `timeline` | 时间线 `/archives/` | `data/moments.yml` |
| `links` | 友链 `/link/` | `data/links.yml` |
| `comments` | 文章末尾的评论框，后端另外装 | |

在 `data/site.yml` 里开关：

```yaml
plugins:
  feed: { count: 30 }
  awards: {}
  timeline: {}
  comments: false
```

改了要重新生成、重新上线才看得到。想自己写一个，看[怎么写小插件](docs/plugins.md)；想换样子，看[怎么写主题](docs/theme.md)。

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
