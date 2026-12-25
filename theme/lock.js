// 加密文章：输对密码，在浏览器里解开
document.querySelector('.lock').addEventListener('submit', async event => {
  event.preventDefault()
  const form = event.target, say = form.querySelector('output'), { turns, salt, iv, body } = JSON.parse(document.getElementById('sealed').textContent)
  const bytes = text => Uint8Array.from(atob(text), c => c.charCodeAt())
  try {
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(salt), iterations: turns }, await crypto.subtle.importKey('raw', new TextEncoder().encode(form.querySelector('input').value), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['decrypt'])
    document.getElementById('main').innerHTML = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(iv) }, key, bytes(body)))).main
  } catch { say.textContent = crypto.subtle ? '密码不对' : '要用 https 打开才能解密' }
})
