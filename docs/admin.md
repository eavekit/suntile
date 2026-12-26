# 让内容能在后台改

明瓦不带后台。它把“有哪些能改”写成两种说明文件放在网站里，[屋檐](https://github.com/eavekit/eavekit)的写作插件（0.2.10 起，画像素图要 0.2.11）照着画编辑页，生成网站时明瓦照同一份再查一遍。以后加一样能改的，只动网站，后台不用改。

模板、样式、脚本和小插件的开关不在这里，后台改不到。

## 一条一条的数据

`data/名字.form.yml` 说 `data/名字.yml` 里有哪些字段：

```yaml
title: 借书登记
order: 3                # 后台里排第几栏，可以不写
groups:
  - group: 说明
    fields:
      - { key: open, name: 启用, kind: switch }
      - { key: text, name: 页面说明, kind: long, most: 200, default: 随便借 }
  - group: 书
    fields:
      - key: books
        name: 书
        kind: list
        most: 50
        fields:
          - { key: name, name: 书名, kind: line, must: true }
          - { key: since, name: 购买日期, kind: when }
```

不要标题和 `order` 时，`groups` 下面那几组可以直接写在最外面。整个文件就是一个列表的，不写 `groups`，写 `rows: { name: 项目, most: 50, fields: [...] }`。

| `kind` | 是什么 |
| --- | --- |
| `line`、`long`、`lines` | 一行字、多行字、一行一句 |
| `switch` | 开关 |
| `number` | 整数 |
| `date`、`when` | 年月日；知道多少写多少，`2026`、`2026-01` 都行 |
| `url`、`image` | 链接；`public/` 里的一张图 |
| `pixels` | 像素图，一行字是一排格子：`#` 实心，`+` 半透明，`o` 会动，`.` 空着，每行一样长，最多 32 格见方。`size` 是新画时几格见方，`color` 是照哪个颜色字段上色，都是给后台看的 |
| `color` | `'#6f86ea'` |
| `pick` | 几选一，写 `choices` |
| `list` | 一组条目，里面不能再套 `list` |

另外能写：`must` 不能为空，`most` 最多几个字、几条，`default` 空着时用什么，`after` 不能早于哪个日期，`help` 给后台看的一句话，`careful` 换之前要再确认是本人。

有说明的，生成时都会查，写错了就停下，说清是哪个文件、第几条、哪一项，线上那份不受影响。说明里没写的键原样留着。

主题和小插件用 `site.form('名字')` 拿查过、填好默认值的一份。页面上零碎的句子也可以这样放：把现在的字写成 `default`，数据文件空着，页面就和原来一样。

## 特殊类型的文章

大段的文字用 Markdown 写，放在 `content/pages/`，开头写 `type`：

```yaml
---
title: 来串门
type: panel
where: 首页
order: 1
---

种菜的问题也可以问。
```

| `type` | 是什么 | 哪个小插件管 |
| --- | --- | --- |
| `page` | 独立页面，文件名就是地址。`foot: true` 在页脚放链接，`side: 逛逛` 放进侧边栏那一组 | `pages` |
| `panel` | 面板，嵌在别的页面里。`where` 是首页、关于、文章末尾、留言板、侧边栏或每一页，`url`、`link` 是下面的链接，`bare: true` 不显示标题 | `panels` |

都能写 `order`，小的在前。写 `draft: true` 就是停用，页脚、侧边栏、导航里指向它的链接跟着收起来；正文里写着的链接要自己改，`suntile check` 会列出来。没写 `type` 的照旧，由主题处理。

有哪些类型、各有哪些字段写在 `data/types.yml`，字段的写法和上面一样，不能用 `list` 和 `careful`，名字也不能和 `title`、`description`、`updated`、`draft` 这些重。能选的位置照主题画了的写，没画的选了也看不到：

```yaml
- type: panel
  name: 面板
  fields:
    - { key: where, name: 显示位置, kind: pick, choices: [首页, 侧边栏], must: true }
```

自己的小插件可以加新类型：在 `types.yml` 里写上，小插件从 `site.special.类型` 里拿，每篇有开头的字段、`id`（文件名）和排好的 `html`，已经按 `order` 排好，停用的不在里面。
