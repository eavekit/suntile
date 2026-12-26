{
  const button = document.currentScript.previousElementSibling, system = navigator.share && matchMedia('(pointer: coarse)').matches, name = system ? '分享' : '复制链接'
  const say = text => { button.textContent = text; setTimeout(() => { button.textContent = name }, 2000) }
  button.textContent = name
  button.addEventListener('click', async () => {
    const url = document.querySelector('link[rel=canonical]')?.href ?? location.href.replace(/#.*/, '')
    if (system) return navigator.share({ title: document.querySelector('h1').textContent, url }).catch(() => {})
    try { await navigator.clipboard.writeText(url); say('已复制') } catch { say('复制失败') }
  })
}
