import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { PRODUCTS } from '@/mocks/products'
import { useCatalogStore } from '@/stores/catalog-store'
import type { Order, OrderStatus } from '@/types/cart'

/**
 * Shared order store — customer checkout and admin order management read the
 * same list. Orders keep immutable item snapshots so catalogue edits never
 * corrupt history. Seed orders are flagged `isSeed` for transparency.
 */

/** Allowed forward transitions. Cancel is handled separately. */
const NEXT: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['packed', 'cancelled'],
  packed: ['shipped', 'cancelled'],
  shipped: ['out-for-delivery', 'cancelled'],
  'out-for-delivery': ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
}

export const ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'packed',
  'shipped',
  'out-for-delivery',
  'delivered',
  'cancelled',
]

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return NEXT[from]?.includes(to) ?? false
}

/** Statuses from which cancellation restores reserved stock. */
const RESTOCKABLE: OrderStatus[] = ['pending', 'confirmed', 'packed', 'shipped']

interface OrdersState {
  orders: Order[]
  placeOrder: (order: Order) => void
  updateStatus: (id: string, status: OrderStatus, note?: string) => boolean
  setPaymentStatus: (id: string, status: NonNullable<Order['paymentStatus']>) => void
}

function daysAgo(n: number, hour = 10): string {
  const d = new Date()
  d.setDate(d.getDate() - n)
  d.setHours(hour, 15, 0, 0)
  return d.toISOString()
}

function seedItem(productId: string, qty: number) {
  const p = PRODUCTS.find((x) => x.id === productId)
  if (!p) throw new Error(`seed product missing: ${productId}`)
  return {
    productId: p.id,
    slug: p.slug,
    name: p.name,
    brand: p.brand,
    price: p.price,
    compareAtPrice: p.mrp > p.price ? p.mrp : undefined,
    image: p.image,
    qty,
    maxQty: p.stock,
  }
}

const ADDR = {
  fullName: 'Demo Customer',
  phone: '9876543210',
  line1: '12, Residency Road, Apartment 4B',
  line2: 'Near City Mall',
  city: 'Mumbai',
  state: 'Maharashtra',
  pincode: '400001',
}

function historyFor(status: OrderStatus, createdAt: string): Order['statusHistory'] {
  const flow: OrderStatus[] = ['pending', 'confirmed', 'packed', 'shipped', 'out-for-delivery', 'delivered']
  const idx = status === 'cancelled' ? 1 : flow.indexOf(status)
  const events = flow.slice(0, Math.max(idx, 0) + 1).map((s, i) => ({
    status: s,
    at: new Date(new Date(createdAt).getTime() + i * 26 * 3600 * 1000).toISOString(),
  }))
  if (status === 'cancelled') {
    events.push({ status: 'cancelled', at: new Date(new Date(createdAt).getTime() + 20 * 3600 * 1000).toISOString() })
  }
  return events
}

function seedOrders(): Order[] {
  const mk = (
    id: string,
    days: number,
    status: OrderStatus,
    entries: Array<[string, number]>,
    paymentMethod: Order['paymentMethod'],
    paymentStatus: NonNullable<Order['paymentStatus']>,
    customerId = 'acc-demo',
  ): Order => {
    const items = entries.map(([pid, qty]) => seedItem(pid, qty))
    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0)
    const mrp = items.reduce((s, i) => s + (i.compareAtPrice ?? i.price) * i.qty, 0)
    const createdAt = daysAgo(days)
    return {
      id,
      createdAt,
      status,
      customerId,
      paymentStatus,
      statusHistory: historyFor(status, createdAt),
      isSeed: true,
      items,
      subtotal,
      discount: Math.max(0, mrp - subtotal),
      deliveryFee: subtotal >= 499 ? 0 : 49,
      total: subtotal + (subtotal >= 499 ? 0 : 49),
      paymentMethod,
      address: { ...ADDR, fullName: customerId === 'acc-customer-2' ? 'Aarav Sharma' : 'Demo Customer' },
      contact: { name: customerId === 'acc-customer-2' ? 'Aarav Sharma' : 'Demo Customer', phone: '9876543210', email: customerId === 'acc-customer-2' ? 'aarav@example.com' : 'user@ecommerce.demo' },
    }
  }

  return [
    mk('EC-SEED-001', 1, 'pending', [['mo-001', 1]], 'upi', 'paid'),
    mk('EC-SEED-002', 2, 'confirmed', [['el-001', 1], ['el-002', 1]], 'card', 'paid'),
    mk('EC-SEED-003', 4, 'packed', [['mo-002', 1]], 'cod', 'pending'),
    mk('EC-SEED-004', 6, 'shipped', [['el-004', 1], ['el-005', 1]], 'upi', 'paid'),
    mk('EC-SEED-005', 9, 'out-for-delivery', [['el-006', 1]], 'card', 'paid', 'acc-customer-2'),
    mk('EC-SEED-006', 12, 'delivered', [['el-001', 2], ['mo-003', 1]], 'cod', 'paid'),
    mk('EC-SEED-007', 15, 'delivered', [['el-008', 1]], 'upi', 'paid', 'acc-customer-2'),
    mk('EC-SEED-008', 18, 'cancelled', [['el-003', 1]], 'card', 'refunded'),
  ]
}

export const useOrdersStore = create<OrdersState>()(
  persist(
    (set, get) => ({
      orders: seedOrders(),

      placeOrder: (order) => {
        // Decrement stock for each line (best effort — product may be archived later).
        const catalog = useCatalogStore.getState()
        for (const item of order.items) {
          const p = catalog.products.find((x) => x.id === item.productId)
          if (p) {
            catalog.updateProduct(p.id, { stock: Math.max(0, p.stock - item.qty) })
          }
        }
        if (order.couponCode) {
          // Coupon usage is incremented by the coupon store at checkout.
        }
        set((s) => ({ orders: [order, ...s.orders] }))
      },

      updateStatus: (id, status, note) => {
        const order = get().orders.find((o) => o.id === id)
        if (!order) return false
        if (order.status === status) return false
        if (!canTransition(order.status, status)) return false

        const catalog = useCatalogStore.getState()
        // Restock once when an order is cancelled before delivery.
        if (status === 'cancelled' && RESTOCKABLE.includes(order.status)) {
          for (const item of order.items) {
            const p = catalog.products.find((x) => x.id === item.productId)
            if (p) catalog.updateProduct(p.id, { stock: p.stock + item.qty })
          }
        }
        // Delivered orders for COD are considered paid on delivery (simulated).
        const paymentStatus =
          status === 'delivered' && order.paymentMethod === 'cod' && order.paymentStatus === 'pending'
            ? ('paid' as const)
            : order.paymentStatus

        set((s) => ({
          orders: s.orders.map((o) =>
            o.id === id
              ? {
                  ...o,
                  status,
                  paymentStatus,
                  statusHistory: [
                    ...(o.statusHistory ?? [{ status: o.status, at: o.createdAt }]),
                    { status, at: new Date().toISOString(), note },
                  ],
                }
              : o,
          ),
        }))
        return true
      },

      setPaymentStatus: (id, paymentStatus) =>
        set((s) => ({
          orders: s.orders.map((o) => (o.id === id ? { ...o, paymentStatus } : o)),
        })),
    }),
    {
      name: 'ecom.orders',
      version: 2,
      // Merge: keep persisted orders if present, otherwise use seeds.
      merge: (persisted, current) => {
        const p = persisted as Partial<OrdersState> | undefined
        const orders = (p?.orders ?? current.orders).map((o) => ({
          ...o,
          paymentStatus: o.paymentStatus ?? (o.paymentMethod === 'cod' ? 'pending' : 'paid'),
          statusHistory: o.statusHistory ?? [{ status: o.status, at: o.createdAt }],
        }))
        return { ...current, orders }
      },
    },
  ),
)

export function getOrderCustomerId(order: Order): string {
  return order.customerId ?? 'guest'
}
