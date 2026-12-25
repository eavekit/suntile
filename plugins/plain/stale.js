{
  const note = document.currentScript.previousElementSibling, { updated, days, zone } = note.dataset, gap = (Date.parse(new Date().toLocaleDateString('sv', { timeZone: zone })) - Date.parse(updated)) / 864e5
  if (gap > days) { note.querySelector('b').textContent = gap < 60 ? `${gap} 天` : gap < 365 ? `${Math.floor(gap / 30)} 个月` : `${Math.floor(gap / 365)} 年`; note.hidden = false }
}
