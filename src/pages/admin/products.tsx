import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { AppIcon } from '@/components/common/AppIcon'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ProductImage } from '@/components/storefront/product-image'
import { formatINR } from '@/lib/currency'
import { discountPercent } from '@/types/product'
import type { Product } from '@/types/product'
import { useCatalogStore } from '@/stores/catalog-store'
import { useSettingsStore } from '@/stores/settings-store'
import {
  AdminPageHeader,
  AdminTable,
  Td,
  StatusBadge,
  AdminEmptyState,
  ConfirmDialog,
} from '@/components/admin/ui'
import { cn } from '@/lib/utils'

type StatusFilter = 'all' | 'active' | 'archived' | 'low-stock' | 'out-of-stock'

export function AdminProductsPage() {
  const products = useCatalogStore((s) => s.products)
  const categories = useCatalogStore((s) => s.categories)
  const archiveProduct = useCatalogStore((s) => s.archiveProduct)
  const restoreProduct = useCatalogStore((s) => s.restoreProduct)
  const deleteProduct = useCatalogStore((s) => s.deleteProduct)
  const duplicateProduct = useCatalogStore((s) => s.duplicateProduct)
  const lowStockThreshold = useSettingsStore((s) => s.lowStockThreshold)

  const [q, setQ] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [category, setCategory] = useState('')
  const [page, setPage] = useState(0)
  const [confirmDelete, setConfirmDelete] = useState<Product | null>(null)
  const perPage = 10

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    return products.filter((p) => {
      if (query && !`${p.name} ${p.brand} ${p.sku ?? ''} ${p.id}`.toLowerCase().includes(query)) return false
      if (status === 'active' && (p.status ?? 'active') !== 'active') return false
      if (status === 'archived' && (p.status ?? 'active') !== 'archived') return false
      if (status === 'low-stock' && !(p.stock > 0 && p.stock <= lowStockThreshold)) return false
      if (status === 'out-of-stock' && p.stock > 0) return false
      if (category && p.category !== category) return false
      return true
    })
  }, [products, q, status, category, lowStockThreshold])

  const pages = Math.max(1, Math.ceil(filtered.length / perPage))
  const safePage = Math.min(page, pages - 1)
  const rows = filtered.slice(safePage * perPage, safePage * perPage + perPage)

  const catName = (slug: string) => categories.find((c) => c.slug === slug)?.name ?? slug

  return (
    <div>
      <AdminPageHeader
        title="Products"
        subtitle={`${products.length} products in catalogue`}
        actions={
          <Link to="/admin/products/new">
            <Button size="sm"><AppIcon name="plus" size="sm" /> Add product</Button>
          </Link>
        }
      />

      {/* Filters */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <AppIcon name="search" size="sm" className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted" />
          <input
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(0) }}
            placeholder="Search name, SKU, brand…"
            className="field-input pl-9"
            aria-label="Search products"
          />
        </div>
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value as StatusFilter); setPage(0) }}
          className="field-input w-auto"
          aria-label="Filter by status"
        >
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="archived">Archived</option>
          <option value="low-stock">Low stock</option>
          <option value="out-of-stock">Out of stock</option>
        </select>
        <select
          value={category}
          onChange={(e) => { setCategory(e.target.value); setPage(0) }}
          className="field-input w-auto"
          aria-label="Filter by category"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>{c.name}</option>
          ))}
        </select>
        <span className="ml-auto text-sm font-semibold text-foreground-secondary">
          {filtered.length} result{filtered.length === 1 ? '' : 's'}
        </span>
      </div>

      {rows.length === 0 ? (
        <AdminEmptyState
          icon="boxClosed"
          title="No products match"
          text="Try a different search or filter."
          action={
            <Link to="/admin/products/new">
              <Button size="sm" variant="secondary"><AppIcon name="plus" size="sm" /> Add product</Button>
            </Link>
          }
        />
      ) : (
        <AdminTable
          head={['Product', 'SKU', 'Category', 'Price', 'Stock', 'Status', 'Actions']}
          minWidth={860}
        >
          {rows.map((p) => {
            const archived = (p.status ?? 'active') === 'archived'
            const discount = discountPercent(p)
            return (
              <tr key={p.id} className={cn(archived && 'opacity-60')}>
                <Td>
                  <div className="flex items-center gap-3">
                    <div className="h-11 w-11 shrink-0 overflow-hidden rounded-md border border-border bg-surface-sunken">
                      <ProductImage src={p.image} alt="" className="h-full w-full" />
                    </div>
                    <div className="min-w-0">
                      <Link to={`/admin/products/${p.id}/edit`} className="block max-w-56 truncate font-bold hover:text-primary">
                        {p.name}
                      </Link>
                      <p className="text-xs text-foreground-muted">{p.brand}</p>
                    </div>
                  </div>
                </Td>
                <Td className="whitespace-nowrap text-xs text-foreground-secondary">{p.sku ?? p.id}</Td>
                <Td className="whitespace-nowrap text-xs">{catName(p.category)}</Td>
                <Td className="whitespace-nowrap">
                  <span className="font-bold tabular-nums">{formatINR(p.price)}</span>
                  {discount > 0 && (
                    <span className="ml-1.5 text-xs font-semibold text-success">−{discount}%</span>
                  )}
                </Td>
                <Td>
                  <span
                    className={cn(
                      'font-bold tabular-nums',
                      p.stock <= 0 ? 'text-error' : p.stock <= lowStockThreshold ? 'text-warning' : '',
                    )}
                  >
                    {p.stock}
                  </span>
                  {p.stock <= 0 && <Badge variant="error" className="ml-1.5">Out</Badge>}
                  {p.stock > 0 && p.stock <= lowStockThreshold && <Badge variant="warning" className="ml-1.5">Low</Badge>}
                </Td>
                <Td>
                  <StatusBadge status={archived ? 'archived' : 'active'} />
                </Td>
                <Td>
                  <div className="flex items-center gap-1">
                    <Link
                      to={`/admin/products/${p.id}/edit`}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-foreground-secondary hover:bg-surface-sunken hover:text-foreground"
                      aria-label={`Edit ${p.name}`}
                      title="Edit"
                    >
                      <AppIcon name="pencil" size="sm" />
                    </Link>
                    <button
                      type="button"
                      className="flex h-8 w-8 items-center justify-center rounded-md text-foreground-secondary hover:bg-surface-sunken hover:text-foreground"
                      aria-label={`Duplicate ${p.name}`}
                      title="Duplicate"
                      onClick={() => {
                        const copy = duplicateProduct(p.id)
                        if (copy) toast.success(`Duplicated as “${copy.name}”`)
                      }}
                    >
                      <AppIcon name="plusCircle" size="sm" />
                    </button>
                    {archived ? (
                      <button
                        type="button"
                        className="flex h-8 w-8 items-center justify-center rounded-md text-success hover:bg-success-subtle"
                        aria-label={`Restore ${p.name}`}
                        title="Restore"
                        onClick={() => { restoreProduct(p.id); toast.success('Product restored') }}
                      >
                        <AppIcon name="refreshCircle1Clockwise" size="sm" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="flex h-8 w-8 items-center justify-center rounded-md text-foreground-secondary hover:bg-surface-sunken hover:text-foreground"
                        aria-label={`Archive ${p.name}`}
                        title="Archive"
                        onClick={() => { archiveProduct(p.id); toast.info('Product archived') }}
                      >
                        <AppIcon name="archive" size="sm" />
                      </button>
                    )}
                    <button
                      type="button"
                      className="flex h-8 w-8 items-center justify-center rounded-md text-error hover:bg-error-subtle"
                      aria-label={`Delete ${p.name}`}
                      title="Delete"
                      onClick={() => setConfirmDelete(p)}
                    >
                      <AppIcon name="trash3" size="sm" />
                    </button>
                  </div>
                </Td>
              </tr>
            )
          })}
        </AdminTable>
      )}

      {/* Pagination */}
      {pages > 1 && (
        <div className="mt-4 flex items-center justify-between">
          <p className="text-sm text-foreground-secondary">
            Page {safePage + 1} of {pages}
          </p>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" disabled={safePage === 0} onClick={() => setPage(safePage - 1)}>
              <AppIcon name="chevronLeft" size="sm" /> Previous
            </Button>
            <Button variant="secondary" size="sm" disabled={safePage >= pages - 1} onClick={() => setPage(safePage + 1)}>
              Next <AppIcon name="chevronRight" size="sm" />
            </Button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        title="Delete product?"
        message={`“${confirmDelete?.name}” will be permanently removed from the catalogue. Past orders keep their item snapshots. This cannot be undone.`}
        confirmLabel="Delete product"
        destructive
        onConfirm={() => {
          if (confirmDelete) {
            deleteProduct(confirmDelete.id)
            toast.success('Product deleted')
          }
        }}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  )
}
