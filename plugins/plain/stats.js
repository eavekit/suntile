{ const days = document.currentScript.previousElementSibling.querySelector('[data-first]'); days.textContent = Math.floor((Date.now() + 8 * 36e5 - Date.parse(days.dataset.first)) / 864e5) + 1 }
