// 每篇文章另有一份 Markdown 原文，llms.txt 是它们的目录
export default {
  name: 'markdown', title: 'Markdown 原文', protocol: '0.1',
  files(site) {
    const { url, title, description = '' } = site.config, projects = site.projects ?? []
    const one = p => `# ${p.title}\n\n${url}${p.url}\n${p.date}${p.edited ? `，更新于 ${p.updated}` : ''}\n\n${p.source.replace(/\]\(\//g, `](${url}/`)}\n`
    return {
      ...Object.fromEntries(site.open.map(p => [`posts/${p.id}/index.md`, one(p)])),
      'llms.txt': `# ${title}

> ${site.single.about?.description ?? ''}${description}
${projects.length ? `
## 项目

${projects.map(p => `- [${p.full}](${p.url?.startsWith('/') ? url : ''}${p.url}): ${p.tagline}。${p.detail}`).join('\n')}
` : ''}
## 文章

${site.open.map(p => `- [${p.title}](${url}${p.url}index.md): ${p.date}${p.summary ? `，${p.summary}` : ''}`).join('\n')}
`
    }
  }
}
