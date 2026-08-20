const fs = require('fs')
const path = require('path')
const zlib = require('zlib')

function crc32(buf) {
  let crc = 0 ^ (-1)
  for (let i = 0; i < buf.length; i++) {
    crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xFF]
  }
  return (crc ^ (-1)) >>> 0
}

const table = new Uint32Array(256)
for (let i = 0; i < 256; i++) {
  let c = i
  for (let k = 0; k < 8; k++) {
    c = ((c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1))
  }
  table[i] = c
}

function createChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii')
  const lenBuf = Buffer.alloc(4)
  lenBuf.writeUInt32BE(data.length, 0)

  const crcBuf = Buffer.alloc(4)
  const toCrc = Buffer.concat([typeBuf, data])
  crcBuf.writeUInt32BE(crc32(toCrc), 0)

  return Buffer.concat([lenBuf, typeBuf, data, crcBuf])
}

function generatePng(width, height) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

  // IHDR
  const ihdrData = Buffer.alloc(13)
  ihdrData.writeUInt32BE(width, 0)
  ihdrData.writeUInt32BE(height, 4)
  ihdrData[8] = 8 // bit depth
  ihdrData[9] = 6 // color type (RGBA)
  ihdrData[10] = 0 // compression
  ihdrData[11] = 0 // filter
  ihdrData[12] = 0 // interlace
  const ihdrChunk = createChunk('IHDR', ihdrData)

  // Raw image data: scanlines with filter byte 0
  const rowSize = 1 + width * 4
  const rawData = Buffer.alloc(height * rowSize)

  const cx = width / 2
  const cy = height / 2
  const r = width * 0.42

  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowSize
    rawData[rowOffset] = 0 // filter type None
    for (let x = 0; x < width; x++) {
      const pxOffset = rowOffset + 1 + x * 4
      const dx = x - cx
      const dy = y - cy
      const dist = Math.sqrt(dx * dx + dy * dy)

      // Background rounded shape with indigo gradient
      if (dist <= r) {
        // Indigo / Purple #6366f1 to #8b5cf6
        const t = (x + y) / (width + height)
        rawData[pxOffset] = Math.round(99 + (139 - 99) * t) // R
        rawData[pxOffset + 1] = Math.round(102 + (92 - 102) * t) // G
        rawData[pxOffset + 2] = Math.round(241 + (246 - 241) * t) // B
        rawData[pxOffset + 3] = 255 // A

        // Draw inner white icon symbol (lightning / pulse)
        const innerDist = Math.sqrt(dx * dx + dy * dy)
        if (Math.abs(dx * 1.5 - dy) < width * 0.08 && Math.abs(dy) < height * 0.25) {
          rawData[pxOffset] = 255
          rawData[pxOffset + 1] = 255
          rawData[pxOffset + 2] = 255
        }
      } else {
        // Background dark #09090b
        rawData[pxOffset] = 9
        rawData[pxOffset + 1] = 9
        rawData[pxOffset + 2] = 11
        rawData[pxOffset + 3] = 255
      }
    }
  }

  const compressedData = zlib.deflateSync(rawData)
  const idatChunk = createChunk('IDAT', compressedData)
  const iendChunk = createChunk('IEND', Buffer.alloc(0))

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk])
}

const publicDir = path.join(__dirname, 'public')
if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true })

fs.writeFileSync(path.join(publicDir, 'pwa-192x192.png'), generatePng(192, 192))
fs.writeFileSync(path.join(publicDir, 'pwa-512x512.png'), generatePng(512, 512))
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), generatePng(180, 180))
fs.writeFileSync(path.join(publicDir, 'favicon.ico'), generatePng(64, 64))

const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="128" fill="#09090b"/>
  <circle cx="256" cy="256" r="180" fill="url(#grad)"/>
  <path d="M280 140L190 280h70l-30 100 110-150h-70l30-90z" fill="#ffffff"/>
  <defs>
    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#6366f1"/>
      <stop offset="100%" stop-color="#8b5cf6"/>
    </linearGradient>
  </defs>
</svg>`

fs.writeFileSync(path.join(publicDir, 'favicon.svg'), svgIcon)
fs.writeFileSync(path.join(publicDir, 'masked-icon.svg'), svgIcon)

console.log('✅ PWA Icons generated successfully in public/!')
