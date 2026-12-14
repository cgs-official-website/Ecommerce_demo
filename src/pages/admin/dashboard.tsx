import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { AppIcon } from '@/components/common/AppIcon'
import { formatINR } from '@/lib/currency'
import { useOrdersStore } from '@/stores/orders-store'
import { useCatalogStore, visibleProducts } from '@/stores/catalog-store'
import { useAuthStore } from '@/stores/auth-store'
import { useSupportStore } from '@/stores/support-store'
import { useSettingsStore } from '@/stores/settings-store'
import { AdminPageHeader, StatCard, StatusBadge, AdminEmptyState } from '@/components/admin/ui'
import { Button } from '@/components/ui/button'
import { ProductImage } from '@/components/storefront/product-image'
import type { OrderStatus } from '@/types/cart'

const DAY = 24 * 3600 * 1000
// Captured once per module load — demo analytics don't need sub-second freshness.
const NOW = Date.now()

function isRevenueOrder(o: { status: OrderStatus }): boolean {
  return o.status !== 'cancelled' && o.status !== 'pending'
}

/** Last N days of order counts + revenue for the trend chart. */
function useDailySeries(days: number) {
  const orders = useOrdersStore((s) => s.orders)
  return useMemo(() => {
    const buckets = Array.from({ length: days }, (_, i) => {
      const d = new Date(NOW - (days - 1 - i) * DAY)
      return { label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), orders: 0, revenue: 0 }
    })
    for (const o of orders) {
      if (o.isSeed && days < 30) continue
      const idx = Math.floor((NOW - new Date(o.createdAt).getTime()) / DAY)
      const b = buckets[days - 1 - idx]
      if (!b) continue
      b.orders += 1
      if (isRevenueOrder(o)) b.revenue += o.total
    }
    return buckets
  }, [orders, days])
}

function TrendChart({ data }: { data: Array<{ label: string; orders: number; revenue: number }> }) {
  const max = Math.max(1, ...data.map((d) => d.orders))
  return (
    <div>
      <div className="flex h-44 items-end gap-1">
        {data.map((d, i) => (
          <div key={i} className="group relative flex h-full flex-1 flex-col items-center justify-end">
            <div
              className="w-full max-w-7 rounded-t-md bg-primary/80 transition-colors group-hover:bg-primary"
              style={{ height: `${(d.orders / max) * 100}%`, minHeight: d.orders ? 4 : 0 }}
              title={`${d.label}: ${d.orders} orders`}
            />
            <div className="pointer-events-none absolute -top-9 z-10 hidden whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-[10px] font-bold text-background group-hover:block">
              {d.label} · {d.orders} orders · {formatINR(d.revenue)}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[10px] font-semibold text-foreground-muted">
        <span>{data[0]?.label}</span>
        <span>{data[data.length - 1]?.label}</span>
      </div>
      <p className="mt-1 text-xs text-foreground-muted">Daily order count (demo data)</p>
    </div>
  )
}

function Donut({ segments, size = 120 }: { segments: Array<{ label: string; value: number; color: string }>; size?: number }) {
  const total = segments.reduce((s, x) => s + x.value, 0)
  const r = 42
  const c = 2 * Math.PI * r
  // Precompute cumulative offsets — no mutation during render.
  const arcs = segments.reduce<Array<{ s: (typeof segments)[number]; offset: number; frac: number }>>(
    (acc, s) => {
      const frac = total ? s.value / total : 0
      acc.push({ s, offset: acc.reduce((a, x) => a + x.frac, 0), frac })
      return acc
    },
    [],
  )
  if (total === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-6">
        <svg width={size} height={size} viewBox="0 0 100 100">
          <circle cx="50" cy="50" r={r} fill="none" stroke="var(--border)" strokeWidth="12" />
        </svg>
        <p className="text-xs text-foreground-muted">No orders yet</p>
      </div>
    )
  }
  return (
    <div className="flex items-center gap-5">
      <svg width={size} height={size} viewBox="0 0 100 100" className="-rotate-90">
        {arcs.map(({ s, offset, frac }) => (
          <circle
            key={s.label}
            cx="50" cy="50" r={r} fill="none"
            stroke={s.color} strokeWidth="12"
            strokeDasharray={`${frac * c} ${c}`}
            strokeDashoffset={-offset * c}
          />
        ))}
        <text
          x="50" y="50" textAnchor="middle" dominantBaseline="central"
          className="rotate-90" style={{ transformOrigin: '50% 50%' }}
          fontSize="14" fontWeight="800" fill="var(--fg)"
        >
          {total}
        </text>
      </svg>
      <ul className="space-y-1.5 text-xs">
        {segments.map((s) => (
          <li key={s.label} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />
            <span className="text-foreground-secondary">{s.label}</span>
            <span className="font-bold tabular-nums">{s.value}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

const STATUS_COLORS: Record<OrderStatus, string> = {
  pending: '#B45309',
  confirmed: '#D4AF37',
  packed: '#7C8DB5',
  shipped: '#4F7CAC',
  'out-for-delivery': '#2F9E8F',
  delivered: '#2E8B57',
  cancelled: '#B91C1C',
}

export function AdminDashboardPage() {
  const orders = useOrdersStore((s) => s.orders)
  const products = useCatalogStore((s) => s.products)
  const categories = useCatalogStore((s) => s.categories)
  const accounts = useAuthStore((s) => s.accounts)
  const tickets = useSupportStore((s) => s.tickets)
  const lowStockThreshold = useSettingsStore((s) => s.lowStockThreshold)

  const visible = useMemo(() => visibleProducts(products), [products])
  const revenueOrders = useMemo(() => orders.filter(isRevenueOrder), [orders])
  const revenue = revenueOrders.reduce((s, o) => s + o.total, 0)
  const pendingOrders = orders.filter((o) => o.status === 'pending' || o.status === 'confirmed').length
  const lowStock = visible.filter((p) => p.stock > 0 && p.stock <= lowStockThreshold)
  const outOfStock = visible.filter((p) => p.stock <= 0)
  const openTickets = tickets.filter((t) => t.status !== 'resolved' && t.status !== 'closed')
  const customers = accounts.filter((a) => a.role === 'CUSTOMER')

  const series = useDailySeries(14)
  const statusSegments = (Object.keys(STATUS_COLORS) as OrderStatus[])
    .map((s) => ({ label: s, value: orders.filter((o) => o.status === s).length, color: STATUS_COLORS[s] }))
    .filter((s) => s.value > 0)

  const topProducts = useMemo(() => {
    const map = new Map<string, { name: string; image: string; qty: number; revenue: number }>()
    for (const o of orders) {
      for (const i of o.items) {
        const cur = map.get(i.productId) ?? { name: i.name, image: i.image, qty: 0, revenue: 0 }
        cur.qty += i.qty
        cur.revenue += i.price * i.qty
        map.set(i.productId, cur)
      }
    }
    return [...map.values()].sort((a, b) => b.qty - a.qty).slice(0, 5)
  }, [orders])

  const categoryPerf = (() => {
    const map = new Map<string, number>()
    for (const o of revenueOrders)
      for (const i of o.items) {
        const p = products.find((x) => x.id === i.productId)
        if (p) map.set(p.category, (map.get(p.category) ?? 0) + i.price * i.qty)
      }
    return [...map.entries()]
      .map(([slug, value]) => ({ name: categories.find((c) => c.slug === slug)?.name ?? slug, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6)
  })()
  const maxCat = Math.max(1, ...categoryPerf.map((c) => c.value))

  return (
    <div>
      <AdminPageHeader
        title="Dashboard"
        subtitle="Store overview from live demonstration data"
        actions={
          <>
            <Link to="/admin/products/new">
              <Button size="sm"><AppIcon name="plus" size="sm" /> New product</Button>
            </Link>
            <Link to="/admin/orders">
              <Button size="sm" variant="secondary"><AppIcon name="package" size="sm" /> Orders</Button>
            </Link>
          </>
        }
      />

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Revenue" value={formatINR(revenue)} hint="Excl. cancelled & pending" icon="rupee" />
        <StatCard label="Orders" value={orders.length} icon="package" tone="info" />
        <StatCard label="Customers" value={customers.length} icon="users" tone="success" />
        <StatCard label="Products" value={visible.length} hint={`${products.length - visible.length} archived`} icon="boxClosed" />
        <StatCard label="Pending orders" value={pendingOrders} icon="hourglass" tone="warning" />
        <StatCard label="Low stock" value={lowStock.length + outOfStock.length} hint={`${outOfStock.length} out of stock`} icon="warning" tone="error" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3 [&>*]:min-w-0">
        {/* Revenue trend */}
        <section className="rounded-xl border border-border bg-surface p-5 shadow-xs lg:col-span-2">
          <h2 className="flex items-center gap-2 font-extrabold">
            <AppIcon name="barChartDollar" size="md" className="text-primary" /> Order trend
          </h2>
          <div className="mt-4">
            {orders.length === 0 ? (
              <AdminEmptyState icon="barChartDollar" title="No orders yet" text="Place a demo order to see trends." />
            ) : (
              <TrendChart data={series} />
            )}
          </div>
        </section>

        {/* Status donut */}
        <section className="rounded-xl border border-border bg-surface p-5 shadow-xs">
          <h2 className="flex items-center gap-2 font-extrabold">
            <AppIcon name="pieChart2" size="md" className="text-primary" /> Order status
          </h2>
          <div className="mt-4">
            <Donut segments={statusSegments} />
          </div>
        </section>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3 [&>*]:min-w-0">
        {/* Best sellers */}
        <section className="rounded-xl border border-border bg-surface p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-extrabold">
              <AppIcon name="trophy1" size="md" className="text-primary" /> Best sellers
            </h2>
            <Link to="/admin/analytics" className="text-xs font-bold text-primary hover:underline">Analytics</Link>
          </div>
          {topProducts.length === 0 ? (
            <AdminEmptyState icon="trophy1" title="No sales yet" text="Best sellers appear after orders." />
          ) : (
            <ul className="mt-4 divide-y divide-border">
              {topProducts.map((p, i) => (
                <li key={i} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                  <span className="w-5 text-sm font-extrabold text-foreground-muted">{i + 1}</span>
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md border border-border">
                    <ProductImage src={p.image} alt="" className="h-full w-full" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{p.name}</p>
                    <p className="text-xs text-foreground-muted">{p.qty} sold</p>
                  </div>
                  <span className="text-sm font-extrabold tabular-nums">{formatINR(p.revenue)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Category performance */}
        <section className="rounded-xl border border-border bg-surface p-5 shadow-xs">
          <h2 className="flex items-center gap-2 font-extrabold">
            <AppIcon name="grid" size="md" className="text-primary" /> Category performance
          </h2>
          {categoryPerf.length === 0 ? (
            <AdminEmptyState icon="grid" title="No data" text="Category revenue appears after orders." />
          ) : (
            <ul className="mt-4 space-y-3">
              {categoryPerf.map((c) => (
                <li key={c.name}>
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold">{c.name}</span>
                    <span className="font-bold tabular-nums">{formatINR(c.value)}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-sunken">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${(c.value / maxCat) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Right column: recent orders + alerts */}
        <div className="space-y-4">
          <section className="rounded-xl border border-border bg-surface p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-extrabold">
                <AppIcon name="package" size="md" className="text-primary" /> Recent orders
              </h2>
              <Link to="/admin/orders" className="text-xs font-bold text-primary hover:underline">View all</Link>
            </div>
            {orders.length === 0 ? (
              <AdminEmptyState icon="package" title="No orders" />
            ) : (
              <ul className="mt-3 divide-y divide-border">
                {orders.slice(0, 5).map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <Link to={`/admin/orders/${o.id}`} className="block truncate text-sm font-bold hover:text-primary">
                        {o.id}
                      </Link>
                      <p className="text-xs text-foreground-muted">
                        {o.contact.name} · {new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <StatusBadge status={o.status} />
                      <span className="text-sm font-extrabold tabular-nums">{formatINR(o.total)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-border bg-surface p-5 shadow-xs">
            <h2 className="flex items-center gap-2 font-extrabold">
              <AppIcon name="warning" size="md" className="text-warning" /> Needs attention
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {lowStock.length + outOfStock.length > 0 ? (
                <li>
                  <Link to="/admin/inventory" className="flex items-center justify-between rounded-lg bg-warning-subtle px-3 py-2 font-semibold text-warning hover:brightness-95">
                    <span className="flex items-center gap-2"><AppIcon name="boxClosed" size="sm" /> Low / out of stock</span>
                    <span className="font-extrabold">{lowStock.length + outOfStock.length}</span>
                  </Link>
                </li>
              ) : null}
              {pendingOrders > 0 && (
                <li>
                  <Link to="/admin/orders" className="flex items-center justify-between rounded-lg bg-info-subtle px-3 py-2 font-semibold text-info hover:brightness-95">
                    <span className="flex items-center gap-2"><AppIcon name="package" size="sm" /> Orders to process</span>
                    <span className="font-extrabold">{pendingOrders}</span>
                  </Link>
                </li>
              )}
              {openTickets.length > 0 && (
                <li>
                  <Link to="/admin/support" className="flex items-center justify-between rounded-lg bg-accent/15 px-3 py-2 font-semibold text-accent-foreground hover:brightness-95">
                    <span className="flex items-center gap-2"><AppIcon name="serviceBell1" size="sm" /> Open support tickets</span>
                    <span className="font-extrabold">{openTickets.length}</span>
                  </Link>
                </li>
              )}
              {pendingOrders === 0 && lowStock.length + outOfStock.length === 0 && openTickets.length === 0 && (
                <li className="flex items-center gap-2 rounded-lg bg-success-subtle px-3 py-2 font-semibold text-success">
                  <AppIcon name="checkmarkCircle" size="sm" /> All clear — nothing needs attention.
                </li>
              )}
            </ul>
          </section>
        </div>
      </div>
    </div>
  )
}
