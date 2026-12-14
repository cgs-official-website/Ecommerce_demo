import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { AppIcon } from '@/components/common/AppIcon'
import { Button } from '@/components/ui/button'
import { ProductImage } from '@/components/storefront/product-image'
import { formatINR } from '@/lib/currency'
import { useCartStore, cartTotals, cartItemKey } from '@/stores/cart-store'
import { useWishlistStore } from '@/stores/wishlist-store'
import { useCouponStore } from '@/stores/coupon-store'
import { useSettingsStore } from '@/stores/settings-store'
import type { CouponValidation } from '@/types/admin'

export function CartPage() {
  const items = useCartStore((s) => s.items)
  const couponCode = useCartStore((s) => s.couponCode)
  const setCoupon = useCartStore((s) => s.setCoupon)
  const updateQty = useCartStore((s) => s.updateQty)
  const removeItem = useCartStore((s) => s.removeItem)
  const clear = useCartStore((s) => s.clear)
  const wishlist = useWishlistStore()
  const navigate = useNavigate()
  const { subtotal, savings, count } = cartTotals(items)
  const settings = useSettingsStore()
  const validateCoupon = useCouponStore((s) => s.validateCoupon)

  const couponCheck = couponCode ? validateCoupon(couponCode, subtotal) : null
  const couponDiscount = couponCheck?.ok ? couponCheck.discount : 0
  const freeShipping = couponCheck?.ok && couponCheck.freeShipping
  const deliveryFee = subtotal === 0 || subtotal >= settings.freeDeliveryAbove || freeShipping ? 0 : settings.standardDeliveryFee
  const total = Math.max(0, subtotal - couponDiscount) + deliveryFee
  const toFreeDelivery = Math.max(0, settings.freeDeliveryAbove - subtotal)

  if (items.length === 0) {
    return (
      <div className="container-page flex flex-col items-center gap-5 py-24 text-center">
        <span className="flex h-24 w-24 items-center justify-center rounded-full bg-surface-sunken">
          <AppIcon name="cart" size={48} className="text-foreground-muted" />
        </span>
        <div>
          <h1 className="text-2xl font-extrabold">Your cart is empty</h1>
          <p className="mt-2 text-foreground-secondary">
            Looks like you haven't added anything yet.
          </p>
        </div>
        <Link to="/products">
          <Button size="lg">Start shopping</Button>
        </Link>
        {wishlist.items.length > 0 && (
          <Link to="/wishlist" className="text-sm font-semibold text-primary hover:underline">
            You have {wishlist.items.length} saved items
          </Link>
        )}
      </div>
    )
  }

  return (
    <div className="container-page py-8">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
        Shopping Cart{' '}
        <span className="text-base font-semibold text-foreground-muted">
          ({count} {count === 1 ? 'item' : 'items'})
        </span>
      </h1>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div>
          <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
            {items.map((item) => {
              const key = cartItemKey(item)
              return (
                <li key={key} className="flex gap-4 p-4 sm:p-5">
                  <Link
                    to={`/product/${item.slug}`}
                    className="h-24 w-24 shrink-0 overflow-hidden rounded-lg border border-border sm:h-28 sm:w-28"
                  >
                    <ProductImage src={item.image} alt={item.name} className="h-full w-full" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          to={`/product/${item.slug}`}
                          className="font-semibold leading-snug hover:text-primary"
                        >
                          {item.name}
                        </Link>
                        <p className="mt-0.5 text-xs font-semibold uppercase tracking-wide text-foreground-muted">
                          {item.brand}
                        </p>
                        {item.variant && (
                          <p className="mt-1 text-xs text-foreground-secondary">
                            {item.variant.label}: {item.variant.value}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${item.name}`}
                        onClick={() => {
                          removeItem(key)
                          toast.info('Removed from cart')
                        }}
                        className="shrink-0 text-foreground-muted transition-colors hover:text-error"
                      >
                        <AppIcon name="trash3" size="lg" />
                      </button>
                    </div>
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
                      <div className="flex items-center rounded-lg border border-border-strong">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => updateQty(key, item.qty - 1)}
                          className="flex h-9 w-9 items-center justify-center rounded-l-lg hover:bg-surface-sunken"
                        >
                          <AppIcon name="minus" size="sm" />
                        </button>
                        <span className="w-10 text-center text-sm font-bold tabular-nums">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          disabled={item.qty >= item.maxQty}
                          onClick={() => updateQty(key, item.qty + 1)}
                          className="flex h-9 w-9 items-center justify-center rounded-r-lg hover:bg-surface-sunken disabled:opacity-40"
                        >
                          <AppIcon name="plus" size="sm" />
                        </button>
                      </div>
                      <div className="text-right">
                        <p className="text-base font-extrabold tabular-nums">
                          {formatINR(item.price * item.qty)}
                        </p>
                        {item.compareAtPrice && (
                          <p className="text-xs text-foreground-muted line-through tabular-nums">
                            {formatINR(item.compareAtPrice * item.qty)}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/products"
              className="flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
            >
              <AppIcon name="arrowLeft" size="sm" /> Continue shopping
            </Link>
            <button
              type="button"
              onClick={() => {
                clear()
                toast.info('Cart cleared')
              }}
              className="text-sm font-semibold text-foreground-muted hover:text-error"
            >
              Clear cart
            </button>
          </div>
        </div>

        {/* Order summary */}
        <aside className="h-fit rounded-xl border border-border bg-surface p-5 shadow-xs lg:sticky lg:top-36">
          <h2 className="text-lg font-extrabold">Order Summary</h2>
          {toFreeDelivery > 0 && (
            <p className="mt-3 rounded-lg bg-primary-subtle px-3 py-2 text-xs font-semibold">
              Add {formatINR(toFreeDelivery)} more for free delivery
            </p>
          )}
          <CouponInput
            couponCode={couponCode}
            validation={couponCheck}
            onApply={(code) => {
              const c = code.trim().toUpperCase()
              if (!c) {
                setCoupon(null)
                return
              }
              const v = validateCoupon(c, subtotal)
              if (!v.ok) {
                toast.error(v.error ?? 'Invalid coupon code')
                return
              }
              setCoupon(c)
              toast.success(`Coupon ${c} applied`)
            }}
          />
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between text-foreground-secondary">
              <dt>Subtotal ({count})</dt>
              <dd className="tabular-nums">{formatINR(subtotal)}</dd>
            </div>
            {savings > 0 && (
              <div className="flex justify-between text-success">
                <dt>Product savings</dt>
                <dd className="tabular-nums">−{formatINR(savings)}</dd>
              </div>
            )}
            {couponDiscount > 0 && (
              <div className="flex justify-between text-success">
                <dt>Coupon ({couponCode})</dt>
                <dd className="tabular-nums">−{formatINR(couponDiscount)}</dd>
              </div>
            )}
            <div className="flex justify-between text-foreground-secondary">
              <dt>Delivery</dt>
              <dd className="tabular-nums">{deliveryFee === 0 ? 'FREE' : formatINR(deliveryFee)}</dd>
            </div>
            <div className="flex justify-between border-t border-border pt-3 text-lg font-extrabold">
              <dt>Total</dt>
              <dd className="tabular-nums">{formatINR(total)}</dd>
            </div>
          </dl>
          <Button size="lg" className="mt-4 w-full" onClick={() => navigate('/checkout')}>
            Proceed to checkout
            <AppIcon name="arrowRight" size="sm" />
          </Button>
          <p className="mt-3 text-center text-xs text-foreground-muted">
            Demo checkout — no real payment is processed.
          </p>
        </aside>
      </div>
    </div>
  )
}

function CouponInput({
  couponCode,
  validation,
  onApply,
}: {
  couponCode: string | null
  validation: CouponValidation | null
  onApply: (code: string) => void
}) {
  const [code, setCode] = useState('')
  return (
    <div className="mt-4">
      {couponCode ? (
        <div className="flex items-center justify-between rounded-lg bg-success-subtle px-3 py-2.5 text-sm font-semibold text-success">
          <span className="flex items-center gap-2">
            <AppIcon name="checkmarkCircle" size="sm" /> {couponCode} applied
          </span>
          <button
            type="button"
            onClick={() => onApply('')}
            className="text-xs font-bold text-error hover:underline"
          >
            Remove
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Coupon code (try WELCOME10)"
            aria-label="Coupon code"
            className="h-10 min-w-0 flex-1 rounded-md border border-border-strong bg-background px-3 text-sm uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <Button
            variant="secondary"
            size="sm"
            className="h-10"
            onClick={() => onApply(code)}
            disabled={!code.trim()}
          >
            Apply
          </Button>
        </div>
      )}
      {couponCode && validation?.ok && validation.freeShipping && (
        <p className="mt-1 text-xs text-foreground-muted">Free shipping coupon applied.</p>
      )}
      {couponCode && validation?.ok && !validation.freeShipping && validation.discount > 0 && (
        <p className="mt-1 text-xs text-foreground-muted">
          You save {formatINR(validation.discount)} with this coupon
        </p>
      )}
      {couponCode && validation && !validation.ok && (
        <p className="mt-1 text-xs font-semibold text-error">{validation.error} — coupon ignored.</p>
      )}
    </div>
  )
}

