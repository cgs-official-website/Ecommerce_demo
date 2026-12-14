import { chromium } from '@playwright/test'
import { readFileSync, mkdirSync } from 'node:fs'

const BASE = 'http://localhost:4173'
const OUT = 'e2e/screenshots/phase22'
mkdirSync(OUT, { recursive: true })
const icons = JSON.parse(readFileSync('scripts/icons.json', 'utf8'))

const CATEGORIES = [
  ['Electronics', 'monitor'], ['Mobiles', 'mobile'], ['Computers', 'laptop'],
  ["Men's Fashion", 'tShirt'], ["Women's Fashion", 'dress'], ['Footwear', 'shoe'],
  ['Home & Living', 'home'], ['Furniture', 'sofa'], ['Grocery', 'basketShopping3'],
  ['Beauty & Care', 'brush2'], ['Sports & Fitness', 'dumbbell'], ['Accessories', 'watchBeat1'],
  ['Books & Stationery', 'notebook1'], ['Toys & Kids', 'gamePadModern1'],
]

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const results = { iconChecks: [], shots: [] }

// ---------- Contact sheet: all 14 category icons enlarged, light + dark ----------
const cells = CATEGORIES.map(([label, name]) => {
  const ic = icons[name]
  const vb = `0 0 ${ic.width} ${ic.height}`
  return `<div class="cell"><svg viewBox="${vb}" width="96" height="96">${ic.body}</svg><span>${label}</span></div>`
}).join('')
const sheet = `<!doctype html><html><head><style>
  body{margin:0;font-family:system-ui;background:#fff;color:#111}
  .grid{display:grid;grid-template-columns:repeat(7,1fr);gap:16px;padding:24px}
  .cell{display:flex;flex-direction:column;align-items:center;gap:8px;padding:16px;border:1px solid #ddd;border-radius:12px}
  svg{color:#b8860b}
  span{font-size:13px;font-weight:600}
  .dark{background:#141414;color:#eee}.dark .cell{border-color:#333}.dark svg{color:#e8b64c}
  </style></head><body>
  <div class="grid">${cells}</div>
  <div class="grid dark">${cells}</div>
  </body></html>`
await page.setContent(sheet)
await page.waitForTimeout(300)
await page.screenshot({ path: `${OUT}/category-icon-contact-sheet.png`, fullPage: true })
results.shots.push('category-icon-contact-sheet')

// ---------- Per-icon pixel verification (artwork vs viewBox) ----------
const iconReport = await page.evaluate(async ({ icons, cats }) => {
  const out = []
  for (const [label, name] of cats) {
    const icon = icons[name]
    const w = icon.width, h = icon.height
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="256" height="256">${icon.body}</svg>`
    const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
    const img = new Image()
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url })
    const c = document.createElement('canvas'); c.width = 256; c.height = 256
    const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, 256, 256)
    const d = ctx.getImageData(0, 0, 256, 256).data
    let minX = 256, minY = 256, maxX = -1, maxY = -1, n = 0
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
      if (d[(y * 256 + x) * 4 + 3] > 16) {
        n++; if (x < minX) minX = x; if (x > maxX) maxX = x
        if (y < minY) minY = y; if (y > maxY) maxY = y
      }
    }
    const clipped = minX <= 1 || minY <= 1 || maxX >= 254 || maxY >= 254
    const coverage = +(((maxX - minX) * (maxY - minY)) / (256 * 256)).toFixed(3)
    out.push({ label, name, dims: `${w}x${h}`, clipped, coverage, ink: n })
  }
  return out
}, { icons, cats: CATEGORIES })
results.iconChecks = iconReport

// ---------- Live app screenshots ----------
await page.goto(BASE + '/')
await page.waitForTimeout(800)

// category grid section, light
const cat = page.locator('#categories')
await cat.scrollIntoViewIfNeeded()
await page.waitForTimeout(400)
await cat.screenshot({ path: `${OUT}/home-category-grid-light.png` })
results.shots.push('home-category-grid-light')

// dark mode grid
await page.evaluate(() => document.querySelector('[aria-label="Dark theme"]')?.click())
await page.waitForTimeout(400)
await cat.screenshot({ path: `${OUT}/home-category-grid-dark.png` })
results.shots.push('home-category-grid-dark')
await page.evaluate(() => document.querySelector('[aria-label="Light theme"]')?.click())

// individual enlarged icons: screenshot each tile's icon at 4x via CSS zoom
for (const [label, name] of CATEGORIES) {
  const tile = page.locator(`#categories a:has-text("${label}")`).first()
  const iconEl = tile.locator('span svg').first()
  await iconEl.evaluate((el) => { el.style.width = '176px'; el.style.height = '176px' })
  await tile.screenshot({ path: `${OUT}/icon-${name}.png` })
  await iconEl.evaluate((el) => { el.style.width = ''; el.style.height = '' })
}
results.shots.push('icon-*.png (14 enlarged)')

// categories dropdown (desktop nav)
await page.locator('header nav button[aria-haspopup="menu"]').click()
await page.waitForTimeout(400)
await page.screenshot({ path: `${OUT}/categories-dropdown.png` })
results.shots.push('categories-dropdown')
await page.keyboard.press('Escape')

// mobile category drawer
await page.setViewportSize({ width: 390, height: 844 })
await page.goto(BASE + '/')
await page.waitForTimeout(600)
await page.locator('button:visible', { hasText: 'Categories' }).first().click()
await page.waitForTimeout(400)
await page.screenshot({ path: `${OUT}/mobile-category-drawer.png` })
results.shots.push('mobile-category-drawer')
await page.keyboard.press('Escape')

// theme selector close-up (mobile header)
const theme = page.locator('[aria-label="Theme preference"]')
await theme.scrollIntoViewIfNeeded()
await theme.screenshot({ path: `${OUT}/theme-selector-mobile.png` })
results.shots.push('theme-selector-mobile')

// verify theme icons have proper viewBox in DOM
const themeSvgs = await page.locator('[aria-label="Theme preference"] [role="radio"] svg').evaluateAll(
  (els) => els.map((s) => s.getAttribute('viewBox')),
)
results.themeViewBoxes = themeSvgs

// admin login → sidebar + categories admin page
await page.setViewportSize({ width: 1440, height: 900 })
await page.goto(BASE + '/login')
await page.getByPlaceholder('you@example.com').fill('admin@ecommerce.demo')
await page.getByLabel('Password', { exact: true }).fill('Admin123')
await page.getByRole('button', { name: 'Sign in', exact: true }).click()
await page.waitForURL((u) => !u.pathname.startsWith('/login'))
await page.goto(BASE + '/admin/dashboard')
await page.waitForTimeout(700)
await page.locator('aside, nav').first().screenshot({ path: `${OUT}/admin-sidebar.png` })
results.shots.push('admin-sidebar')
await page.goto(BASE + '/admin/categories')
await page.waitForTimeout(700)
await page.screenshot({ path: `${OUT}/admin-categories.png`, fullPage: true })
results.shots.push('admin-categories')

// in-app svg viewBox audit for all category tiles + a sample of UI icons
await page.goto(BASE + '/')
await page.waitForTimeout(600)
const viewBoxes = await page.locator('#categories a svg').evaluateAll((els) =>
  els.map((s) => s.getAttribute('viewBox')),
)
results.categoryViewBoxes = [...new Set(viewBoxes)]

await browser.close()
console.log(JSON.stringify(results, null, 2))
