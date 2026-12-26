{
  const button = document.currentScript.previousElementSibling, prose = document.querySelector('.prose')
  let quote = ''
  // 按下按钮时浏览器会取消选中，所以在按下的那一刻就记
  const pick = () => { const now = getSelection(); quote = now.rangeCount && prose.contains(now.getRangeAt(0).commonAncestorContainer) ? now.toString().replace(/\s+/g, ' ').trim() : '' }
  button.addEventListener('pointerdown', pick)
  button.addEventListener('click', event => {
    const field = document.querySelector('#comments textarea')
    if (!field) return
    if (!event.detail) pick()
    const line = quote && `> ${quote.length > 120 ? `${quote.slice(0, 120)}…` : quote}\n\n`
    // 已经写了的留着，放不下就不带引用
    const next = `${field.value.trim() && `${field.value.trimEnd()}\n\n`}${line}`
    if (line && !field.value.includes(line) && !(field.maxLength > 0 && next.length > field.maxLength)) field.value = next
    field.placeholder = '请描述需要更正的内容'; field.scrollIntoView({ block: 'center' }); field.focus({ preventScroll: true }); field.setSelectionRange(field.value.length, field.value.length)
  })
}
