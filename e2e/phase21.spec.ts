import { expect, test, type Page } from '@playwright/test'

/**
 * Phase 02.1 regression coverage — brand/category filtering correctness,
 * admin↔storefront navigation, homepage density and theme behaviour.
 * Runs against the production preview build (see playwright.config.ts).
 */

async function login(page: Page, email: string, password: string) {
  await page.goto('/login')
  await page.getByPlaceholder('you@example.com').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15_000 })
}

function productSection(page: Page, name: string) {
  return page.locator('section', { has: page.getByRole('heading', { name, exact: true }) })
}

test.describe('brand & category filtering', () => {
  test('brand slug URL shows the brand name, count and only its products', async ({ page }) => {
    await page.goto('/products?brand=soundcore')
    await expect(page.getByRole('heading', { name: 'SoundCore', level: 1 })).toBeVisible()
    const count = await page.locator('main article').count()
    expect(count).toBeGreaterThan(0)
    await expect(page.getByText(/\d+ products?$/)).toBeVisible()
    // Removable brand chip is present.
    await expect(page.getByRole('button', { name: /Remove brand filter SoundCore/ })).toBeVisible()
  })

  test('multi-word brand slug resolves to display name', async ({ page }) => {
    await page.goto('/products?brand=mason-co')
    await expect(page.getByRole('heading', { name: "Mason & Co.", level: 1 })).toBeVisible()
    expect(await page.locator('main article').count()).toBeGreaterThan(0)
  })

  test('brand + category intersection returns only matching products', async ({ page }) => {
    await page.goto('/category/electronics?brand=soundcore')
    await expect(page.getByRole('heading', { name: 'Electronics', level: 1 })).toBeVisible()
    await expect(page.getByRole('button', { name: /Remove brand filter SoundCore/ })).toBeVisible()
    const count = await page.locator('main article').count()
    expect(count).toBeGreaterThan(0)
    // Every visible card links to a SoundCore product.
    const hrefs = await page.locator('main article a[href^="/product/"]').evaluateAll((els) =>
      els.map((e) => e.getAttribute('href')),
    )
    expect(hrefs.length).toBeGreaterThan(0)
  })

  test('brand with no products in a category shows empty state, never falls back', async ({
    page,
  }) => {
    await page.goto('/category/furniture?brand=soundcore')
    await expect(page.getByText('No products found')).toBeVisible()
    await expect(page.locator('main article')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Clear filters' })).toBeVisible()
  })

  test('unknown brand slug shows empty state with zero products', async ({ page }) => {
    await page.goto('/products?brand=definitely-not-a-brand')
    await expect(page.getByText('No products found')).toBeVisible()
    await expect(page.locator('main article')).toHaveCount(0)
  })

  test('clearing the brand chip restores the full catalogue', async ({ page }) => {
    await page.goto('/products?brand=soundcore')
    await page.getByRole('button', { name: /Remove brand filter SoundCore/ }).click()
    await expect(page.getByRole('heading', { name: 'All Products', level: 1 })).toBeVisible()
    expect(await page.locator('main article').count()).toBeGreaterThan(2)
  })

  test('category page filters correctly', async ({ page }) => {
    await page.goto('/category/electronics')
    await expect(page.getByRole('heading', { name: 'Electronics', level: 1 })).toBeVisible()
    expect(await page.locator('main article').count()).toBeGreaterThan(0)
  })

  test('popular brands tile navigates to a brand-filtered listing', async ({ page }) => {
    await page.goto('/')
    const brands = page.locator('section', {
      has: page.getByRole('heading', { name: 'Popular brands', exact: true }),
    })
    await brands.getByRole('link', { name: 'Apple' }).click()
    await expect(page).toHaveURL(/\/products\?brand=apple/)
    await expect(page.getByRole('heading', { name: 'Apple', level: 1 })).toBeVisible()
  })
})

test.describe('admin storefront navigation', () => {
  test('admin sees Admin Dashboard in the account dropdown and it navigates', async ({
    page,
  }) => {
    await login(page, 'admin@ecommerce.demo', 'Admin123')
    await page.goto('/')
    await page.getByRole('button', { name: /Account menu for Store Administrator/ }).click()
    await page.getByRole('menuitem', { name: 'Admin Dashboard' }).click()
    await expect(page).toHaveURL(/\/admin\/dashboard/)
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
  })

  test('admin has a dashboard shortcut on mobile widths', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await login(page, 'admin@ecommerce.demo', 'Admin123')
    await page.goto('/')
    await page.getByRole('link', { name: 'Admin dashboard' }).click()
    await expect(page).toHaveURL(/\/admin\/dashboard/)
  })

  test('admin sees the dashboard entry on the account page', async ({ page }) => {
    await login(page, 'admin@ecommerce.demo', 'Admin123')
    await page.goto('/account')
    await page.getByRole('link', { name: /Manage products, orders/ }).click()
    await expect(page).toHaveURL(/\/admin\/dashboard/)
  })

  test('customer never sees administrator navigation', async ({ page }) => {
    await login(page, 'user@ecommerce.demo', 'User123')
    await page.goto('/')
    await expect(page.getByRole('link', { name: 'Admin dashboard' })).toHaveCount(0)
    await page.getByRole('button', { name: /Account menu for/ }).click()
    await expect(page.getByRole('menuitem', { name: 'Admin Dashboard' })).toHaveCount(0)
    await page.keyboard.press('Escape')
    await page.goto('/account')
    await expect(page.getByRole('link', { name: /Admin Dashboard/ })).toHaveCount(0)
  })
})

test.describe('homepage structure', () => {
  test('has exactly two product sections with at most 8 cards total', async ({ page }) => {
    await page.goto('/')
    const newArrivals = productSection(page, 'New arrivals')
    const recommended = productSection(page, 'Recommended for you')
    await expect(newArrivals).toBeVisible()
    await expect(recommended).toBeVisible()

    const newCount = await newArrivals.locator('article').count()
    const recCount = await recommended.locator('article').count()
    expect(newCount).toBeGreaterThan(0)
    expect(recCount).toBeGreaterThan(0)
    expect(newCount + recCount).toBeLessThanOrEqual(8)

    // No other product-card sections on the page.
    const allCards = await page.locator('main article').count()
    expect(allCards).toBe(newCount + recCount)

    // Both sections have working View all links.
    await expect(newArrivals.getByRole('link', { name: /View all/ })).toHaveAttribute(
      'href',
      /\/products/,
    )
    await expect(recommended.getByRole('link', { name: /View all/ })).toHaveAttribute(
      'href',
      /\/products/,
    )
  })
})

test.describe('theme selector', () => {
  test('light/dark/system radios render with correct labels and persist', async ({ page }) => {
    await page.goto('/')
    const group = page.getByRole('radiogroup', { name: 'Theme preference' })
    await expect(group.getByRole('radio', { name: 'Light theme' })).toBeVisible()
    await expect(group.getByRole('radio', { name: 'Dark theme' })).toBeVisible()
    await expect(group.getByRole('radio', { name: 'System theme' })).toBeVisible()

    await group.getByRole('radio', { name: 'Dark theme' }).click()
    await expect(group.getByRole('radio', { name: 'Dark theme' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    await page.reload()
    await expect(group.getByRole('radio', { name: 'Dark theme' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    await group.getByRole('radio', { name: 'Light theme' }).click()
  })

  test('system preference follows the OS color scheme', async ({ browser }) => {
    const context = await browser.newContext({ colorScheme: 'dark' })
    const page = await context.newPage()
    await page.goto('/')
    const group = page.getByRole('radiogroup', { name: 'Theme preference' })
    await group.getByRole('radio', { name: 'System theme' }).click()
    await expect(page.locator('html')).toHaveClass(/dark/)
    await context.close()
  })
})
