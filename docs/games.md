# 怎么写游戏

游戏机是小插件 `arcade`。一个游戏是一个文件，放在网站的 `plugins/arcade/名字.js`，在 `games` 里写上名字就多一个。和自带的重名时用你的。

```js
// plugins/arcade/count.js：按 A 数数，数到十就结束
export default {
  title: '数到十', unit: '下', words: '再按',
  start({ W, H, ctx, text, ink, over }, { goal = 10 }) {
    let n = 0
    return {
      tick() {},
      draw() { ctx.clearRect(0, 0, W, H); text(n, W / 2, 50, ink(), .5, 3); text('再按', W / 2, 100, ink(), .5) },
      press(key) { if (key !== 'a') return false; if (++n === goal) over(n, '数完了'); return true }
    }
  }
}
```

```yaml
plugins:
  arcade: { games: { count: { goal: 20 }, sun: {} } }
```

`title` 是菜单里的名字，`unit` 跟在分数后面，`words` 是屏幕上会出现的字，主题用裁过的字体时才不会缺。文件会原样送到浏览器，选中了才下载，所以不能再引用别的文件。

## `start` 收到什么

第二个是 `games` 里写的设置。第一个是：

| 名字 | 是什么 |
| --- | --- |
| `W`、`H`、`ctx` | 屏幕宽 160、高 144，画布 |
| `held` | 正按着哪些：`left`、`right`、`up`、`down`、`a`、`b` |
| `finger` | 手指按在屏幕的哪里，`[x, y]`，没按是空的。会变，每次从 `play.finger` 取 |
| `text(字, x, y, 颜色, 靠哪边, 放大)` | 写字，靠哪边 0 是左、.5 是中、1 是右 |
| `ink()`、`dark()`、`still()` | 字的颜色、是不是深色、访客是不是不想看动画 |
| `art(行, 颜色, x, y)` | 画字符画，一个字符一格 |
| `sprite(动作, x, y, 翻过来)` | 画小人，动作有 `stand`、`walk1`、`walk2`、`fall`、`shrug` |
| `heaven(t, 夜里, 地平线)` | 画天，`t` 从 0 到 1 是太阳走到哪 |
| `over(分数, 标题)` | 这一局结束，最高分自动记在访客的浏览器里 |

## `start` 返回什么

| 函数 | 什么时候 |
| --- | --- |
| `tick()` | 每秒 60 次，暂停时停 |
| `draw()` | 要重画的时候 |
| `press(键)` | 按下一个键，返回真就算用掉了。没用掉的 `start` 是暂停 |
| `touch(x, y, 刚按下)` | 手指在屏幕上按下和拖动 |
| `repeat: true` | 按住方向键要不要连着触发 `press` |

## 生命游戏的开局

```yaml
life:
  sets:
    - { name: 方块, art: [['## ##', 15, 11]] }
    - 滑翔机
    - 随机
```

`art` 里一项是一个图案：一行一段、`#` 是活的，后面两个数是放在第几列、第几行。自带的有滑翔机、脉冲星、飞船、随机、空白，写名字就行。`skew: true` 的那局会把邻居数错。

## 换机身

主题在 `views` 里画了 `arcade`，机身和样式就都是主题的，脚本还是游戏机自己的 `/assets/play.js`。里面要有：

- `.console`，里面有 `<canvas width="160" height="144">` 和给读屏软件的 `<output>`。脚本会写上 `--z`，是一格放大几倍。
- `.cross` 是十字键，按着时带 `data-to`；按钮写 `data-press`，值是 `a`、`b`、`start`、`select`。
- 打开 `<dialog>`，或者点了 `[data-side-open]` 的侧边栏按钮，游戏会暂停；对话框开着、侧边栏的 `.shade` 没藏着时，键盘不归游戏。
- 样式里能写 `--beside`、`--below`，是屏幕旁边和下面要留多少像素；`--pixel` 是屏幕上的字体。

主题有 `window.Light`（`dark`、`at`、`on`、`still`、`get`、`set`）时，天色跟着它走。有 `me.png` 和 `--f-动作` 时，小人用主题的。
