import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { AppIcon } from '@/components/common/AppIcon'
import { Button } from '@/components/ui/button'
import { ProductCard } from '@/components/storefront/product-card'
import { useWishlistStore } from '@/stores/wishlist-store'
import { useCartStore } from '@/stores/cart-store'
import { formatINR } from '@/lib/currency'

export function WishlistPage() {
  const items = useWishlistStore((s) => s.items)
  const remove = useWishlistStore((s) => s.remove)
  const clear = useWishlistStore((s) => s.clear)

  const moveAllToCart = () => {
    const { addItem } = useCartStore.getState()
    items.forEach((p) =>
      addItem({
        productId: p.id,
        slug: p.slug,
        name: p.name,
        brand: p.brand,
        price: p.price,
        compareAtPrice: p.mrp > p.price ? p.mrp : undefined,
        image: p.image,
        qty: 1,
        maxQty: p.stock,
      }),
    )
    toast.success(`${items.length} items moved to cart`)
    clear()
  }

  return (
    <div className="container-page py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">My Wishlist</h1>
          <p className="mt-1 text-sm text-foreground-secondary">
            {items.length} {items.length === 1 ? 'item' : 'items'} saved for later
          </p>
        </div>
        {items.length > 0 && (
          <div className="flex gap-2">
            <Button variant="secondary" onClick={moveAllToCart}>
              <AppIcon name="cart" size="sm" /> Move all to cart
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                clear()
                toast.info('Wishlist cleared')
              }}
            >
              Clear all
            </Button>
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-5 rounded-xl border border-dashed border-border-strong py-24 text-center">
          <span className="flex h-24 w-24 items-center justify-center rounded-full bg-surface-sunken">
            <AppIcon name="heart" size={48} className="text-foreground-muted" />
          </span>
          <div>
            <h2 className="text-xl font-extrabold">Your wishlist is empty</h2>
            <p className="mt-2 text-foreground-secondary">
              Save items you love and find them here anytime.
            </p>
          </div>
          <Link to="/products">
            <Button size="lg">Discover products</Button>
          </Link>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {items.map((p) => (
            <li key={p.id} className="relative">
              <ProductCard product={p} />
              <button
                type="button"
                onClick={() => {
                  remove(p.id)
                  toast.info('Removed from wishlist')
                }}
                aria-label={`Remove ${p.name} from wishlist`}
                className="absolute right-14 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-surface/90 text-foreground-muted shadow-sm backdrop-blur-sm hover:text-error"
              >
                <AppIcon name="close" size="sm" />
              </button>
              <p className="sr-only">{formatINR(p.price)}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
