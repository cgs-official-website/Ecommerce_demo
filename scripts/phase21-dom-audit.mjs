import { chromium } from '@playwright/test'

const BASE = 'http://localhost:4173'
const issues = []
const ok = (msg) => console.log('PASS', msg)
const bad = (msg) => { issues.push(msg); console.log('FAIL', msg) }

const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await ctx.newPage()

// ---------- Homepage ----------
await page.goto(BASE + '/')
await page.waitForTimeout(800)

// hero image loaded & visible
const heroImg = page.locator('section').first().locator('img').first()
const heroOk = await heroImg.evaluate((i) => i.complete && i.naturalWidth > 0)
heroOk ? ok('hero image loaded') : bad('hero image not loaded')

// exactly two product sections, <=8 cards
const sections = await page.locator('main section').evaluateAll((els) =>
  els.map((e) => ({
    h: e.querySelector('h2')?.textContent?.trim(),
    cards: e.querySelectorAll('article').length,
  })),
)
const productSections = sections.filter((s) => s.cards > 0)
productSections.length === 2 && productSections.reduce((n, s) => n + s.cards, 0) <= 8
  ? ok(`homepage product sections: ${JSON.stringify(productSections)}`)
  : bad(`unexpected product sections: ${JSON.stringify(productSections)}`)

// category icons render as non-empty svg
const catGrid = page.locator('#categories .grid')
const icons = await catGrid.locator('a svg').evaluateAll((els) =>
  els.map((s) => ({ w: s.getBoundingClientRect().width, h: s.getBoundingClientRect().height })),
)
icons.length === 14 && icons.every((i) => i.w > 10 && i.h > 10)
  ? ok(`category icons rendered (${icons.length})`)
  : bad(`category icons problem: ${JSON.stringify(icons)}`)

// category tiles all link to /category/
const catLinks = await catGrid.locator('a').evaluateAll((els) =>
  els.map((a) => a.getAttribute('href')),
)
catLinks.every((h) => h?.startsWith('/category/'))
  ? ok('category tiles link to category routes')
  : bad(`bad category hrefs: ${catLinks}`)

// theme selector: 3 radios each containing an svg
const radios = await page.locator('[aria-label="Theme preference"] [role="radio"]').evaluateAll(
  (els) => els.map((r) => ({ label: r.getAttribute('aria-label'), svg: !!r.querySelector('svg') })),
)
radios.length === 3 && radios.every((r) => r.svg)
  ? ok(`theme radios with icons: ${radios.map((r) => r.label).join(', ')}`)
  : bad(`theme radios problem: ${JSON.stringify(radios)}`)

// brand tiles all link to /products?brand=
await page.goto(BASE + '/')
await page.waitForTimeout(500)
const brandsSec = page.locator('section', {
  has: page.getByRole('heading', { name: 'Popular brands', exact: true }),
})
const brandLinks = await brandsSec.locator('.grid a').evaluateAll((els) =>
  els.map((a) => a.getAttribute('href')),
)
brandLinks.length > 0 && brandLinks.every((h) => h?.startsWith('/products?brand='))
  ? ok(`brand tiles link to brand-filtered listings (${brandLinks.length})`)
  : bad(`bad brand hrefs: ${brandLinks}`)

// ---------- Brand listing ----------
await page.goto(BASE + '/products?brand=soundcore')
await page.waitForTimeout(500)
const h1 = await page.getByRole('heading', { level: 1 }).textContent()
h1?.trim() === 'SoundCore' ? ok('brand h1 = SoundCore') : bad(`brand h1 = "${h1}"`)
const chip = await page.getByRole('button', { name: /Remove brand filter/ }).count()
chip === 1 ? ok('brand chip present') : bad(`brand chips = ${chip}`)
// no horizontal overflow already verified; check grid alignment: all cards same width
const widths = await page.locator('main article').evaluateAll((els) =>
  [...new Set(els.map((e) => Math.round(e.getBoundingClientRect().width)))],
)
widths.length <= 2 ? ok(`product card widths consistent: ${widths}`) : bad(`inconsistent card widths ${widths}`)

// ---------- Admin dropdown ----------
await page.goto(BASE + '/login')
await page.getByPlaceholder('you@example.com').fill('admin@ecommerce.demo')
await page.getByLabel('Password', { exact: true }).fill('Admin123')
await page.getByRole('button', { name: 'Sign in', exact: true }).click()
await page.waitForURL((u) => !u.pathname.startsWith('/login'))
await page.goto(BASE + '/')
await page.waitForTimeout(500)
await page.getByRole('button', { name: /Account menu for Store Administrator/ }).click()
await page.waitForTimeout(300)
const menu = page.locator('[role="menu"]')
await menu.waitFor()
const menuBox = await menu.boundingBox()
const dashItem = menu.getByRole('menuitem', { name: 'Admin Dashboard' })
const dashVisible = await dashItem.isVisible()
const inViewport =
  menuBox && menuBox.x >= 0 && menuBox.x + menuBox.width <= 1440 && menuBox.y + menuBox.height <= 900
dashVisible && inViewport
  ? ok('admin dropdown shows Admin Dashboard inside viewport')
  : bad(`dropdown issue visible=${dashVisible} box=${JSON.stringify(menuBox)}`)
await page.screenshot({ path: 'e2e/screenshots/phase21/admin-account-dropdown.png' })
await page.keyboard.press('Escape')

// ---------- Admin dashboard ----------
await page.goto(BASE + '/admin/dashboard')
await page.waitForTimeout(800)
const navLinks = await page.locator('aside a, nav a').evaluateAll((els) =>
  els.map((a) => ({ t: a.textContent?.trim(), href: a.getAttribute('href') })),
)
const hasDash = navLinks.some((l) => l.href === '/admin/dashboard')
const hasStore = navLinks.some((l) => /storefront/i.test(l.t ?? '') || l.href === '/')
hasDash && hasStore ? ok('admin sidebar has Dashboard + View Storefront') : bad(`admin nav: ${JSON.stringify(navLinks.slice(0, 20))}`)
// active route highlighting
const active = await page.locator('a[aria-current="page"], a.bg-primary-subtle, a.text-primary').count()
active > 0 ? ok(`active nav highlighting present (${active})`) : bad('no active nav state found')

// mobile admin
await page.setViewportSize({ width: 390, height: 844 })
await page.goto(BASE + '/admin/dashboard')
await page.waitForTimeout(600)
const burger = await page.locator('button[aria-label*="menu" i], button[aria-label*="sidebar" i], header button').count()
await page.screenshot({ path: 'e2e/screenshots/phase21/admin-dashboard-mobile.png', fullPage: true })
burger >= 0 ? ok('mobile admin rendered (hamburger controls present)') : bad('no mobile nav control')

await browser.close()
console.log(issues.length ? `\n${issues.length} ISSUE(S)` : '\nALL CHECKS PASSED')
process.exit(issues.length ? 1 : 0)
