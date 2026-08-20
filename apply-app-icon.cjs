const fs = require('fs')
const path = require('path')

const sourceImage = 'C:\\Users\\fs015\\.gemini\\antigravity\\brain\\48e862f9-f5f2-4a1d-b743-bd6fa3e5e1eb\\lifeos_app_icon_1787249103127.jpg'

const publicDir = path.join(__dirname, 'public')
const assetsDir = path.join(__dirname, 'src', 'assets')

if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true })
if (!fs.existsSync(assetsDir)) fs.mkdirSync(assetsDir, { recursive: true })

if (fs.existsSync(sourceImage)) {
  fs.copyFileSync(sourceImage, path.join(publicDir, 'app-icon.jpg'))
  fs.copyFileSync(sourceImage, path.join(publicDir, 'pwa-512x512.png'))
  fs.copyFileSync(sourceImage, path.join(publicDir, 'pwa-192x192.png'))
  fs.copyFileSync(sourceImage, path.join(publicDir, 'apple-touch-icon.png'))
  fs.copyFileSync(sourceImage, path.join(publicDir, 'favicon.png'))
  fs.copyFileSync(sourceImage, path.join(publicDir, 'favicon.ico'))
  fs.copyFileSync(sourceImage, path.join(assetsDir, 'app-icon.jpg'))
  console.log('✅ Successfully copied new app icon to public/ and assets/!')
} else {
  console.error('Source image not found:', sourceImage)
}
