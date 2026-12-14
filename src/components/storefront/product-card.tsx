import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import type { Product } from '@/types/product'
import { discountPercent } from '@/types/product'
import { formatINR } from '@/lib/currency'
import { cn } from '@/lib/utils'
import { ProductImage } from './product-image'
import { RatingStars } from './rating-stars'
import { Badge } from '@/components/ui/badge'
import { AppIcon } from '@/components/common/AppIcon'
import { Button } from '@/components/ui/button'
import { useCartStore } from '@/stores/cart-store'
import { useWishlistStore } from '@/stores/wishlist-store'

const BADGE_LABEL: Record<string, string> = {
  bestseller: 'Best Seller',
  new: 'New',
  deal: 'Deal',
  featured: 'Featured',
  trending: 'Trending',
}

function badgeLabel(b: string): string {
  return BADGE_LABEL[b] ?? b
}

function addToCart(product: Product, qty = 1) {
  useCartStore.getState().addItem({
    productId: product.id,
    slug: product.slug,
    name: product.name,
    brand: product.brand,
    price: product.price,
    compareAtPrice: product.mrp > product.price ? product.mrp : undefined,
    image: product.image,
    qty,
    maxQty: product.stock,
  })
  toast.success(`${product.name} added to cart`, {
    description: formatINR(product.price * qty),
  })
}

export function ProductCard({
  product,
  className,
  onQuickView,
}: {
  product: Product
  className?: string
  onQuickView?: (p: Product) => void
}) {
  const wishlist = useWishlistStore()
  const wished = wishlist.has(product.id)
  const discount = discountPercent(product)
  const outOfStock = product.stock <= 0

  return (
    <article
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-xl border border-border bg-surface',
        'shadow-xs transition-[box-shadow,transform] duration-300 ease-out',
        'hover:-translate-y-1 hover:shadow-lg',
        className,
      )}
    >
      <Link
        to={`/product/${product.slug}`}
        className="relative block aspect-square overflow-hidden bg-surface-sunken"
        aria-label={product.name}
      >
        <ProductImage
          src={product.image}
          alt={product.name}
          className="h-full w-full"
          imgClassName="transition-transform duration-500 ease-out group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {product.badges?.slice(0, 2).map((b) => (
            <Badge key={b} variant={b === 'deal' ? 'discount' : 'primary'} className="shadow-sm">
              {badgeLabel(b)}
            </Badge>
          ))}
          {discount > 0 && (
            <Badge variant="discount" className="shadow-sm">
              {discount}% OFF
            </Badge>
          )}
        </div>
        <button
          type="button"
          aria-label={wished ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          aria-pressed={wished}
          onClick={(e) => {
            e.preventDefault()
            wishlist.toggle(product)
            toast[wished ? 'info' : 'success'](
              wished ? 'Removed from wishlist' : 'Saved to wishlist',
            )
          }}
          className={cn(
            'absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full',
            'bg-surface/90 shadow-sm backdrop-blur-sm transition-colors duration-200',
            'hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          )}
        >
          <AppIcon
            name={wished ? 'heartFill' : 'heart'}
            size="md"
            className={wished ? 'text-error' : 'text-foreground-secondary'}
          />
        </button>
        {outOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-overlay/60">
            <Badge variant="default" className="bg-surface text-foreground">
              Out of stock
            </Badge>
          </div>
        )}
        {onQuickView && !outOfStock && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault()
              onQuickView(product)
            }}
            className={cn(
              'absolute inset-x-3 bottom-3 flex h-10 items-center justify-center gap-2 rounded-lg',
              'bg-surface/95 text-sm font-bold text-foreground shadow-md backdrop-blur-sm',
              'translate-y-2 opacity-0 transition-all duration-200',
              'group-hover:translate-y-0 group-hover:opacity-100',
              'focus-visible:translate-y-0 focus-visible:opacity-100',
              'hover:bg-primary hover:text-primary-foreground',
            )}
          >
            <AppIcon name="eye" size="sm" />
            Quick view
          </button>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-foreground-muted">
          {product.brand}
        </p>
        <Link
          to={`/product/${product.slug}`}
          className="line-clamp-2 text-sm font-semibold leading-snug text-foreground hover:text-primary"
        >
          {product.name}
        </Link>
        <div className="flex items-center gap-1.5">
          <RatingStars rating={product.rating} size="xs" />
          <span className="text-xs text-foreground-muted">({product.reviewCount.toLocaleString('en-IN')})</span>
        </div>
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <div className="flex flex-col">
            <span className="text-base font-extrabold tabular-nums text-price">
              {formatINR(product.price)}
            </span>
            {discount > 0 && (
              <span className="text-xs text-foreground-muted line-through tabular-nums">
                {formatINR(product.mrp)}
              </span>
            )}
          </div>
          <Button
            size="sm"
            variant={outOfStock ? 'secondary' : 'primary'}
            disabled={outOfStock}
            onClick={() => addToCart(product)}
            aria-label={`Add ${product.name} to cart`}
            className="shrink-0"
          >
            <AppIcon name="cart" size="sm" />
            <span className="hidden sm:inline">Add</span>
          </Button>
        </div>
      </div>
    </article>
  )
}
