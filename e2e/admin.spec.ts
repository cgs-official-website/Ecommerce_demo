import { expect, test, type Page } from '@playwright/test'

/**
 * Phase 02 acceptance flows — unified auth, role guards, shared admin/customer
 * data. Runs against the production preview build (see playwright.config.ts).
 */

async function login(page: Page, email: string, password: string) {
  await page.goto('/login')
  await page.getByPlaceholder('you@example.com').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  // Login resolves after a simulated delay — wait for the role-based redirect.
  await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15_000 })
}

async function adminLogout(page: Page) {
  await page.getByRole('button', { name: /Store Administrator/ }).click()
  await page.getByRole('menuitem', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/login/)
}

test.describe('unified authentication', () => {
  test('admin credentials auto-detect ADMIN and land on dashboard', async ({ page }) => {
    await login(page, 'admin@ecommerce.demo', 'Admin123')
    await expect(page).toHaveURL(/\/admin\/dashboard/)
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Products' }).first()).toBeVisible()
    await expect(page.getByText('Revenue')).toBeVisible()
  })

  test('customer credentials auto-detect CUSTOMER and land on storefront', async ({ page }) => {
    await login(page, 'user@ecommerce.demo', 'User123')
    await expect(page).toHaveURL(/\/$/)
    await expect(page.getByRole('link', { name: 'Dashboard' })).toHaveCount(0)
    await page.goto('/admin/dashboard')
    await expect(page).toHaveURL(/\/account/)
  })

  test('guest hitting an admin route is sent to login, then through', async ({ page }) => {
    await page.goto('/admin/orders')
    await expect(page).toHaveURL(/\/login/)
    await login(page, 'admin@ecommerce.demo', 'Admin123')
    await expect(page).toHaveURL(/\/admin/)
  })

  test('invalid credentials show an error and stay on login', async ({ page }) => {
    await page.goto('/login')
    await page.getByPlaceholder('you@example.com').fill('admin@ecommerce.demo')
    await page.getByLabel('Password', { exact: true }).fill('wrong-password')
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await expect(page.getByRole('alert')).toContainText(/invalid email or password/i)
    await expect(page).toHaveURL(/\/login/)
  })

  test('session persists across reload and logout clears it', async ({ page }) => {
    await login(page, 'user@ecommerce.demo', 'User123')
    await page.goto('/account')
    await expect(page.getByRole('heading', { name: 'My Account' })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('heading', { name: 'My Account' })).toBeVisible()

    await page.getByRole('button', { name: 'Sign out' }).first().click()
    // Logout navigates to the storefront; the account guard then protects /account.
    await page.goto('/account')
    await expect(page).toHaveURL(/\/login/)
  })
})

test.describe('shared admin ↔ customer workflows', () => {
  test('customer order appears in admin and status updates propagate', async ({ page }) => {
    // Customer: add first product to cart and check out (default payment).
    await login(page, 'user@ecommerce.demo', 'User123')
    await page.goto('/products')
    await page.locator('a[href^="/product/"]').first().click()
    await page.getByRole('button', { name: 'Add to Cart' }).click()
    await page.goto('/cart')
    await page.getByRole('button', { name: 'Proceed to checkout' }).click()

    // Step 1 — contact
    await page.getByLabel('Full name').fill('Demo Customer')
    await page.getByLabel('Mobile number').fill('9876500000')
    await page.getByLabel('Email', { exact: true }).fill('user@ecommerce.demo')
    await page.getByRole('button', { name: 'Continue to address' }).click()

    // Step 2 — address (only one of each label is mounted at a time)
    await page.getByLabel('Full name').fill('Demo Customer')
    await page.getByLabel('Mobile number').fill('9876500000')
    await page.getByLabel(/Flat \/ House/).fill('12, Test Street')
    await page.getByLabel('City / Town').fill('Mumbai')
    await page.getByLabel('State').selectOption('Maharashtra')
    await page.getByLabel('PIN code').fill('400001')
    await page.getByRole('button', { name: 'Continue', exact: true }).click()

    // Step 3 — place the demo order.
    await page.getByRole('button', { name: /Place demo order/ }).click()
    await expect(page).toHaveURL(/\/order\//)
    const orderId = page.url().split('/order/')[1]!

    // Switch to admin: find the order and advance it.
    await page.goto('/account')
    await page.getByRole('button', { name: 'Sign out' }).first().click()
    await login(page, 'admin@ecommerce.demo', 'Admin123')
    await page.goto('/admin/orders')
    await page.getByLabel('Search orders').fill(orderId)
    await page.getByRole('link', { name: orderId }).first().click()
    // New demo orders start at 'confirmed' — the next eligible step is 'packed'.
    await page.getByRole('button', { name: 'Mark packed' }).click()
    // Next eligible transition proves the status advanced.
    await expect(page.getByRole('button', { name: 'Mark shipped' })).toBeVisible()

    // Back to the customer: updated status is visible on their order page.
    await adminLogout(page)
    await login(page, 'user@ecommerce.demo', 'User123')
    await page.goto(`/order/${orderId}`)
    await expect(page.getByText(/packed/i).first()).toBeVisible()
  })

  test('admin-created coupon validates at customer checkout', async ({ page }) => {
    test.setTimeout(90_000)
    await login(page, 'admin@ecommerce.demo', 'Admin123')
    await page.goto('/admin/coupons')
    await page.getByRole('button', { name: 'New coupon' }).click()
    const dialog = page.getByRole('dialog', { name: 'Coupon editor' })
    await dialog.getByLabel('Code').fill('E2ETEST20')
    await dialog.getByLabel('Percent off').fill('20')
    await dialog.getByRole('button', { name: 'Create coupon' }).click()
    await expect(page.getByText('E2ETEST20').first()).toBeVisible()

    await adminLogout(page)
    await login(page, 'user@ecommerce.demo', 'User123')
    await page.goto('/products')
    await page.locator('a[href^="/product/"]').first().click()
    await page.getByRole('button', { name: 'Add to Cart' }).click()
    await page.goto('/cart')
    await page.getByLabel('Coupon code').fill('E2ETEST20')
    await page.getByRole('button', { name: 'Apply', exact: true }).click()
    await expect(page.getByText('E2ETEST20 applied', { exact: true })).toBeVisible()
  })

  test('support ticket round-trips customer → admin → customer', async ({ page }) => {
    await login(page, 'user@ecommerce.demo', 'User123')
    await page.goto('/support')
    await page.getByLabel('Subject').fill('E2E parcel question')
    await page.getByLabel('Message').fill('My demo order has not arrived yet.')
    await page.getByRole('button', { name: 'Submit ticket' }).click()
    await expect(page.getByText(/created — our team will reply/)).toBeVisible()

    // Switch to admin: locate the ticket and reply.
    await page.goto('/account')
    await page.getByRole('button', { name: 'Sign out' }).first().click()
    await login(page, 'admin@ecommerce.demo', 'Admin123')
    await page.goto('/admin/support')
    await page.getByLabel('Search tickets').fill('E2E parcel')
    await page.getByRole('link', { name: /E2E parcel/ }).first().click()
    await page.getByLabel('Reply message').fill('We are checking with logistics — simulated reply.')
    await page.getByRole('button', { name: 'Send reply' }).click()
    await adminLogout(page)

    // Customer expands their ticket and sees the admin reply.
    await login(page, 'user@ecommerce.demo', 'User123')
    await page.goto('/support')
    await page.getByRole('button', { name: /E2E parcel question/ }).click()
    await expect(page.getByText(/simulated reply/i)).toBeVisible()
  })
})
