import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'

const icons = JSON.parse(readFileSync('scripts/icons.json', 'utf8'))
const browser = await chromium.launch()
const page = await browser.newPage()

// Render each icon body alone in a 40x40 user-unit viewBox at 640px
// (16px per unit) so we can measure the artwork's native-unit bounds.
const results = await page.evaluate(async (icons) => {
  const VIEW = 80
  const PX = 1280
  const SCALE = PX / VIEW
  const out = {}
  for (const [name, icon] of Object.entries(icons)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW} ${VIEW}" width="${PX}" height="${PX}">${icon.body}</svg>`
    const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
    const img = new Image()
    try {
      await new Promise((res, rej) => {
        img.onload = res
        img.onerror = rej
        img.src = url
      })
    } catch {
      out[name] = { error: true }
      continue
    }
    const canvas = document.createElement('canvas')
    canvas.width = PX
    canvas.height = PX
    const ctx = canvas.getContext('2d')
    ctx.drawImage(img, 0, 0, PX, PX)
    const data = ctx.getImageData(0, 0, PX, PX).data
    let minX = PX, minY = PX, maxX = -1, maxY = -1
    for (let y = 0; y < PX; y += 2) {
      for (let x = 0; x < PX; x += 2) {
        if (data[(y * PX + x) * 4 + 3] > 16) {
          if (x < minX) minX = x
          if (x > maxX) maxX = x
          if (y < minY) minY = y
          if (y > maxY) maxY = y
        }
      }
    }
    out[name] = {
      minX: +(minX / SCALE).toFixed(2),
      minY: +(minY / SCALE).toFixed(2),
      maxX: +(maxX / SCALE).toFixed(2),
      maxY: +(maxY / SCALE).toFixed(2),
    }
  }
  return out
}, icons)

await browser.close()
writeFileSync('scripts/icon-bounds.json', JSON.stringify(results, null, 1))
const bad = Object.entries(results).filter(([, b]) => b.error)
console.log('measured', Object.keys(results).length, 'errors', bad.length)
