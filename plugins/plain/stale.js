{
  const note = document.currentScript.previousElementSibling, gap = Math.floor((Date.now() - Date.parse(`${note.dataset.updated}T00:00+08:00`)) / 864e5)
  if (gap > note.dataset.days) { note.querySelector('b').textContent = gap < 60 ? `${gap} 天` : gap < 365 ? `${Math.floor(gap / 30)} 个月` : `${Math.floor(gap / 365)} 年`; note.hidden = false }
}
