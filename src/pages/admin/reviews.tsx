import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { AppIcon } from '@/components/common/AppIcon'
import { useReviewStore } from '@/stores/review-store'
import { useCatalogStore } from '@/stores/catalog-store'
import type { ReviewStatus } from '@/types/admin'
import { RatingStars } from '@/components/storefront/rating-stars'
import { AdminPageHeader, AdminTable, Td, AdminEmptyState, StatusBadge, ConfirmDialog } from '@/components/admin/ui'
import { cn } from '@/lib/utils'

export function AdminReviewsPage() {
  const reviews = useReviewStore((s) => s.reviews)
  const products = useCatalogStore((s) => s.products)
  const setStatus = useReviewStore((s) => s.setStatus)
  const deleteReview = useReviewStore((s) => s.deleteReview)

  const [q, setQ] = useState('')
  const [status, setStatusFilter] = useState<ReviewStatus | 'all'>('all')
  const [rating, setRating] = useState('')
  const [productId, setProductId] = useState('')
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)

  const productName = (id: string) => products.find((p) => p.id === id)?.name ?? id

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    return reviews.filter((r) => {
      if (status !== 'all' && r.status !== status) return false
      if (rating && r.rating !== Number(rating)) return false
      if (productId && r.productId !== productId) return false
      if (query && !`${r.customerName} ${r.text} ${productName(r.productId)}`.toLowerCase().includes(query)) return false
      return true
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reviews, q, status, rating, productId, products])

  const counts = useMemo(() => ({
    approved: reviews.filter((r) => r.status === 'approved').length,
    pending: reviews.filter((r) => r.status === 'pending').length,
    hidden: reviews.filter((r) => r.status === 'hidden').length,
  }), [reviews])

  return (
    <div>
      <AdminPageHeader title="Reviews" subtitle="Moderate customer product reviews" />

      <div className="mb-4 flex flex-wrap gap-2">
        {([
          ['all', 'All', reviews.length],
          ['pending', 'Pending', counts.pending],
          ['approved', 'Approved', counts.approved],
          ['hidden', 'Hidden', counts.hidden],
        ] as const).map(([key, label, n]) => (
          <button key={key} type="button" onClick={() => setStatusFilter(key)}
            className={cn(
              'rounded-full border px-3.5 py-1.5 text-sm font-bold transition-colors',
              status === key ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-surface text-foreground-secondary hover:border-foreground-muted',
            )}>
            {label} ({n})
          </button>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <AppIcon name="search" size="sm" className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search reviews…"
            className="field-input pl-9" aria-label="Search reviews" />
        </div>
        <select value={rating} onChange={(e) => setRating(e.target.value)} className="field-input w-auto" aria-label="Filter by rating">
          <option value="">All ratings</option>
          {[5, 4, 3, 2, 1].map((r) => <option key={r} value={r}>{r} stars</option>)}
        </select>
        <select value={productId} onChange={(e) => setProductId(e.target.value)} className="field-input w-auto" aria-label="Filter by product">
          <option value="">All products</option>
          {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <AdminEmptyState icon="starFill" title="No reviews" text="Reviews will appear here for moderation." />
      ) : (
        <AdminTable head={['Review', 'Product', 'Rating', 'Status', 'Date', 'Actions']} minWidth={780}>
          {filtered.map((r) => (
            <tr key={r.id} className={cn(r.status === 'hidden' && 'opacity-60')}>
              <Td className="max-w-72">
                <p className="font-bold">{r.customerName}</p>
                <p className="mt-0.5 line-clamp-2 text-xs text-foreground-secondary">{r.text}</p>
              </Td>
              <Td className="max-w-44 truncate text-xs">{productName(r.productId)}</Td>
              <Td><RatingStars rating={r.rating} size="xs" /></Td>
              <Td><StatusBadge status={r.status} /></Td>
              <Td className="whitespace-nowrap text-xs text-foreground-secondary">
                {new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </Td>
              <Td>
                <div className="flex items-center gap-1">
                  {r.status !== 'approved' && (
                    <button type="button" onClick={() => { setStatus(r.id, 'approved'); toast.success('Review approved') }}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-success hover:bg-success-subtle"
                      aria-label="Approve review" title="Approve">
                      <AppIcon name="checkmarkCircle" size="sm" />
                    </button>
                  )}
                  {r.status !== 'hidden' && (
                    <button type="button" onClick={() => { setStatus(r.id, 'hidden'); toast.info('Review hidden') }}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-foreground-secondary hover:bg-surface-sunken"
                      aria-label="Hide review" title="Hide">
                      <AppIcon name="archive" size="sm" />
                    </button>
                  )}
                  {r.status !== 'pending' && (
                    <button type="button" onClick={() => { setStatus(r.id, 'pending'); toast.info('Review set to pending') }}
                      className="flex h-8 items-center rounded-md px-2 text-xs font-bold text-foreground-secondary hover:bg-surface-sunken"
                      title="Mark pending">
                      Pending
                    </button>
                  )}
                  <button type="button" onClick={() => setConfirmDelete(r.id)}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-error hover:bg-error-subtle"
                    aria-label="Delete review" title="Delete">
                    <AppIcon name="trash3" size="sm" />
                  </button>
                </div>
              </Td>
            </tr>
          ))}
        </AdminTable>
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        title="Delete review?"
        message="This review will be permanently removed."
        confirmLabel="Delete review"
        destructive
        onConfirm={() => {
          if (confirmDelete) { deleteReview(confirmDelete); toast.success('Review deleted') }
        }}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  )
}
