import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'

const BASE = 'http://localhost:4173'
const OUT = 'e2e/screenshots/phase21'
mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch()
const results = { overflow: [], shots: [] }

async function shot(page, name, opts = {}) {
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: !!opts.full })
  results.shots.push(name)
}

async function overflowCheck(page, label) {
  const res = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    cw: document.documentElement.clientWidth,
  }))
  if (res.sw > res.cw + 1) results.overflow.push(`${label}: ${res.sw} > ${res.cw}`)
}

const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await ctx.newPage()

// Homepage — desktop light
await page.goto(BASE + '/')
await page.waitForTimeout(800)
await shot(page, 'home-desktop-light', { full: true })
await overflowCheck(page, 'home@1440')

// Homepage — dark
await page.evaluate(() => {
  const b = document.querySelector('[aria-label="Dark theme"]')
  b?.click()
})
await page.waitForTimeout(400)
await shot(page, 'home-desktop-dark', { full: true })
await page.evaluate(() => document.querySelector('[aria-label="Light theme"]')?.click())
await page.waitForTimeout(300)

// Category icons close-up (Shop by category section)
const catSection = page.locator('#categories')
await catSection.scrollIntoViewIfNeeded()
await page.waitForTimeout(400)
await catSection.screenshot({ path: `${OUT}/category-icons.png` })
results.shots.push('category-icons')

// Theme selector close-up
const theme = page.locator('[aria-label="Theme preference"]')
await theme.scrollIntoViewIfNeeded()
await theme.screenshot({ path: `${OUT}/theme-selector.png` })
results.shots.push('theme-selector')

// Brand-filtered listing
await page.goto(BASE + '/products?brand=soundcore')
await page.waitForTimeout(600)
await shot(page, 'products-brand-soundcore', { full: true })
await overflowCheck(page, 'brand@1440')

// Category-filtered listing
await page.goto(BASE + '/category/electronics')
await page.waitForTimeout(600)
await shot(page, 'products-category-electronics', { full: true })
await overflowCheck(page, 'category@1440')

// Combined filters
await page.goto(BASE + '/category/electronics?brand=soundcore')
await page.waitForTimeout(600)
await shot(page, 'products-category-brand-combined', { full: true })
await overflowCheck(page, 'combined@1440')

// Filter panel close-up (desktop aside)
await page.locator('aside').first().screenshot({ path: `${OUT}/filter-panel.png` })
results.shots.push('filter-panel')

// Admin login → storefront account dropdown
await page.goto(BASE + '/login')
await page.getByPlaceholder('you@example.com').fill('admin@ecommerce.demo')
await page.getByLabel('Password', { exact: true }).fill('Admin123')
await page.getByRole('button', { name: 'Sign in', exact: true }).click()
await page.waitForURL((u) => !u.pathname.startsWith('/login'))
await page.goto(BASE + '/')
await page.waitForTimeout(500)
await page.getByRole('button', { name: /Account menu for Store Administrator/ }).click()
await page.waitForTimeout(400)
await shot(page, 'admin-account-dropdown')
results.shots.push('admin-account-dropdown(open)')
await page.keyboard.press('Escape')

// Admin dashboard desktop
await page.goto(BASE + '/admin/dashboard')
await page.waitForTimeout(700)
await shot(page, 'admin-dashboard-desktop', { full: true })
await overflowCheck(page, 'admin-dashboard@1440')

// View Storefront link presence in admin sidebar
const sfLink = await page.getByRole('link', { name: /View Storefront|Storefront/i }).count()
results.adminViewStorefrontLinks = sfLink

// Mobile homepage
await page.setViewportSize({ width: 390, height: 844 })
await page.goto(BASE + '/')
await page.waitForTimeout(700)
await shot(page, 'home-mobile', { full: true })
await overflowCheck(page, 'home@390')

// Mobile brand listing
await page.goto(BASE + '/products?brand=soundcore')
await page.waitForTimeout(600)
await overflowCheck(page, 'brand@390')

// Mobile admin dashboard
await page.goto(BASE + '/admin/dashboard')
await page.waitForTimeout(700)
await shot(page, 'admin-dashboard-mobile', { full: true })
await overflowCheck(page, 'admin-dashboard@390')

// Overflow sweep: key pages at required widths
const widths = [320, 390, 768, 1024, 1440, 1920]
const pages = ['/', '/products', '/products?brand=soundcore', '/category/electronics', '/category/furniture?brand=soundcore', '/cart', '/account', '/admin/dashboard', '/admin/products', '/admin/orders', '/admin/settings']
for (const w of widths) {
  await page.setViewportSize({ width: w, height: 900 })
  for (const p of pages) {
    await page.goto(BASE + p)
    await page.waitForTimeout(350)
    await overflowCheck(page, `${p}@${w}`)
  }
}

await browser.close()
console.log(JSON.stringify(results, null, 2))
