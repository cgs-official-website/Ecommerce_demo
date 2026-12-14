import { Link, useLocation, useParams } from 'react-router-dom'
import { AppIcon, type IconName } from '@/components/common/AppIcon'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ProductImage } from '@/components/storefront/product-image'
import { formatINR } from '@/lib/currency'
import { useOrdersStore } from '@/stores/orders-store'
import { cartItemKey } from '@/stores/cart-store'
import type { Order } from '@/types/cart'
import { cn } from '@/lib/utils'

const STATUS_STEPS: Array<{ key: Order['status']; label: string; icon: IconName }> = [
  { key: 'confirmed', label: 'Order confirmed', icon: 'checkmarkCircle' },
  { key: 'packed', label: 'Packed', icon: 'boxClosed' },
  { key: 'shipped', label: 'Shipped', icon: 'truckDelivery1' },
  { key: 'out-for-delivery', label: 'Out for delivery', icon: 'locationArrowRight' },
  { key: 'delivered', label: 'Delivered', icon: 'home' },
]

const STATUS_INDEX: Partial<Record<Order['status'], number>> = {
  confirmed: 0,
  packed: 1,
  shipped: 2,
  'out-for-delivery': 3,
  delivered: 4,
}

export function OrderPage() {
  const { id } = useParams()
  const location = useLocation()
  const orders = useOrdersStore((s) => s.orders)
  const order =
    (location.state as { order?: Order } | null)?.order ?? orders.find((o) => o.id === id)

  if (!order) {
    return (
      <div className="container-page flex flex-col items-center gap-4 py-24 text-center">
        <AppIcon name="search" size="xl" className="text-foreground-muted" />
        <h1 className="text-2xl font-extrabold">Order not found</h1>
        <p className="text-foreground-secondary">
          We couldn't find order {id}. It may have been placed in another session.
        </p>
        <Link to="/account/orders">
          <Button>View order history</Button>
        </Link>
      </div>
    )
  }

  const stepIndex = STATUS_INDEX[order.status] ?? -1
  const cancelled = order.status === 'cancelled'

  return (
    <div className="container-page max-w-3xl py-10">
      <div className="text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success-subtle">
          <AppIcon name="checkmarkCircle" size="xl" className="text-success" />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold sm:text-3xl">Order placed!</h1>
        <p className="mt-2 text-foreground-secondary">
          Order <span className="font-bold text-foreground">{order.id}</span> ·{' '}
          {new Date(order.createdAt).toLocaleDateString('en-IN', {
            day: 'numeric', month: 'long', year: 'numeric',
          })}
        </p>
        <p className="mt-1 text-sm text-foreground-muted">
          {cancelled
            ? 'This order was cancelled — any reserved stock was released.'
            : 'A confirmation has been simulated — no real order was placed.'}
        </p>
        {order.paymentStatus && (
          <p className="mt-1 text-xs font-semibold text-foreground-muted">
            Payment status: <span className="capitalize">{order.paymentStatus}</span>
          </p>
        )}
      </div>

      {/* Tracking timeline */}
      {cancelled ? (
        <section className="mt-8 rounded-xl border border-error/40 bg-error-subtle p-6 text-center">
          <AppIcon name="close" size="xl" className="mx-auto text-error" />
          <h2 className="mt-2 text-lg font-extrabold text-error">Order cancelled</h2>
          <p className="mt-1 text-sm text-foreground-secondary">
            This demonstration order was cancelled. Contact support if this looks wrong.
          </p>
        </section>
      ) : (
      <section className="mt-8 rounded-xl border border-border bg-surface p-6 shadow-xs">
        <h2 className="text-lg font-extrabold">Tracking</h2>
        <ol className="mt-5">
          {STATUS_STEPS.map((s, i) => {
            const done = i <= stepIndex
            const current = i === stepIndex
            return (
              <li key={s.key} className="relative flex gap-4 pb-6 last:pb-0">
                {i < STATUS_STEPS.length - 1 && (
                  <span
                    className={cn(
                      'absolute left-[15px] top-8 h-full w-0.5',
                      i < stepIndex ? 'bg-success' : 'bg-border',
                    )}
                    aria-hidden="true"
                  />
                )}
                <span
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2',
                    done ? 'border-success bg-success-subtle text-success' : 'border-border text-foreground-muted',
                    current && 'ring-4 ring-success/20',
                  )}
                >
                  <AppIcon name={s.icon} size="sm" />
                </span>
                <div className="pt-1">
                  <p className={cn('text-sm font-bold', done ? 'text-foreground' : 'text-foreground-muted')}>
                    {s.label}
                    {current && <Badge variant="success" className="ml-2">Current</Badge>}
                  </p>
                  {current && order.status === 'confirmed' && (
                    <p className="text-xs text-foreground-secondary">
                      We're preparing your order — tracking updates will appear here.
                    </p>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      </section>
      )}

      {/* Items + totals */}
      <section className="mt-6 rounded-xl border border-border bg-surface p-6 shadow-xs">
        <h2 className="text-lg font-extrabold">Items</h2>
        <ul className="mt-4 divide-y divide-border">
          {order.items.map((i) => (
            <li key={cartItemKey(i)} className="flex gap-4 py-3 first:pt-0 last:pb-0">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-border">
                <ProductImage src={i.image} alt={i.name} className="h-full w-full" />
                <span className="absolute -right-0 -top-0 flex h-5 min-w-5 items-center justify-center rounded-bl-md bg-foreground px-1 text-[10px] font-extrabold text-background">
                  {i.qty}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-semibold">{i.name}</p>
                {i.variant && (
                  <p className="text-xs text-foreground-muted">
                    {i.variant.label}: {i.variant.value}
                  </p>
                )}
              </div>
              <span className="text-sm font-bold tabular-nums">{formatINR(i.price * i.qty)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-1.5 border-t border-border pt-4 text-sm">
          <div className="flex justify-between text-foreground-secondary">
            <dt>Subtotal</dt><dd className="tabular-nums">{formatINR(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between text-success">
            <dt>Discounts{order.couponCode ? ` (${order.couponCode})` : ''}</dt>
            <dd className="tabular-nums">−{formatINR(order.discount)}</dd>
          </div>
          <div className="flex justify-between text-foreground-secondary">
            <dt>Delivery</dt>
            <dd className="tabular-nums">{order.deliveryFee === 0 ? 'FREE' : formatINR(order.deliveryFee)}</dd>
          </div>
          <div className="flex justify-between pt-1 text-base font-extrabold">
            <dt>Total paid ({order.paymentMethod.toUpperCase()})</dt>
            <dd className="tabular-nums">{formatINR(order.total)}</dd>
          </div>
        </dl>
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-surface p-5">
          <h3 className="flex items-center gap-2 font-extrabold">
            <AppIcon name="mapPin5" size="md" className="text-primary" /> Delivery address
          </h3>
          <p className="mt-2 text-sm text-foreground-secondary">
            {order.address.fullName}<br />
            {order.address.line1}
            {order.address.line2 ? `, ${order.address.line2}` : ''}<br />
            {order.address.city}, {order.address.state} {order.address.pincode}<br />
            {order.address.phone}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-5">
          <h3 className="flex items-center gap-2 font-extrabold">
            <AppIcon name="creditCards" size="md" className="text-primary" /> Payment
          </h3>
          <p className="mt-2 text-sm text-foreground-secondary">
            {order.paymentMethod === 'upi' && 'UPI (simulated)'}
            {order.paymentMethod === 'card' && 'Card (simulated)'}
            {order.paymentMethod === 'cod' && 'Cash on Delivery'}
            <br />
            {order.contact.email}
          </p>
        </div>
      </section>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/products">
          <Button variant="secondary">Continue shopping</Button>
        </Link>
        <Link to="/account/orders">
          <Button>View all orders</Button>
        </Link>
      </div>
    </div>
  )
}
