// 搜索用的索引 /search.json：文章，加上主题和别的小插件登记的页面。搜索框由主题画
// t 标题，k 标签和分类，s 摘要，x 正文，u 地址，c 颜色，d 日期，q 是不是没输入时的推荐
export default {
  name: 'search', title: '搜索', protocol: '0.1',
  files(site) {
    const rows = site.part('find', () => site.find)
    const posts = site.open.map(p => ({ t: p.title, k: [...p.tags, ...p.path].join(' '), s: p.summary, x: p.text, u: p.url, c: site.part('color', () => undefined, p), d: p.date, q: site.recent.indexOf(p) < 6 && !p.sticky ? 1 : 0 }))
    return { 'search.json': JSON.stringify([...rows.filter(row => row.first), ...posts, ...rows.filter(row => !row.first)].map(({ first, ...row }) => row)) }
  }
}
