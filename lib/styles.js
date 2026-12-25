// 样式名有没有撞：同一个类名在一页用到的样式表里当了两回规则的主角，多半是两样东西起了同一个名字
// 只看最外层、整条选择器就是一个类名的规则。.a .b、.a, .b、写在 @media 里的，都是有意补充，不算

// [类名, 第几行]
export const names = css => {
  const out = [], text = css.replace(/\/\*[\s\S]*?\*\//g, note => note.replace(/[^\n]/g, ' ')).replace(/"[^"\n]*"|'[^'\n]*'/g, words => '_'.repeat(words.length))
  let depth = 0, from = 0, line = 1
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === '\n') line++
    else if (c === '{') { const head = text.slice(from, i).trim(); if (!depth++ && /^\.[\w-]+$/.test(head)) out.push([head, line]) }
    else if (c === '}') { depth--; from = i + 1 } else if (c === ';' && !depth) from = i + 1
  }
  return out
}

// sheets 是一页用到的 [[文件名, 内容]]，返回撞了的 [类名, [在哪...]]。同一行里接着写的算一处
export const clash = sheets => [...Map.groupBy(sheets.flatMap(([file, css]) => names(css).map(([name, line]) => ({ name, at: `${file} 第 ${line} 行` }))), one => one.name)]
  .map(([name, list]) => [name, [...new Set(list.map(one => one.at))]]).filter(([, places]) => places.length > 1)
