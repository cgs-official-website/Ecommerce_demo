import { useMemo, useState } from 'react'
import { AppIcon } from '@/components/common/AppIcon'
import { Badge } from '@/components/ui/badge'
import { formatINR } from '@/lib/currency'
import { useOrdersStore } from '@/stores/orders-store'
import { useCatalogStore } from '@/stores/catalog-store'
import { AdminPageHeader, AdminEmptyState, AdminTable, Td } from '@/components/admin/ui'

type Range = '7d' | '30d' | 'all'
// Captured once per module load — demo analytics don't need sub-second freshness.
const NOW = Date.now()

export function AdminAnalyticsPage() {
  const orders = useOrdersStore((s) => s.orders)
  const products = useCatalogStore((s) => s.products)
  const [range, setRange] = useState<Range>('all')

  const filtered = useMemo(() => {
    if (range === 'all') return orders
    const days = range === '7d' ? 7 : 30
    const cutoff = NOW - days * 864e5
    return orders.filter((o) => new Date(o.createdAt).getTime() >= cutoff)
  }, [orders, range])

  const stats = useMemo(() => {
    const valid = filtered.filter((o) => o.status !== 'cancelled')
    const revenue = valid.reduce((s, o) => s + o.total, 0)
    const count = filtered.length
    return {
      revenue,
      count,
      aov: count ? revenue / count : 0,
      cancelled: filtered.filter((o) => o.status === 'cancelled').length,
    }
  }, [filtered])

  // Daily revenue series
  const series = useMemo(() => {
    const days = range === '7d' ? 7 : range === '30d' ? 30 : Math.min(14, Math.max(7, new Set(filtered.map((o) => o.createdAt.slice(0, 10))).size))
    const cutoff = NOW - days * 864e5
    const buckets = new Map<string, number>()
    for (const o of filtered) {
      if (o.status === 'cancelled') continue
      const d = new Date(o.createdAt)
      if (d.getTime() < cutoff) continue
      const key = d.toISOString().slice(0, 10)
      buckets.set(key, (buckets.get(key) ?? 0) + o.total)
    }
    const out: { label: string; value: number }[] = []
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(NOW - i * 864e5)
      const key = d.toISOString().slice(0, 10)
      out.push({ label: `${d.getDate()}/${d.getMonth() + 1}`, value: buckets.get(key) ?? 0 })
    }
    return out
  }, [filtered, range])

  const maxRevenue = Math.max(...series.map((s) => s.value), 1)

  const statusDist = useMemo(() => {
    const m = new Map<string, number>()
    for (const o of filtered) m.set(o.status, (m.get(o.status) ?? 0) + 1)
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }, [filtered])

  const payDist = useMemo(() => {
    const m = new Map<string, { count: number; total: number }>()
    for (const o of filtered) {
      if (o.status === 'cancelled') continue
      const cur = m.get(o.paymentMethod) ?? { count: 0, total: 0 }
      cur.count += 1
      cur.total += o.total
      m.set(o.paymentMethod, cur)
    }
    return [...m.entries()].sort((a, b) => b[1].total - a[1].total)
  }, [filtered])

  const topProducts = useMemo(() => {
    const m = new Map<string, { qty: number; revenue: number; name: string }>()
    for (const o of filtered) {
      if (o.status === 'cancelled') continue
      for (const it of o.items) {
        const cur = m.get(it.productId) ?? { qty: 0, revenue: 0, name: it.name }
        cur.qty += it.qty
        cur.revenue += it.price * it.qty
        m.set(it.productId, cur)
      }
    }
    return [...m.entries()].sort((a, b) => b[1].qty - a[1].qty).slice(0, 8)
  }, [filtered])

  const byCategory = useMemo(() => {
    const catOf = new Map(products.map((p) => [p.id, p.category]))
    const m = new Map<string, number>()
    for (const o of filtered) {
      if (o.status === 'cancelled') continue
      for (const it of o.items) {
        const c = catOf.get(it.productId) ?? 'other'
        m.set(c, (m.get(c) ?? 0) + it.price * it.qty)
      }
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)
  }, [filtered, products])

  if (orders.length === 0) {
    return (
      <div>
        <AdminPageHeader title="Analytics" subtitle="Demonstration order analytics" />
        <AdminEmptyState icon="pieChart2" title="No order data yet"
          text="Analytics populate once customers place demonstration orders." />
      </div>
    )
  }

  return (
    <div>
      <AdminPageHeader
        title="Analytics"
        subtitle="Demonstration metrics computed from local order data — not real traffic"
        actions={
          <div className="flex rounded-lg border border-border bg-surface p-1" role="group" aria-label="Date range">
            {(['7d', '30d', 'all'] as const).map((r) => (
              <button key={r} type="button" onClick={() => setRange(r)}
                className={`rounded-md px-3 py-1.5 text-xs font-extrabold capitalize transition-colors ${
                  range === r ? 'bg-primary text-primary-foreground' : 'text-foreground-secondary hover:text-foreground'
                }`}>
                {r === 'all' ? 'All time' : r}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 [&>*]:min-w-0">
        {[
          ['Revenue (excl. cancelled)', formatINR(stats.revenue)],
          ['Orders', String(stats.count)],
          ['Avg order value', formatINR(stats.aov)],
          ['Cancelled', String(stats.cancelled)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-border bg-surface p-4 shadow-xs">
            <p className="text-xs font-bold text-foreground-muted">{label}</p>
            <p className="mt-1 text-xl font-extrabold tabular-nums">{value}</p>
          </div>
        ))}
      </div>

      {/* Revenue trend */}
      <section className="mt-6 rounded-xl border border-border bg-surface p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <h2 className="font-extrabold">Revenue trend</h2>
          <Badge variant="outline">Simulated</Badge>
        </div>
        <div className="mt-4 flex h-48 items-end gap-1.5" role="img"
          aria-label={`Revenue trend: ${series.map((s) => `${s.label}: ${formatINR(s.value)}`).join(', ')}`}>
          {series.map((s) => (
            <div key={s.label} className="group relative flex h-full flex-1 flex-col justify-end" title={`${s.label}: ${formatINR(s.value)}`}>
              <div className="w-full rounded-t-sm bg-primary/80 transition-colors group-hover:bg-primary"
                style={{ height: `${Math.max(3, (s.value / maxRevenue) * 100)}%` }} />
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex justify-between text-[10px] font-bold text-foreground-muted">
          <span>{series[0]?.label}</span>
          <span>{series[series.length - 1]?.label}</span>
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
        {/* Status distribution */}
        <section className="rounded-xl border border-border bg-surface p-5 shadow-xs">
          <h2 className="font-extrabold">Order status</h2>
          <ul className="mt-4 space-y-2.5">
            {statusDist.map(([s, n]) => {
              const pct = (n / filtered.length) * 100
              return (
                <li key={s}>
                  <div className="flex justify-between text-sm">
                    <span className="font-semibold capitalize">{s.replace(/-/g, ' ')}</span>
                    <span className="tabular-nums text-foreground-muted">{n} · {pct.toFixed(0)}%</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-sunken">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                  </div>
                </li>
              )
            })}
          </ul>
        </section>

        {/* Payment distribution */}
        <section className="rounded-xl border border-border bg-surface p-5 shadow-xs">
          <h2 className="font-extrabold">Payment methods</h2>
          {payDist.length === 0 ? (
            <p className="mt-3 text-sm text-foreground-secondary">No paid orders in range.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {payDist.map(([method, d]) => (
                <li key={method} className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-subtle text-primary">
                    <AppIcon name={method === 'upi' ? 'mobile' : method === 'card' ? 'creditCards' : 'wallet'} size="md" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold capitalize">{method}</p>
                    <p className="text-xs text-foreground-muted">{d.count} order{d.count === 1 ? '' : 's'}</p>
                  </div>
                  <span className="text-sm font-extrabold tabular-nums">{formatINR(d.total)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
        {/* Best sellers */}
        <section className="rounded-xl border border-border bg-surface p-5 shadow-xs">
          <h2 className="font-extrabold">Best-selling products</h2>
          {topProducts.length === 0 ? (
            <p className="mt-3 text-sm text-foreground-secondary">No sales in range.</p>
          ) : (
            <AdminTable head={['Product', 'Units', 'Revenue']} minWidth={0}>
              {topProducts.map(([id, d]) => (
                <tr key={id}>
                  <Td className="max-w-56 truncate">{d.name}</Td>
                  <Td className="tabular-nums">{d.qty}</Td>
                  <Td className="font-bold tabular-nums">{formatINR(d.revenue)}</Td>
                </tr>
              ))}
            </AdminTable>
          )}
        </section>

        {/* Category performance */}
        <section className="rounded-xl border border-border bg-surface p-5 shadow-xs">
          <h2 className="font-extrabold">Category performance</h2>
          {byCategory.length === 0 ? (
            <p className="mt-3 text-sm text-foreground-secondary">No category sales in range.</p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {byCategory.map(([c, v]) => {
                const max = byCategory[0]?.[1] ?? 1
                return (
                  <li key={c}>
                    <div className="flex justify-between text-sm">
                      <span className="font-semibold capitalize">{c.replace(/-/g, ' ')}</span>
                      <span className="tabular-nums text-foreground-muted">{formatINR(v)}</span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-sunken">
                      <div className="h-full rounded-full bg-secondary" style={{ width: `${(v / max) * 100}%` }} />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
