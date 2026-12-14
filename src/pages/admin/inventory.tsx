import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { AppIcon } from '@/components/common/AppIcon'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ProductImage } from '@/components/storefront/product-image'
import { useCatalogStore } from '@/stores/catalog-store'
import { useSettingsStore } from '@/stores/settings-store'
import { AdminPageHeader, AdminTable, Td, AdminEmptyState } from '@/components/admin/ui'
import { cn } from '@/lib/utils'

type StockFilter = 'all' | 'in' | 'low' | 'out'

export function AdminInventoryPage() {
  const products = useCatalogStore((s) => s.products)
  const categories = useCatalogStore((s) => s.categories)
  const updateProduct = useCatalogStore((s) => s.updateProduct)
  const threshold = useSettingsStore((s) => s.lowStockThreshold)

  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<StockFilter>('all')
  const [category, setCategory] = useState('')
  const [adjusting, setAdjusting] = useState<string | null>(null)
  const [adjustQty, setAdjustQty] = useState('')
  const [adjustNote, setAdjustNote] = useState('')

  const rows = useMemo(() => {
    const query = q.trim().toLowerCase()
    return products.filter((p) => {
      if (query && !`${p.name} ${p.sku ?? ''} ${p.brand}`.toLowerCase().includes(query)) return false
      if (category && p.category !== category) return false
      if (filter === 'in' && p.stock <= threshold) return false
      if (filter === 'low' && !(p.stock > 0 && p.stock <= threshold)) return false
      if (filter === 'out' && p.stock > 0) return false
      return true
    })
  }, [products, q, filter, category, threshold])

  const counts = useMemo(() => ({
    in: products.filter((p) => p.stock > threshold).length,
    low: products.filter((p) => p.stock > 0 && p.stock <= threshold).length,
    out: products.filter((p) => p.stock <= 0).length,
  }), [products, threshold])

  const applyAdjustment = (productId: string) => {
    const delta = parseInt(adjustQty, 10)
    if (!Number.isFinite(delta) || delta === 0) {
      toast.error('Enter a non-zero adjustment (+/-)')
      return
    }
    const p = products.find((x) => x.id === productId)
    if (!p) return
    const next = Math.max(0, p.stock + delta)
    updateProduct(productId, { stock: next })
    toast.success(`${p.name}: stock ${p.stock} → ${next}${adjustNote ? ` (${adjustNote})` : ''}`)
    setAdjusting(null)
    setAdjustQty('')
    setAdjustNote('')
  }

  const catName = (slug: string) => categories.find((c) => c.slug === slug)?.name ?? slug

  return (
    <div>
      <AdminPageHeader
        title="Inventory"
        subtitle={`Low-stock threshold: ${threshold} units (configurable in settings)`}
      />

      <div className="mb-4 grid grid-cols-3 gap-3 sm:max-w-md">
        {([
          ['in', 'In stock', counts.in, 'text-success'],
          ['low', 'Low stock', counts.low, 'text-warning'],
          ['out', 'Out of stock', counts.out, 'text-error'],
        ] as const).map(([key, label, value, tone]) => (
          <button key={key} type="button" onClick={() => setFilter(filter === key ? 'all' : key)}
            className={cn(
              'rounded-xl border bg-surface p-3 text-left shadow-xs transition-colors',
              filter === key ? 'border-primary' : 'border-border hover:border-border-strong',
            )}>
            <p className={cn('text-xl font-extrabold tabular-nums', tone)}>{value}</p>
            <p className="text-xs font-semibold text-foreground-muted">{label}</p>
          </button>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <AppIcon name="search" size="sm" className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products…"
            className="field-input pl-9" aria-label="Search inventory" />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="field-input w-auto"
          aria-label="Filter by category">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
        <span className="ml-auto text-sm font-semibold text-foreground-secondary">{rows.length} products</span>
      </div>

      {rows.length === 0 ? (
        <AdminEmptyState icon="boxClosed" title="No inventory items" text="Products will appear here." />
      ) : (
        <AdminTable head={['Product', 'SKU', 'Category', 'Stock', 'Status', 'Adjust']} minWidth={760}>
          {rows.map((p) => {
            const out = p.stock <= 0
            const low = !out && p.stock <= threshold
            return (
              <tr key={p.id}>
                <Td>
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md border border-border">
                      <ProductImage src={p.image} alt="" className="h-full w-full" />
                    </div>
                    <Link to={`/admin/products/${p.id}/edit`} className="max-w-56 truncate font-bold hover:text-primary">
                      {p.name}
                    </Link>
                  </div>
                </Td>
                <Td className="text-xs text-foreground-secondary">{p.sku ?? p.id}</Td>
                <Td className="text-xs">{catName(p.category)}</Td>
                <Td>
                  <span className={cn('text-base font-extrabold tabular-nums', out ? 'text-error' : low ? 'text-warning' : '')}>
                    {p.stock}
                  </span>
                </Td>
                <Td>
                  {out ? <Badge variant="error">Out of stock</Badge> : low ? <Badge variant="warning">Low stock</Badge> : <Badge variant="success">In stock</Badge>}
                </Td>
                <Td>
                  {adjusting === p.id ? (
                    <div className="flex items-center gap-1.5">
                      <input value={adjustQty} onChange={(e) => setAdjustQty(e.target.value)}
                        placeholder="+/- qty" inputMode="numeric"
                        className="field-input h-8 w-20 px-2 text-sm tabular-nums" aria-label="Adjustment quantity" />
                      <Button size="sm" onClick={() => applyAdjustment(p.id)}>Apply</Button>
                      <Button size="sm" variant="ghost" onClick={() => setAdjusting(null)}>✕</Button>
                    </div>
                  ) : (
                    <Button size="sm" variant="secondary" onClick={() => { setAdjusting(p.id); setAdjustNote('') }}>
                      <AppIcon name="plusCircle" size="sm" /> Adjust
                    </Button>
                  )}
                </Td>
              </tr>
            )
          })}
        </AdminTable>
      )}

      {adjusting && (
        <p className="mt-3 text-xs text-foreground-muted">
          Adjustments are applied immediately and are reflected on the storefront. Stock can never go below 0.
        </p>
      )}
    </div>
  )
}
