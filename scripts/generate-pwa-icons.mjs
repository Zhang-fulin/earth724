// 从 public/icon.png 生成 PWA 所需的各尺寸图标
// 用法：npm run icons
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const src = path.join(root, 'public', 'icon.png')
const outDir = path.join(root, 'public', 'icons')

await mkdir(outDir, { recursive: true })

// 1. 探测主体（地球）圆形的中心与半径，避免图标更新后裁切位置写死
const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true })
let minX = info.width, maxX = -1, minY = info.height, maxY = -1
for (let y = 0; y < info.height; y++) {
  for (let x = 0; x < info.width; x++) {
    const i = (y * info.width + x) * info.channels
    const isBackground = data[i] > 245 && data[i + 1] > 245 && data[i + 2] > 245
    if (!isBackground) {
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
    }
  }
}
if (maxX < 0) throw new Error('未在 icon.png 中找到非白色主体，请检查图标是否为纯白背景')

const cx = (minX + maxX + 1) / 2
const cy = (minY + maxY + 1) / 2
const radius = Math.min(maxX - minX + 1, maxY - minY + 1) / 2 - 1
console.log(`主体圆心 (${cx}, ${cy})，半径 ${radius}px`)

// 2. 圆形透明版：用于 purpose: any（桌面任务栏 / 启动台显示为圆形）
const circleMask = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${info.width}" height="${info.height}">
     <circle cx="${cx}" cy="${cy}" r="${radius}" fill="#fff"/>
   </svg>`
)
const rounded = await sharp(src)
  .composite([{ input: circleMask, blend: 'dest-in' }])
  .png()
  .toBuffer()

// 3. 满铺版：用于 maskable（系统会自行裁切成圆 / 方形等形状）
//    主体直径需落在中心 80% 安全区内，这里等比缩到 76% 居中，四周补白底
const maskSize = info.width
const safe = Math.round(maskSize * 0.76)
const globe = await sharp(src)
  .extract({
    left: Math.round(cx - radius),
    top: Math.round(cy - radius),
    width: Math.round(radius * 2),
    height: Math.round(radius * 2),
  })
  .resize(safe, safe, { fit: 'contain', background: '#ffffff' })
  .png()
  .toBuffer()
const maskable = await sharp({
  create: { width: maskSize, height: maskSize, channels: 4, background: '#ffffff' },
})
  .composite([{ input: globe, gravity: 'center' }])
  .png()
  .toBuffer()

const jobs = [
  { name: 'icon-192.png', buf: rounded, size: 192 },
  { name: 'icon-512.png', buf: rounded, size: 512 },
  { name: 'icon-maskable-512.png', buf: maskable, size: 512 },
  { name: 'icon-maskable-192.png', buf: maskable, size: 192 },
  // iOS 不支持透明图标，统一用白底满铺
  { name: 'apple-touch-icon.png', buf: maskable, size: 180 },
]

for (const job of jobs) {
  const out = path.join(outDir, job.name)
  await sharp(job.buf).resize(job.size, job.size).png({ compressionLevel: 9 }).toFile(out)
  console.log(`生成 ${path.relative(root, out)}  ${job.size}x${job.size}`)
}
