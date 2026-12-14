import { beforeEach, describe, expect, it } from 'vitest'
import { useAuthStore } from './auth-store'
import { useCatalogStore, visibleProducts } from './catalog-store'
import { useOrdersStore, canTransition } from './orders-store'
import { useCouponStore } from './coupon-store'
import { useSupportStore } from './support-store'
import { PRODUCTS } from '@/mocks/products'
import type { Order } from '@/types/cart'

const authSnapshot = useAuthStore.getState()
const catalogSnapshot = useCatalogStore.getState()
const ordersSnapshot = useOrdersStore.getState()
const couponSnapshot = useCouponStore.getState()
const supportSnapshot = useSupportStore.getState()

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  useAuthStore.setState({ accounts: authSnapshot.accounts, session: null })
  useCatalogStore.setState({
    products: catalogSnapshot.products,
    categories: catalogSnapshot.categories,
    brands: catalogSnapshot.brands,
  })
  useOrdersStore.setState({ orders: ordersSnapshot.orders })
  useCouponStore.setState({ coupons: couponSnapshot.coupons })
  useSupportStore.setState({ tickets: supportSnapshot.tickets })
})

describe('auth-store', () => {
  it('detects the admin role automatically', () => {
    const res = useAuthStore.getState().login('admin@ecommerce.demo', 'Admin123')
    expect(res).toEqual({ ok: true, role: 'ADMIN' })
    expect(useAuthStore.getState().session?.role).toBe('ADMIN')
  })

  it('detects the customer role automatically', () => {
    const res = useAuthStore.getState().login('user@ecommerce.demo', 'User123')
    expect(res).toEqual({ ok: true, role: 'CUSTOMER' })
    expect(useAuthStore.getState().session?.email).toBe('user@ecommerce.demo')
  })

  it('rejects invalid credentials', () => {
    const res = useAuthStore.getState().login('admin@ecommerce.demo', 'wrong')
    expect(res.ok).toBe(false)
    expect(useAuthStore.getState().session).toBeNull()
    // Admin email alone must not grant access.
    expect(useAuthStore.getState().login('admin@ecommerce.demo', '').ok).toBe(false)
  })

  it('registers new accounts as CUSTOMER only', () => {
    const res = useAuthStore
      .getState()
      .register({ name: 'New User', email: 'new@example.com', password: 'Pass1234' })
    expect(res.ok).toBe(true)
    expect(res.role).toBe('CUSTOMER')
    const account = useAuthStore.getState().accounts.find((a) => a.email === 'new@example.com')
    expect(account?.role).toBe('CUSTOMER')
  })

  it('logout clears the session', () => {
    useAuthStore.getState().login('user@ecommerce.demo', 'User123')
    useAuthStore.getState().logout()
    expect(useAuthStore.getState().session).toBeNull()
  })

  it('deactivating an account ends its session', () => {
    useAuthStore.getState().login('user@ecommerce.demo', 'User123')
    useAuthStore.getState().setAccountActive('acc-demo', false)
    expect(useAuthStore.getState().session).toBeNull()
    expect(useAuthStore.getState().login('user@ecommerce.demo', 'User123').ok).toBe(false)
  })
})

describe('catalog-store', () => {
  it('archives products out of the visible list and restores them', () => {
    const p = PRODUCTS[0]!
    const before = useCatalogStore.getState().products.length
    useCatalogStore.getState().archiveProduct(p.id)
    expect(visibleProducts(useCatalogStore.getState().products).some((x) => x.id === p.id)).toBe(false)
    expect(useCatalogStore.getState().products).toHaveLength(before)
    useCatalogStore.getState().restoreProduct(p.id)
    expect(visibleProducts(useCatalogStore.getState().products).some((x) => x.id === p.id)).toBe(true)
  })

  it('refuses to delete a category that still has products', () => {
    const cat = useCatalogStore.getState().categories.find(
      (c) => useCatalogStore.getState().products.some((p) => p.category === c.slug),
    )
    expect(cat).toBeDefined()
    expect(useCatalogStore.getState().deleteCategory(cat!.slug)).toBe(false)
  })
})

describe('orders-store', () => {
  const makeOrder = (over: Partial<Order> = {}): Order => {
    const p = PRODUCTS[0]!
    return {
      id: `TEST-${Math.random().toString(36).slice(2, 8)}`,
      createdAt: new Date().toISOString(),
      status: 'pending',
      customerId: 'acc-demo',
      paymentStatus: 'pending',
      items: [
        {
          productId: p.id,
          slug: p.slug,
          name: p.name,
          brand: p.brand,
          price: p.price,
          image: p.image,
          qty: 1,
          maxQty: p.stock,
        },
      ],
      subtotal: p.price,
      discount: 0,
      deliveryFee: 0,
      total: p.price,
      paymentMethod: 'cod',
      address: {
        fullName: 'T',
        phone: '1',
        line1: 'x',
        city: 'c',
        state: 's',
        pincode: '1',
      },
      contact: { name: 'T', phone: '1', email: 't@t.com' },
      ...over,
    }
  }

  it('enforces valid status transitions only', () => {
    expect(canTransition('pending', 'confirmed')).toBe(true)
    expect(canTransition('pending', 'delivered')).toBe(false)
    expect(canTransition('delivered', 'pending')).toBe(false)
    expect(canTransition('cancelled', 'confirmed')).toBe(false)
  })

  it('updateStatus rejects invalid transitions and appends history', () => {
    const store = useOrdersStore.getState()
    const o = makeOrder({ status: 'pending' })
    store.placeOrder(o)
    expect(useOrdersStore.getState().updateStatus(o.id, 'delivered')).toBe(false)
    expect(useOrdersStore.getState().updateStatus(o.id, 'confirmed', 'ok')).toBe(true)
    const updated = useOrdersStore.getState().orders.find((x) => x.id === o.id)!
    expect(updated.status).toBe('confirmed')
    expect(updated.statusHistory?.at(-1)?.status).toBe('confirmed')
  })

  it('restocks exactly once when an eligible order is cancelled', () => {
    const p = PRODUCTS[0]!
    const catalog = useCatalogStore.getState()
    catalog.updateProduct(p.id, { stock: 50 })
    const o = makeOrder({ status: 'confirmed' })
    o.items[0]!.qty = 2
    useOrdersStore.getState().placeOrder(o)
    expect(useCatalogStore.getState().products.find((x) => x.id === p.id)!.stock).toBe(48)
    useOrdersStore.getState().updateStatus(o.id, 'cancelled')
    expect(useCatalogStore.getState().products.find((x) => x.id === p.id)!.stock).toBe(50)
  })

  it('marks COD orders paid on delivery', () => {
    const o = makeOrder({ status: 'out-for-delivery', paymentMethod: 'cod', paymentStatus: 'pending' })
    useOrdersStore.getState().placeOrder(o)
    // Walk it through allowed transitions quickly by seeding status directly.
    useOrdersStore.setState((s) => ({
      orders: s.orders.map((x) => (x.id === o.id ? { ...x, status: 'out-for-delivery' as const } : x)),
    }))
    useOrdersStore.getState().updateStatus(o.id, 'delivered')
    expect(useOrdersStore.getState().orders.find((x) => x.id === o.id)!.paymentStatus).toBe('paid')
  })
})

describe('coupon-store', () => {
  it('validates seeded WELCOME10 and caps the discount', () => {
    const v = useCouponStore.getState().validateCoupon('welcome10', 10000)
    expect(v.ok).toBe(true)
    if (v.ok) expect(v.discount).toBe(500) // 10% of 10000 capped at maxDiscount
  })

  it('rejects unknown, inactive and below-minimum coupons', () => {
    expect(useCouponStore.getState().validateCoupon('NOPE', 1000).ok).toBe(false)
    const store = useCouponStore.getState()
    const cpn = store.coupons[0]!
    store.updateCoupon(cpn.id, { minOrderAmount: 999999 })
    expect(useCouponStore.getState().validateCoupon(cpn.code, 100).ok).toBe(false)
    store.updateCoupon(cpn.id, { minOrderAmount: 0, active: false })
    expect(useCouponStore.getState().validateCoupon(cpn.code, 1000).ok).toBe(false)
  })

  it('recordUsage increments usedCount', () => {
    const before = useCouponStore.getState().coupons.find((c) => c.code === 'WELCOME10')!.usedCount
    useCouponStore.getState().recordUsage('WELCOME10')
    expect(useCouponStore.getState().coupons.find((c) => c.code === 'WELCOME10')!.usedCount).toBe(before + 1)
  })
})

describe('support-store', () => {
  it('creates a ticket and admin replies become visible', () => {
    const store = useSupportStore.getState()
    const t = store.createTicket({
      customerName: 'Demo Customer',
      customerEmail: 'user@ecommerce.demo',
      customerId: 'acc-demo',
      subject: 'Help',
      category: 'general',
      message: 'Need help',
    })
    expect(t.id).toMatch(/^TKT-/)
    expect(t.status).toBe('open')
    useSupportStore.getState().reply(t.id, 'support', 'Store Administrator', 'We can help.')
    const updated = useSupportStore.getState().tickets.find((x) => x.id === t.id)!
    expect(updated.messages).toHaveLength(2)
    expect(updated.status).toBe('awaiting-customer')
    useSupportStore.getState().setStatus(t.id, 'resolved')
    expect(useSupportStore.getState().tickets.find((x) => x.id === t.id)!.status).toBe('resolved')
  })
})

describe('brand & category filtering', () => {
  it('filters by brand slug to exclusively matching products', async () => {
    const { applyFilters } = await import('@/services/products')
    const all = useCatalogStore.getState().products.filter((p) => (p.status ?? 'active') === 'active')
    const brandName = all[0]!.brand
    const slug = brandName.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    const res = applyFilters(all, { brands: [slug] })
    expect(res.length).toBeGreaterThan(0)
    expect(res.every((p) => p.brand === brandName)).toBe(true)
  })

  it('accepts legacy display-name brand params', async () => {
    const { applyFilters } = await import('@/services/products')
    const all = useCatalogStore.getState().products
    const brandName = all.find((p) => p.brand.includes(' '))?.brand ?? all[0]!.brand
    const res = applyFilters(all, { brands: [brandName] })
    expect(res.length).toBeGreaterThan(0)
    expect(res.every((p) => p.brand === brandName)).toBe(true)
  })

  it('intersects brand and category filters', async () => {
    const { applyFilters } = await import('@/services/products')
    const all = useCatalogStore.getState().products
    const p = all.find((x) => x.brand && x.category)!
    const slug = p.brand.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    const res = applyFilters(all, { brands: [slug], category: p.category })
    expect(res.length).toBeGreaterThan(0)
    expect(res.every((x) => x.brand === p.brand && x.category === p.category)).toBe(true)
  })

  it('returns empty for a brand with no products — never falls back', async () => {
    const { applyFilters } = await import('@/services/products')
    const res = applyFilters(useCatalogStore.getState().products, { brands: ['no-such-brand'] })
    expect(res).toHaveLength(0)
  })

  it('brand rename cascades to product.brand', () => {
    const store = useCatalogStore.getState()
    const brand = store.brands.find((b) => store.products.some((p) => p.brand === b.name))!
    const before = store.products.filter((p) => p.brand === brand.name).length
    useCatalogStore.getState().updateBrand(brand.slug, { name: 'Renamed Brand' })
    const after = useCatalogStore.getState()
    expect(after.products.filter((p) => p.brand === 'Renamed Brand')).toHaveLength(before)
    expect(after.products.some((p) => p.brand === brand.name)).toBe(false)
  })
})
