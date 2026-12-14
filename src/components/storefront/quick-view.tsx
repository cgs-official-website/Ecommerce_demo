import { toast } from 'sonner'
import type { Product } from '@/types/product'
import { formatINR } from '@/lib/currency'
import { ProductImage } from './product-image'
import { RatingStars } from './rating-stars'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { AppIcon } from '@/components/common/AppIcon'
import { useCartStore } from '@/stores/cart-store'
import { discountPercent } from '@/types/product'

export function QuickViewModal({
  product,
  onClose,
}: {
  product: Product | null
  onClose: () => void
}) {
  if (!product) return null
  const discount = discountPercent(product)
  const outOfStock = product.stock <= 0

  return (
    <div
      className="fixed inset-0 z-(--z-modal) flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view: ${product.name}`}
    >
      <button
        type="button"
        aria-label="Close quick view"
        onClick={onClose}
        className="absolute inset-0 bg-overlay"
      />
      <div className="animate-scale-in relative grid w-full max-w-3xl overflow-hidden rounded-2xl border border-border bg-surface shadow-xl md:grid-cols-2">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-surface/90 shadow-sm"
        >
          <AppIcon name="close" size="md" />
        </button>
        <ProductImage src={product.image} alt={product.name} className="aspect-square md:aspect-auto md:h-full" />
        <div className="flex flex-col gap-3 p-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-foreground-muted">
            {product.brand}
          </p>
          <h3 className="text-lg font-bold leading-snug">{product.name}</h3>
          <div className="flex items-center gap-2">
            <RatingStars rating={product.rating} />
            <span className="text-xs text-foreground-muted">
              {product.rating} · {product.reviewCount.toLocaleString('en-IN')} reviews
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-extrabold tabular-nums text-price">
              {formatINR(product.price)}
            </span>
            {discount > 0 && (
              <>
                <span className="text-sm text-foreground-muted line-through tabular-nums">
                  {formatINR(product.mrp)}
                </span>
                <Badge variant="discount">{discount}% OFF</Badge>
              </>
            )}
          </div>
          <p className="line-clamp-4 text-sm text-foreground-secondary">{product.description}</p>
          <div className="mt-auto flex flex-col gap-2 pt-2">
            <Button
              disabled={outOfStock}
              onClick={() => {
                useCartStore.getState().addItem({
                  productId: product.id,
                  slug: product.slug,
                  name: product.name,
                  brand: product.brand,
                  price: product.price,
                  compareAtPrice: product.mrp > product.price ? product.mrp : undefined,
                  image: product.image,
                  qty: 1,
                  maxQty: product.stock,
                })
                toast.success('Added to cart', { description: product.name })
                onClose()
              }}
            >
              <AppIcon name="cart" size="sm" />
              {outOfStock ? 'Out of stock' : 'Add to cart'}
            </Button>
            <Button variant="secondary" onClick={onClose}>
              View full details
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
