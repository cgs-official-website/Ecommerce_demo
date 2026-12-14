import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { motion } from 'motion/react'
import { useCatalog } from '@/hooks/use-catalog'
import { useReviewStore } from '@/stores/review-store'
import { useAuthStore } from '@/stores/auth-store'
import { discountPercent } from '@/types/product'
import type { Product } from '@/types/product'
import { formatINR } from '@/lib/currency'
import { cn } from '@/lib/utils'
import { ProductImage } from '@/components/storefront/product-image'
import { RatingStars } from '@/components/storefront/rating-stars'
import { ProductCard } from '@/components/storefront/product-card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { AppIcon, type IconName } from '@/components/common/AppIcon'
import { useCartStore } from '@/stores/cart-store'
import { useWishlistStore } from '@/stores/wishlist-store'
import { useRecentStore } from '@/stores/recent-store'
import { useSettingsStore } from '@/stores/settings-store'

const REVIEWERS = [
  ['Aarav Sharma', 'Mumbai'],
  ['Priya Nair', 'Bengaluru'],
  ['Rohan Mehta', 'Delhi'],
  ['Sneha Iyer', 'Chennai'],
  ['Karan Patel', 'Ahmedabad'],
  ['Ananya Rao', 'Hyderabad'],
] as const

const REVIEW_TEXTS = [
  'Exactly as described. Quality is excellent for the price.',
  'Delivered quickly and well packed. Very happy with the purchase.',
  'Great product, works as expected. Would recommend.',
  'Good value for money. The build quality feels premium.',
  'Fast delivery and genuine product. Satisfied with the experience.',
  'Does what it promises. Minor quirks but overall good.',
] as const

function generatedReviews(product: Product) {
  const count = Math.min(product.reviewCount, 500)
  const n = Math.min(6, Math.max(2, Math.round(count / 120)))
  return Array.from({ length: n }, (_, i) => {
    const reviewer = REVIEWERS[i % REVIEWERS.length] ?? (['Customer', 'India'] as const)
    const [name, city] = reviewer
    const rating = Math.min(5, Math.max(3, Math.round(product.rating + ((i % 3) - 1) * 0.4)))
    return {
      id: `${product.id}-r${i}`,
      name,
      city,
      rating,
      text: REVIEW_TEXTS[(i + product.id.length) % REVIEW_TEXTS.length] ?? '',
      date: new Date(Date.now() - i * 9 * 86_400_000).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
      verified: i % 4 !== 3,
      demo: true,
    }
  })
}

function relatedProducts(product: Product, pool: Product[], limit = 8): Product[] {
  return pool
    .filter((p) => p.id !== product.id && p.category === product.category)
    .concat(pool.filter((p) => p.id !== product.id && p.category !== product.category))
    .slice(0, limit)
}

export function ProductDetailPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const catalog = useCatalog()
  const product = slug ? catalog.visible.find((p) => p.slug === slug) : undefined
  const session = useAuthStore((s) => s.session)
  const addReview = useReviewStore((s) => s.addReview)
  const storeReviews = useReviewStore((s) => s.reviews)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewText, setReviewText] = useState('')
  const [showReviewForm, setShowReviewForm] = useState(false)
  const [selectedImage, setSelectedImage] = useState(0)
  const [qty, setQty] = useState(1)
  const [variantSel, setVariantSel] = useState<Record<string, string>>({})
  const [pin, setPin] = useState('')
  const [pinChecked, setPinChecked] = useState(false)
  const wishlist = useWishlistStore()
  const recent = useRecentStore()
  const settings = useSettingsStore()

  useEffect(() => {
    if (product) recent.push(product)
  }, [product?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Reset local state when navigating between products (render-time adjustment).
  const [prevProductId, setPrevProductId] = useState(product?.id)
  if (product && prevProductId !== product.id) {
    setPrevProductId(product.id)
    setSelectedImage(0)
    setQty(1)
    setVariantSel({})
    setPin('')
    setPinChecked(false)
  }

  const related = useMemo(
    () => (product ? relatedProducts(product, catalog.visible, 8) : []),
    [product, catalog.visible],
  )
  const recentItems = useRecentStore((s) => s.items).filter((p) => p.id !== product?.id).slice(0, 8)
  const reviews = useMemo(() => {
    if (!product) return []
    const approved = storeReviews
      .filter((r) => r.productId === product.id && r.status === 'approved')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((r) => ({
        id: r.id,
        name: r.customerName,
        city: 'India',
        rating: r.rating,
        text: r.text,
        date: new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
        verified: false,
        demo: false,
      }))
    // Fall back to generated demo reviews when the shared store has none for this product.
    return approved.length ? approved : generatedReviews(product)
  }, [product, storeReviews])

  if (!product) {
    return (
      <div className="container-page flex flex-col items-center gap-4 py-24 text-center">
        <AppIcon name="search" size="xl" className="text-foreground-muted" />
        <h1 className="text-2xl font-extrabold">Product not found</h1>
        <p className="text-foreground-secondary">The product you're looking for doesn't exist.</p>
        <Link to="/products">
          <Button>Browse all products</Button>
        </Link>
      </div>
    )
  }

  const discount = discountPercent(product)
  const outOfStock = product.stock <= 0
  const wished = wishlist.has(product.id)
  const category = catalog.categories.find((c) => c.slug === product.category)
  const images = [product.image, '/images/fallback.svg']

  const addToCart = (thenCheckout = false) => {
    if (outOfStock) return
    const firstVariant = product.variants?.[0]
    const variant = firstVariant
      ? {
          label: firstVariant.label,
          value: variantSel[firstVariant.label] ?? firstVariant.options[0] ?? 'Default',
        }
      : undefined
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
      variant,
    })
    toast.success(`${product.name} added to cart`)
    if (thenCheckout) navigate('/checkout')
  }

  const checkPin = () => {
    if (!/^\d{6}$/.test(pin)) {
      toast.error('Enter a valid 6-digit PIN code')
      return
    }
    setPinChecked(true)
    toast.success('Delivery available to this PIN code')
  }

  const ratingDist = [68, 18, 8, 4, 2]

  return (
    <div className="container-page py-6">
      <nav aria-label="Breadcrumb" className="mb-5 text-sm text-foreground-muted">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li><Link to="/" className="hover:text-primary">Home</Link></li>
          <li aria-hidden="true"><AppIcon name="chevronRight" size={12} /></li>
          {category && (
            <>
              <li><Link to={`/category/${category.slug}`} className="hover:text-primary">{category.name}</Link></li>
              <li aria-hidden="true"><AppIcon name="chevronRight" size={12} /></li>
            </>
          )}
          <li className="max-w-56 truncate font-semibold text-foreground">{product.name}</li>
        </ol>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        {/* Gallery */}
        <div className="space-y-3">
          <div className="relative overflow-hidden rounded-2xl border border-border bg-surface-sunken">
            <ProductImage
              src={images[selectedImage] ?? product.image}
              alt={product.name}
              className="aspect-square"
              imgClassName="object-cover"
            />
            <div className="absolute left-4 top-4 flex flex-col gap-1.5">
              {product.badges?.slice(0, 2).map((b) => (
                <Badge key={b} variant={b === 'deal' ? 'discount' : 'primary'}>
                  {b === 'bestseller' ? 'Best Seller' : b === 'new' ? 'New' : b === 'deal' ? 'Deal' : b === 'trending' ? 'Trending' : 'Featured'}
                </Badge>
              ))}
              {discount > 0 && <Badge variant="discount">{discount}% OFF</Badge>}
            </div>
          </div>
          <div className="flex gap-3">
            {images.map((img, i) => (
              <button
                key={img}
                type="button"
                onClick={() => setSelectedImage(i)}
                aria-label={`View image ${i + 1}`}
                aria-pressed={selectedImage === i}
                className={cn(
                  'h-20 w-20 overflow-hidden rounded-lg border-2 transition-colors',
                  selectedImage === i ? 'border-primary' : 'border-border hover:border-border-strong',
                )}
              >
                <ProductImage src={img} alt="" className="h-full w-full" />
              </button>
            ))}
          </div>
        </div>

        {/* Info */}
        <div className="flex flex-col gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-wide text-foreground-muted">
              {product.brand}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
              {product.name}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span className="flex items-center gap-1.5">
              <RatingStars rating={product.rating} />
              <span className="font-bold">{product.rating}</span>
            </span>
            <span className="text-foreground-muted">
              {product.reviewCount.toLocaleString('en-IN')} ratings & reviews
            </span>
            <span className={cn('font-semibold', outOfStock ? 'text-error' : 'text-success')}>
              {outOfStock ? 'Out of stock' : product.stock < 10 ? `Only ${product.stock} left` : 'In stock'}
            </span>
          </div>

          <div className="rounded-xl border border-border bg-surface p-5 shadow-xs">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-extrabold tabular-nums text-price">
                {formatINR(product.price)}
              </span>
              {discount > 0 && (
                <>
                  <span className="text-lg text-foreground-muted line-through tabular-nums">
                    {formatINR(product.mrp)}
                  </span>
                  <Badge variant="discount" className="text-sm">{discount}% off</Badge>
                </>
              )}
            </div>
            <p className="mt-1 text-xs text-foreground-muted">
              Inclusive of all taxes · Free delivery above ₹{settings.freeDeliveryAbove.toLocaleString('en-IN')}
            </p>
          </div>

          {/* Variants */}
          {product.variants?.map((v) => (
            <fieldset key={v.label}>
              <legend className="mb-2 text-sm font-bold">
                {v.label}:{' '}
                <span className="font-semibold text-foreground-secondary">
                  {variantSel[v.label] ?? v.options[0] ?? 'Default'}
                </span>
              </legend>
              <div className="flex flex-wrap gap-2">
                {v.options.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setVariantSel((s) => ({ ...s, [v.label]: opt }))}
                    aria-pressed={(variantSel[v.label] ?? v.options[0]) === opt}
                    className={cn(
                      'rounded-lg border px-4 py-2 text-sm font-semibold transition-colors',
                      (variantSel[v.label] ?? v.options[0]) === opt
                        ? 'border-primary bg-primary-subtle text-foreground'
                        : 'border-border-strong bg-surface text-foreground-secondary hover:border-foreground-muted',
                    )}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </fieldset>
          ))}

          {/* Qty + actions */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-lg border border-border-strong">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="flex h-12 w-11 items-center justify-center rounded-l-lg hover:bg-surface-sunken"
              >
                <AppIcon name="minus" size="sm" />
              </button>
              <span className="w-10 text-center text-base font-extrabold tabular-nums" aria-live="polite">
                {qty}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                disabled={qty >= product.stock}
                className="flex h-12 w-11 items-center justify-center rounded-r-lg hover:bg-surface-sunken disabled:opacity-40"
              >
                <AppIcon name="plus" size="sm" />
              </button>
            </div>
            <Button
              size="lg"
              disabled={outOfStock}
              onClick={() => addToCart()}
              className="flex-1 sm:flex-none"
            >
              <AppIcon name="cart" size="sm" />
              Add to Cart
            </Button>
            <Button
              size="lg"
              variant="accent"
              disabled={outOfStock}
              onClick={() => addToCart(true)}
              className="flex-1 sm:flex-none"
            >
              Buy Now
            </Button>
            <Button
              size="lg"
              variant={wished ? 'secondary' : 'outline'}
              onClick={() => {
                wishlist.toggle(product)
                toast[wished ? 'info' : 'success'](wished ? 'Removed from wishlist' : 'Saved to wishlist')
              }}
              aria-pressed={wished}
              aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
            >
              <AppIcon name={wished ? 'heartFill' : 'heart'} size="sm" className={wished ? 'text-error' : ''} />
              <span className="hidden sm:inline">{wished ? 'Saved' : 'Wishlist'}</span>
            </Button>
          </div>

          {/* Delivery PIN */}
          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="flex items-center gap-2 text-sm font-bold">
              <AppIcon name="truckDelivery1" size="md" className="text-primary" />
              Delivery check
            </p>
            {!pinChecked ? (
              <div className="mt-3 flex gap-2">
                <input
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter PIN code"
                  inputMode="numeric"
                  aria-label="Delivery PIN code"
                  className="h-11 w-32 rounded-md border border-border-strong bg-background px-3 text-sm tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <Button variant="secondary" onClick={checkPin} disabled={pin.length !== 6}>
                  Check
                </Button>
              </div>
            ) : (
              <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-success">
                <AppIcon name="checkmarkCircle" size="md" />
                Delivery to {pin} in {product.delivery.etaDays[0]}–{product.delivery.etaDays[1]} days
                · {product.delivery.pincodeServiceable ? 'available' : 'not available'}
              </p>
            )}
          </div>

          {/* Highlights */}
          <ul className="grid grid-cols-1 gap-2 text-sm text-foreground-secondary sm:grid-cols-2">
            {(
              [
                ['shield2Check', '1-year brand warranty'],
                ['refreshCircle1Clockwise', '7-day easy returns'],
                ['truckDelivery1', `Delivery in ${product.delivery.etaDays[0]}–${product.delivery.etaDays[1]} days`],
                ['moneyProtection', 'Secure demo checkout'],
              ] as Array<[IconName, string]>
            ).map(([icon, text]) => (
              <li key={text} className="flex items-center gap-2">
                <AppIcon name={icon} size="md" className="text-primary" />
                {text}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Description + specs + reviews */}
      <div className="mt-12 grid gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="space-y-8">
          <section className="rounded-xl border border-border bg-surface p-6 shadow-xs">
            <h2 className="text-lg font-extrabold">Description</h2>
            <p className="mt-3 leading-relaxed text-foreground-secondary">{product.description}</p>
            <h3 className="mt-6 text-base font-extrabold">Specifications</h3>
            <dl className="mt-3 divide-y divide-border rounded-lg border border-border">
              {product.specs.map((s) => (
                <div key={s.label} className="flex justify-between gap-4 px-4 py-2.5 text-sm">
                  <dt className="shrink-0 font-semibold text-foreground-muted">{s.label}</dt>
                  <dd className="text-right font-medium">{s.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="rounded-xl border border-border bg-surface p-6 shadow-xs">
            <h2 className="text-lg font-extrabold">Customer reviews</h2>
            <div className="mt-4 flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-10">
              <div className="text-center">
                <p className="text-5xl font-extrabold tabular-nums">{product.rating}</p>
                <RatingStars rating={product.rating} className="mt-2 justify-center" />
                <p className="mt-1 text-xs text-foreground-muted">
                  {product.reviewCount.toLocaleString('en-IN')} ratings
                </p>
              </div>
              <div className="flex-1 space-y-1.5">
                {ratingDist.map((pct, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs">
                    <span className="w-6 font-bold">{5 - i}★</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-sunken">
                      <div className="h-full rounded-full bg-warning" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-8 text-right tabular-nums text-foreground-muted">{pct}%</span>
                  </div>
                ))}
              </div>
            </div>
            <ul className="mt-6 space-y-4">
              {reviews.map((r) => (
                <motion.li
                  key={r.id}
                  initial={{ opacity: 0, y: 8 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  className="rounded-lg border border-border p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-subtle text-xs font-extrabold text-foreground">
                        {r.name.split(' ').map((w) => w[0]).join('')}
                      </span>
                      <div>
                        <p className="text-sm font-bold">{r.name}</p>
                        <p className="text-xs text-foreground-muted">{r.city}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <RatingStars rating={r.rating} size="xs" />
                      <p className="mt-0.5 text-[10px] text-foreground-muted">{r.date}</p>
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-foreground-secondary">{r.text}</p>
                  {r.verified && (
                    <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-success">
                      <AppIcon name="checkmark" size={12} /> Verified purchase
                    </p>
                  )}
                  {'demo' in r && r.demo && (
                    <p className="mt-2 text-xs font-semibold text-foreground-muted">Sample review</p>
                  )}
                </motion.li>
              ))}
            </ul>

            {/* Write a review (simulated, requires sign-in) */}
            <div className="mt-6 border-t border-border pt-5">
              {!session ? (
                <p className="text-sm text-foreground-secondary">
                  <Link to="/login" state={{ from: `/product/${product.slug}` }} className="font-bold text-primary hover:underline">
                    Sign in
                  </Link>{' '}
                  to write a review.
                </p>
              ) : showReviewForm ? (
                <form
                  className="space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (reviewText.trim().length < 10) {
                      toast.error('Please write at least 10 characters')
                      return
                    }
                    addReview({
                      productId: product.id,
                      customerId: session.id,
                      customerName: session.name,
                      rating: reviewRating,
                      text: reviewText.trim(),
                    })
                    setReviewText('')
                    setShowReviewForm(false)
                    toast.success('Review submitted — it will appear after moderation')
                  }}
                >
                  <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} type="button" role="radio" aria-checked={reviewRating === n}
                        aria-label={`${n} star${n > 1 ? 's' : ''}`}
                        onClick={() => setReviewRating(n)}
                        className="p-0.5">
                        <AppIcon name={n <= reviewRating ? 'starFill' : 'starEmpty'} size="lg"
                          className={n <= reviewRating ? 'text-warning' : 'text-foreground-muted'} />
                      </button>
                    ))}
                  </div>
                  <textarea
                    className="field-input min-h-24 py-3"
                    placeholder="Share your experience with this product…"
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    aria-label="Review text"
                  />
                  <div className="flex gap-2">
                    <Button type="submit" size="sm">Submit review</Button>
                    <Button type="button" size="sm" variant="secondary" onClick={() => setShowReviewForm(false)}>Cancel</Button>
                  </div>
                </form>
              ) : (
                <Button variant="secondary" size="sm" onClick={() => setShowReviewForm(true)}>
                  <AppIcon name="pencil" size="sm" /> Write a review
                </Button>
              )}
            </div>
          </section>
        </div>

        {/* Side: tags + related quick info */}
        <aside className="space-y-6">
          <div className="rounded-xl border border-border bg-surface p-5 shadow-xs">
            <h3 className="font-extrabold">About this item</h3>
            <ul className="mt-3 space-y-2 text-sm text-foreground-secondary">
              {product.tags.slice(0, 6).map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <AppIcon name="checkmark" size="sm" className="text-primary" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-info/30 bg-info-subtle p-5">
            <p className="flex items-start gap-2 text-sm font-semibold text-info">
              <AppIcon name="info" size="md" className="mt-0.5 shrink-0" />
              Demo storefront — prices, ratings and stock are simulated. Checkout never processes
              real payments.
            </p>
          </div>
        </aside>
      </div>

      {/* Related */}
      {related.length > 0 && (
        <section className="mt-14">
          <div className="mb-5 flex items-end justify-between">
            <h2 className="text-xl font-extrabold sm:text-2xl">You may also like</h2>
            {category && (
              <Link
                to={`/category/${category.slug}`}
                className="flex items-center gap-1 text-sm font-bold text-primary hover:underline"
              >
                View all <AppIcon name="arrowRight" size="sm" />
              </Link>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Recently viewed */}
      {recentItems.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-5 text-xl font-extrabold sm:text-2xl">Recently viewed</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {recentItems.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
