// 图片：量尺寸，另存一份小的
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

// 内容的短码，内容变了它就变
export const code = data => crypto.createHash('sha1').update(data).digest('hex').slice(0, 8)

// 截图多半能压到原来的五分之一。结果按图片内容记在 .cache 里，下次不用再压；没小多少的返回空
export const shrink = async (file, cache) => {
  const data = fs.readFileSync(file), saved = path.join(cache, `${crypto.createHash('sha1').update(data).digest('hex')}.webp`)
  if (!fs.existsSync(saved)) {
    // 照片和截图适合有损，二维码和动图适合无损，留小的那份
    const ways = [{ lossless: true, effort: 2 }, ...(file.endsWith('.gif') ? [] : [{ quality: 90 }])]
    const tries = await Promise.all(ways.map(way => sharp(data, { animated: true }).webp(way).toBuffer()))
    fs.mkdirSync(cache, { recursive: true }); fs.writeFileSync(saved, tries.sort((a, b) => a.length - b.length)[0])
  }
  const small = fs.readFileSync(saved)
  return small.length < data.length * .8 ? small : null
}

// 给 img 写上宽高，页面加载时不会跳动

const cache = new Map()
export const imageSize = file => {
  if (cache.has(file)) return cache.get(file)
  let size = null
  try {
    const b = fs.readFileSync(file)
    if (b.readUInt32BE(0) === 0x89504e47) size = [b.readUInt32BE(16), b.readUInt32BE(20)]
    else if (b.toString('latin1', 0, 3) === 'GIF') size = [b.readUInt16LE(6), b.readUInt16LE(8)]
    else if (b.toString('latin1', 8, 12) === 'WEBP') {
      const kind = b.toString('latin1', 12, 16)
      if (kind === 'VP8X') size = [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]
      else if (kind === 'VP8 ') size = [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]
      else { const n = b.readUInt32LE(21); size = [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1] }
    } else if (b.readUInt16BE(0) === 0xffd8) {
      for (let i = 2; i < b.length && !size; i += 2 + b.readUInt16BE(i + 2)) if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(b[i + 1])) size = [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]
    }
  } catch {}
  cache.set(file, size)
  return size
}
