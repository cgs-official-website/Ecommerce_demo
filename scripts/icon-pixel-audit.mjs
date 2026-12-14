import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'

const icons = JSON.parse(readFileSync('scripts/icons.json', 'utf8'))
const browser = await chromium.launch()
const page = await browser.newPage()

const results = await page.evaluate(async (icons) => {
  const names = Object.keys(icons)
  const out = []
  const SIZE = 128
  for (const name of names) {
    const icon = icons[name]
    const w = icon.width ?? 24
    const h = icon.height ?? 24
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${SIZE}" height="${SIZE}">${icon.body}</svg>`
    const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
    const img = new Image()
    await new Promise((res, rej) => {
      img.onload = res
      img.onerror = rej
      img.src = url
    })
    const canvas = document.createElement('canvas')
    canvas.width = SIZE
    canvas.height = SIZE
    const ctx = canvas.getContext('2d')
    ctx.drawImage(img, 0, 0, SIZE, SIZE)
    const data = ctx.getImageData(0, 0, SIZE, SIZE).data
    let minX = SIZE, minY = SIZE, maxX = -1, maxY = -1, count = 0
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        if (data[(y * SIZE + x) * 4 + 3] > 16) {
          count++
          if (x < minX) minX = x
          if (x > maxX) maxX = x
          if (y < minY) minY = y
          if (y > maxY) maxY = y
        }
      }
    }
    // ink touching outermost 2px ring => likely clipped by viewBox
    const edge =
      minX <= 1 || minY <= 1 || maxX >= SIZE - 2 || maxY >= SIZE - 2
    out.push({
      name,
      w,
      h,
      ink: count,
      bbox: [minX, minY, maxX, maxY],
      edgeTouch: edge,
      fillRatio: +(count / (SIZE * SIZE)).toFixed(3),
    })
  }
  return out
}, icons)

await browser.close()
writeFileSync('scripts/icon-audit.json', JSON.stringify(results, null, 1))
const edge = results.filter((r) => r.edgeTouch)
const empty = results.filter((r) => r.ink === 0)
console.log('icons:', results.length)
console.log('edge-touching (possible clip):', edge.map((r) => r.name).join(', ') || 'none')
console.log('empty:', empty.map((r) => r.name).join(', ') || 'none')
const heavy = results.filter((r) => r.fillRatio > 0.75)
console.log('very heavy fill (>75%):', heavy.map((r) => `${r.name}:${r.fillRatio}`).join(', ') || 'none')
