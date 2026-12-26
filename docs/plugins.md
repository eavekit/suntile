# 怎么写小插件

一个小插件是一个文件，放在网站的 `plugins/名字.js`，在 `data/site.yml` 的 `plugins` 里写上名字就装好了。它只在生成网页时运行，不在访客的浏览器里，也不在服务器上一直开着。

```js
// plugins/books.js：读 data/books.yml，多一页书单
import { html } from 'suntile'

export default {
  name: 'books', title: '书单', protocol: '0.1',
  options: { heading: '读过的书' },
  read(site) { site.books = site.data('books') },
  pages: (site, { heading }) => ({
    '/books/': site.view('books', () => ({
      title: heading, url: '/books/',
      body: html`<h1>${heading}</h1><ul>${site.books.map(book => html`<li>${book.name}</li>`)}</ul>`
    }))
  })
}
```

## 四步

用不到的不写。每一步都收到 `site` 和自己的设置。

| 步骤 | 什么时候 | 做什么 |
| --- | --- | --- |
| `read(site, set)` | 文章读完以后 | 读自己的数据，放在 `site` 上；往 `site.line`、`site.find` 里加 |
| `pages(site, set)` | 全部 `read` 完以后 | 返回 `{ 地址: 网页 }` |
| `slots` | 主题画到那个位置时 | `{ 位置: (site, set, ...) => 一块网页 }` |
| `files(site, set, pages)` | 页面都有了以后 | 返回 `{ 文件: 内容 }`，例如 `atom.xml` |

按 `site.yml` 里写的先后运行。要用别人数据的，写在它后面。

`html` 会把插进去的文字转义，确定安全的网页片段才用 `raw`。

## `site` 上有什么

| 名字 | 内容 |
| --- | --- |
| `config` | `data/site.yml` |
| `zone`、`today()` | 网站的时区，和那里今天几号（`2026-01-31`）。算日子用它们，别用生成那台机器的时间；给访客跑的脚本也要按 `zone` 算。`suntile` 里还有 `at(日子, 钟点, 时区)`，得到带时差的时间 |
| `data(名字)` | `data/名字.yml`，没有这个文件时是空的列表 |
| `posts`、`open`、`pinned` | 全部文章、不含加密的、其中置顶的，前两样新的在前，置顶的数字大的在前。`recent` 和 `open` 一样，留给以前的写法。要列给别人看的都用 `open`，加密文章的正文不在 `site` 里 |
| `form(名字)` | 照 `data/名字.form.yml` 查过、填好默认值的 `data/名字.yml`，看[这里](admin.md) |
| `single` | `content/pages/` 里的独立页面 |
| `special` | 别的特殊类型的文章，`{ 类型: [...] }` |
| `off` | 停用了的地址，是一个 `Set`，指过去的链接别画 |
| `drawn` | 主题已经画了的地址，也是 `Set`，`pages` 那一步才有 |
| `line` | 时间线，加 `{ date, kind, title, url }` |
| `find` | 搜索里除文章以外的，加 `{ t: 标题, k: 关键词, s: 摘要, x: 正文, u: 地址 }`，`first: true` 排在文章前面 |
| `hidden` | 不想让搜索引擎收的地址，往里加 |
| `has(名字)` | 某个小插件装了没有 |
| `view(名字, 朴素的)` | 一整页。主题的 `views` 里画了就用主题的，没画就把后面那份放进主题的外壳 |
| `part(名字, 朴素的)` | 同上，是页面里的一块 |

小插件只管数据和地址，长什么样交给主题。自带一份朴素的，换到没画过它的主题上也能看。

## 位置

| 位置 | 在哪 | 另外收到 |
| --- | --- | --- |
| `head` | 每一页的 `<head>` 里 | |
| `page.nav` | 页头的导航后面 | 这一页的地址 |
| `page.end` | 每一页正文后面 | 这一页的地址 |
| `page.foot` | 页脚里 | 这一页的地址 |
| `home.start` | 首页开头 | |
| `home.end` | 首页末尾 | |
| `about.end` | 关于页末尾，自带主题里每个独立页面都有 `文件名.end` | |
| `side.end` | 侧边栏末尾 | 这一页的地址 |
| `list.start` | 文章列表上面 | |
| `post.start` | 文章正文前面 | 这篇文章 |
| `post.acts` | 文章末尾那一排按钮 | 这篇文章 |
| `post.end` | 文章末尾 | 这篇文章 |
| `message.end` | 留言板末尾 | |

主题可以只留一部分位置，没留的就不出现。文章是加密的，`p.locked` 是真；正在给加密文章排里面那层时，`p.opened` 是真，这两种都别放按钮和脚本。

## 写错了会怎样

`data/` 里的文件、文章和独立页面的开头写坏了，会说是哪个文件第几行，比如“data/doing.yml 第 62 行格式有误”。加密文章只说是哪一篇。

名字、设置、步骤写错，协议版本不对，或者两个小插件要生成同一个地址，生成时就停下并说出是哪个，上一次生成的不会被清掉。关掉一个小插件以后，别处还有指向它的链接，`suntile check` 会列出来。

## 和后台配对

要实时的功能，例如评论，后台那一半是[屋檐](https://github.com/eavekit/eavekit)的插件，网站这一半只是一段去取数据的脚本。`adapter` 写 `sunpane` 是晴窗，写 `twikoo` 是 Twikoo，都自带。别的后端把脚本放在 `theme/scripts/comments-名字.js`，把 `adapter` 写成那个名字。它默认导出一个函数，收到后端网址，返回：

| 函数 | 返回 |
| --- | --- |
| `list(path, before)` | `{ open, count, items, next }`，`open` 是假就把整块收起来 |
| `submit({ path, parent, root, nick, mail, link, text, website })` | `{ id, state }`，`state` 是 `public` 或 `pending` |
| `counts(paths)` | `{ 地址: 几条 }` |

每条评论是 `{ id, nick, link, html, time, owner, pending, replies }`。`html` 来自别人，主题显示之前要过滤。

晴窗开了访客登录，网站不用改，`list` 自己认得出来，会多给 `login: true`。登录暂时用不了时还有 `away: true`，照样能看，不能写。自带的评论框会换成登录，主题自己画的，用脚本里的这几样：

| 有什么 | 做什么 |
| --- | --- |
| `login` | 邮箱验证码、GitHub、起昵称、改资料、退出、注销，写法照 `plugins/comments/login.js` |
| `edit(id, text)`、`remove(id)` | 改和删自己的，`mine` 是真的那几条才行，原文在 `text` |

## 图标

自带的小插件各有一个图标，在 [`icons/`](icons/)：`名字.svg` 跟着页面的颜色走，`名字-tile.svg` 自带底色，放在说明里用。画法和屋檐的插件一样，见[图标怎么画](https://github.com/eavekit/eavekit/blob/main/docs/icons.md)。没有图标的小插件照常用。

## 用别人的

别人的小插件是一个安装包时，在 `plugins/名字.js` 里转一下：

```js
export { default } from '那个包'
```

它能读到你整个网站文件夹，装之前看一遍代码，版本写死。
