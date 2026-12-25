// 给搜索引擎看的地址表，和 robots.txt
export default {
  name: 'sitemap', title: '站点地图', protocol: '0.1', options: { also: [] },
  // also 是同样内容再起的别名，有的搜索引擎登记过别的名字
  files(site, { also }) {
    const { url } = site.config, own = new Map(site.open.map(p => [p.url, p.updated])), now = [...own.values()].sort().at(-1)
    // 每个地址最后改动的日子：文章看自己，别的看最近改的那篇
    const day = page => own.get(page) ?? now, full = page => `${url}${encodeURI(decodeURI(page))}`
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${site.listed.map(page => `<url><loc>${full(page)}</loc>${day(page) ? `<lastmod>${day(page)}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`
    return {
      ...Object.fromEntries(['sitemap.xml', ...also].map(name => [name, xml])), 'sitemap.txt': `${site.listed.map(full).join('\n')}\n`,
      'robots.txt': `User-agent: *\nAllow: /\n${site.hidden.map(page => `Disallow: ${page}\n`).join('')}\nSitemap: ${url}/sitemap.xml\n`
    }
  }
}
