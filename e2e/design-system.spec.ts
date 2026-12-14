import { expect, test } from '@playwright/test'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'screenshots')

async function setTheme(page: import('@playwright/test').Page, theme: 'light' | 'dark') {
  await page.goto('/design-system')
  await page.evaluate((t) => {
    localStorage.setItem('ecom.theme', JSON.stringify({ state: { preference: t }, version: 0 }))
  }, theme)
  await page.reload()
  if (theme === 'dark') {
    await expect(page.locator('html')).toHaveClass(/dark/)
  } else {
    await expect(page.locator('html')).not.toHaveClass(/dark/)
  }
}

test.describe('design system screenshots', () => {
  test('desktop light', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await setTheme(page, 'light')
    await page.screenshot({ path: path.join(OUT, 'design-system-desktop-light.png'), fullPage: true })
  })

  test('desktop dark', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await setTheme(page, 'dark')
    await page.screenshot({ path: path.join(OUT, 'design-system-desktop-dark.png'), fullPage: true })
  })

  test('mobile light', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await setTheme(page, 'light')
    await page.screenshot({ path: path.join(OUT, 'design-system-mobile-light.png'), fullPage: true })
  })

  test('mobile dark', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await setTheme(page, 'dark')
    await page.screenshot({ path: path.join(OUT, 'design-system-mobile-dark.png'), fullPage: true })
  })
})
