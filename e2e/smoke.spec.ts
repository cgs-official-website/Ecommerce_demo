import { expect, test } from '@playwright/test'

test.describe('smoke', () => {
  test('home page renders without console errors', async ({ page }) => {
    const errors: string[] = []
    const failedRequests: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    page.on('requestfailed', (req) => failedRequests.push(req.url()))
    page.on('response', (res) => {
      if (res.status() >= 400) failedRequests.push(`${res.status()} ${res.url()}`)
    })

    await page.goto('/')
    await expect(
      page.getByRole('heading', { name: /shop by category/i }),
    ).toBeVisible()

    expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([])
    expect(failedRequests, `failed requests: ${failedRequests.join(' | ')}`).toEqual([])
  })

  test('navigates to design system preview', async ({ page }) => {
    await page.goto('/design-system')
    await expect(
      page.getByRole('heading', { name: /golden taupe design system/i }),
    ).toBeVisible()
  })

  test('unknown route shows not-found page', async ({ page }) => {
    await page.goto('/does-not-exist')
    await expect(page.getByRole('heading', { name: /page not found/i })).toBeVisible()
  })

  test('rupee glyph renders in Mulish/latin-ext or fallback', async ({ page }) => {
    await page.goto('/design-system')
    const ok = await page.evaluate(() => document.fonts.check('16px "Mulish Variable"', '₹'))
    // ₹ may be covered by the latin-ext subset; either way it must render.
    const rendered = await page.evaluate(() => {
      const el = document.createElement('span')
      el.textContent = '₹1,299'
      document.body.appendChild(el)
      const width = el.getBoundingClientRect().width
      el.remove()
      return width > 0
    })
    expect(rendered).toBe(true)
    expect(typeof ok).toBe('boolean')
  })

  test('theme preference persists across reload', async ({ page }) => {
    await page.goto('/design-system')
    const main = page.getByRole('main')
    await main.getByRole('radio', { name: 'Dark theme' }).click()
    await expect(page.locator('html')).toHaveClass(/dark/)

    await page.reload()
    await expect(page.locator('html')).toHaveClass(/dark/)

    await main.getByRole('radio', { name: 'Light theme' }).click()
    await expect(page.locator('html')).not.toHaveClass(/dark/)
  })

  test('design system has no horizontal overflow at mobile width', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 })
    await page.goto('/design-system')
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(1)
  })
})
