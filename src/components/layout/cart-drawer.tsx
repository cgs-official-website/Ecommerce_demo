import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { toast } from 'sonner'
import { AppIcon } from '@/components/common/AppIcon'
import { Button } from '@/components/ui/button'
import { ProductImage } from '@/components/storefront/product-image'
import { formatINR } from '@/lib/currency'
import { useCartStore, cartTotals, cartItemKey } from '@/stores/cart-store'

const FREE_DELIVERY_THRESHOLD = 499
const COUPONS: Record<string, number> = { WELCOME10: 0.1, FREESHIP: 0 }

export function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const items = useCartStore((s) => s.items)
  const couponCode = useCartStore((s) => s.couponCode)
  const setCoupon = useCartStore((s) => s.setCoupon)
  const updateQty = useCartStore((s) => s.updateQty)
  const removeItem = useCartStore((s) => s.removeItem)
  const { subtotal, savings, count } = cartTotals(items)

  const couponRate = couponCode ? COUPONS[couponCode.toUpperCase()] : undefined
  const couponDiscount = couponRate != null ? Math.round(subtotal * couponRate) : 0
  const deliveryFee = subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : 49
  const total = Math.max(0, subtotal - couponDiscount) + deliveryFee
  const toFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal)

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="fixed inset-0 z-(--z-overlay) bg-overlay"
            aria-hidden="true"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}
            className="fixed inset-y-0 right-0 z-(--z-modal) flex w-full max-w-md flex-col border-l border-border bg-background shadow-xl"
            role="dialog"
            aria-modal="true"
            aria-label="Shopping cart"
          >
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="flex items-center gap-2 text-lg font-extrabold">
                <AppIcon name="cartFull" size="lg" />
                Your Cart
                {count > 0 && (
                  <span className="rounded-full bg-primary-subtle px-2.5 py-0.5 text-xs font-bold text-foreground">
                    {count} {count === 1 ? 'item' : 'items'}
                  </span>
                )}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close cart"
                className="flex h-10 w-10 items-center justify-center rounded-md hover:bg-surface-sunken"
              >
                <AppIcon name="close" size="lg" />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
                <span className="flex h-20 w-20 items-center justify-center rounded-full bg-surface-sunken">
                  <AppIcon name="shoppingBasket" size={40} className="text-foreground-muted" />
                </span>
                <div>
                  <p className="font-bold">Your cart is empty</p>
                  <p className="mt-1 text-sm text-foreground-secondary">
                    Add products to get started.
                  </p>
                </div>
                <Link to="/products" onClick={onClose}>
                  <Button>Continue shopping</Button>
                </Link>
              </div>
            ) : (
              <>
                <ul className="flex-1 divide-y divide-border overflow-y-auto px-5">
                  {items.map((item) => {
                    const key = cartItemKey(item)
                    return (
                      <li key={key} className="flex gap-3 py-4">
                        <Link
                          to={`/product/${item.slug}`}
                          onClick={onClose}
                          className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-border"
                        >
                          <ProductImage src={item.image} alt={item.name} className="h-full w-full" />
                        </Link>
                        <div className="flex min-w-0 flex-1 flex-col">
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              to={`/product/${item.slug}`}
                              onClick={onClose}
                              className="line-clamp-2 text-sm font-semibold leading-snug hover:text-primary"
                            >
                              {item.name}
                            </Link>
                            <button
                              type="button"
                              aria-label={`Remove ${item.name}`}
                              onClick={() => {
                                removeItem(key)
                                toast.info('Removed from cart')
                              }}
                              className="shrink-0 text-foreground-muted transition-colors hover:text-error"
                            >
                              <AppIcon name="trash3" size="md" />
                            </button>
                          </div>
                          {item.variant && (
                            <p className="mt-0.5 text-xs text-foreground-muted">
                              {item.variant.label}: {item.variant.value}
                            </p>
                          )}
                          <div className="mt-auto flex items-center justify-between pt-2">
                            <div className="flex items-center rounded-md border border-border-strong">
                              <button
                                type="button"
                                aria-label="Decrease quantity"
                                onClick={() => updateQty(key, item.qty - 1)}
                                className="flex h-8 w-8 items-center justify-center rounded-l-md hover:bg-surface-sunken"
                              >
                                <AppIcon name="minus" size="sm" />
                              </button>
                              <span className="w-9 text-center text-sm font-bold tabular-nums">
                                {item.qty}
                              </span>
                              <button
                                type="button"
                                aria-label="Increase quantity"
                                disabled={item.qty >= item.maxQty}
                                onClick={() => updateQty(key, item.qty + 1)}
                                className="flex h-8 w-8 items-center justify-center rounded-r-md hover:bg-surface-sunken disabled:opacity-40"
                              >
                                <AppIcon name="plus" size="sm" />
                              </button>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-extrabold tabular-nums">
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

                <div className="space-y-3 border-t border-border px-5 py-4">
                  {toFreeDelivery > 0 && (
                    <p className="rounded-lg bg-primary-subtle px-3 py-2 text-xs font-semibold text-foreground">
                      Add {formatINR(toFreeDelivery)} more for free delivery
                    </p>
                  )}
                  <CouponRow
                    couponCode={couponCode}
                    onApply={(code) => {
                      const c = code.trim().toUpperCase()
                      if (COUPONS[c] == null) {
                        toast.error('Invalid coupon code')
                        return
                      }
                      setCoupon(c)
                      toast.success(`Coupon ${c} applied`)
                    }}
                  />
                  <dl className="space-y-1.5 text-sm">
                    <div className="flex justify-between text-foreground-secondary">
                      <dt>Subtotal</dt>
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
                    <div className="flex justify-between border-t border-border pt-2 text-base font-extrabold">
                      <dt>Total</dt>
                      <dd className="tabular-nums">{formatINR(total)}</dd>
                    </div>
                  </dl>
                  <div className="flex flex-col gap-2">
                    <Link to="/checkout" onClick={onClose}>
                      <Button size="lg" className="w-full">
                        Proceed to checkout
                        <AppIcon name="arrowRight" size="sm" />
                      </Button>
                    </Link>
                    <Link to="/cart" onClick={onClose} className="text-center text-sm font-semibold text-primary hover:underline">
                      View cart details
                    </Link>
                  </div>
                  <p className="text-center text-xs text-foreground-muted">
                    Demo checkout — no payment is processed.
                  </p>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}

function CouponRow({
  couponCode,
  onApply,
}: {
  couponCode: string | null
  onApply: (code: string) => void
}) {
  const [code, setCode] = useState('')
  return (
    <div className="flex gap-2">
      <input
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="Coupon code (try WELCOME10)"
        aria-label="Coupon code"
        className="h-10 min-w-0 flex-1 rounded-md border border-border-strong bg-surface px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      {couponCode ? (
        <Button variant="secondary" size="sm" className="h-10" onClick={() => onApply('')}>
          Remove
        </Button>
      ) : (
        <Button variant="secondary" size="sm" className="h-10" onClick={() => onApply(code)}>
          Apply
        </Button>
      )}
    </div>
  )
}

