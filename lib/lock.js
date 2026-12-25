// 加密文章：把排好的那一页用密码锁成一段密文。网页里只有密文，没有原文和密码
const TURNS = 600_000
const encode = text => new TextEncoder().encode(text), base64 = bytes => Buffer.from(bytes).toString('base64')

export const seal = async (post, page) => {
  const { password } = post.secret, text = String(page)
  const inside = { main: text.match(/<main id="main">([\s\S]*)<\/main>/)[1], rail: text.match(/<div class="rail"[\s\S]*?<\/div>/)?.[0] ?? '' }
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: TURNS }, await crypto.subtle.importKey('raw', encode(password), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt'])
  const body = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encode(JSON.stringify(inside)))
  if (password.length < 8) console.warn(`${post.url} 的密码只有 ${password.length} 位，几分钟就能试出来，建议换成 8 位以上`)
  return { turns: TURNS, salt: base64(salt), iv: base64(iv), body: base64(body) }
}

const decode = text => Buffer.from(text, 'base64')
export const unseal = async ({ turns, salt, iv, body }, password) => {
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: decode(salt), iterations: turns }, await crypto.subtle.importKey('raw', encode(password), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['decrypt'])
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: decode(iv) }, key, decode(body)))
}
