{ const link = document.currentScript.previousElementSibling.querySelector('a'); link.hidden = !document.cookie.split('; ').includes(link.dataset.owner) }
