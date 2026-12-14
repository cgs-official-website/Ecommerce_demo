import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { AppIcon } from '@/components/common/AppIcon'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ProductImage } from '@/components/storefront/product-image'
import { formatINR } from '@/lib/currency'
import { useOrdersStore, ORDER_STATUSES, canTransition } from '@/stores/orders-store'
import { getAccountById } from '@/stores/auth-store'
import type { Order, OrderStatus } from '@/types/cart'
import type { PaymentStatus } from '@/types/cart'
import { AdminPageHeader, AdminTable, Td, StatusBadge, AdminEmptyState, ConfirmDialog } from '@/components/admin/ui'
import { cn } from '@/lib/utils'

/* ============================== LIST ============================== */

export function AdminOrdersPage() {
  const orders = useOrdersStore((s) => s.orders)

  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [payment, setPayment] = useState('')
  const [page, setPage] = useState(0)
  const perPage = 12

  const customerName = (o: Order) => {
    if (o.customerId && o.customerId !== 'guest') return getAccountById(o.customerId)?.name ?? o.contact.name
    return o.contact.name
  }

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    return orders.filter((o) => {
      if (query && !`${o.id} ${o.contact.name} ${o.contact.email} ${o.contact.phone}`.toLowerCase().includes(query)) return false
      if (status && o.status !== status) return false
      if (payment && o.paymentMethod !== payment) return false
      return true
    })
  }, [orders, q, status, payment])

  const pages = Math.max(1, Math.ceil(filtered.length / perPage))
  const rows = filtered.slice(Math.min(page, pages - 1) * perPage, Math.min(page, pages - 1) * perPage + perPage)

  const itemCount = (o: Order) => o.items.reduce((s, i) => s + i.qty, 0)

  return (
    <div>
      <AdminPageHeader title="Orders" subtitle="All customer orders — live shared data" />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <AppIcon name="search" size="sm" className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted" />
          <input value={q} onChange={(e) => { setQ(e.target.value); setPage(0) }}
            placeholder="Search order ID, customer, phone…" className="field-input pl-9" aria-label="Search orders" />
        </div>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(0) }} className="field-input w-auto" aria-label="Filter by status">
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/-/g, ' ')}</option>)}
        </select>
        <select value={payment} onChange={(e) => { setPayment(e.target.value); setPage(0) }} className="field-input w-auto" aria-label="Filter by payment method">
          <option value="">All payments</option>
          <option value="upi">UPI</option>
          <option value="card">Card</option>
          <option value="cod">COD</option>
        </select>
        <span className="ml-auto text-sm font-semibold text-foreground-secondary">{filtered.length} orders</span>
      </div>

      {rows.length === 0 ? (
        <AdminEmptyState icon="package" title="No orders found" text="Orders placed by customers will appear here." />
      ) : (
        <AdminTable head={['Order', 'Customer', 'Date', 'Items', 'Total', 'Payment', 'Status', '']} minWidth={880}>
          {rows.map((o) => (
            <tr key={o.id}>
              <Td>
                <Link to={`/admin/orders/${o.id}`} className="font-bold hover:text-primary">{o.id}</Link>
                {o.isSeed && <Badge variant="outline" className="ml-2">seed</Badge>}
              </Td>
              <Td>
                <p className="font-semibold">{customerName(o)}</p>
                <p className="text-xs text-foreground-muted">{o.contact.email}</p>
              </Td>
              <Td className="whitespace-nowrap text-xs text-foreground-secondary">
                {new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </Td>
              <Td className="tabular-nums">{itemCount(o)}</Td>
              <Td className="font-bold tabular-nums">{formatINR(o.total)}</Td>
              <Td>
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-bold uppercase">{o.paymentMethod}</span>
                  <StatusBadge status={o.paymentStatus ?? 'pending'} />
                </div>
              </Td>
              <Td><StatusBadge status={o.status} /></Td>
              <Td>
                <Link to={`/admin/orders/${o.id}`}>
                  <Button size="sm" variant="secondary">View</Button>
                </Link>
              </Td>
            </tr>
          ))}
        </AdminTable>
      )}

      {pages > 1 && (
        <div className="mt-4 flex items-center justify-between">
          <p className="text-sm text-foreground-secondary">Page {Math.min(page, pages - 1) + 1} of {pages}</p>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>
              <AppIcon name="chevronLeft" size="sm" /> Previous
            </Button>
            <Button variant="secondary" size="sm" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>
              Next <AppIcon name="chevronRight" size="sm" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

/* ============================== DETAIL ============================== */

export function AdminOrderDetailPage() {
  const { id } = useParams()
  const orders = useOrdersStore((s) => s.orders)
  const updateStatus = useOrdersStore((s) => s.updateStatus)
  const setPaymentStatus = useOrdersStore((s) => s.setPaymentStatus)
  const order = orders.find((o) => o.id === id)
  const [confirmCancel, setConfirmCancel] = useState(false)

  if (!order) {
    return (
      <AdminEmptyState
        icon="search"
        title="Order not found"
        text={`No order matches “${id}”.`}
        action={<Link to="/admin/orders"><Button size="sm" variant="secondary">Back to orders</Button></Link>}
      />
    )
  }

  const customer = order.customerId ? getAccountById(order.customerId) : undefined
  const itemCount = order.items.reduce((s, i) => s + i.qty, 0)
  const transitions = ORDER_STATUSES.filter((s) => s !== order.status && canTransition(order.status, s))

  const apply = (status: OrderStatus) => {
    const ok = updateStatus(order.id, status)
    if (ok) toast.success(`Order ${order.id} → ${status.replace(/-/g, ' ')}`)
    else toast.error('Invalid status transition')
  }

  return (
    <div>
      <AdminPageHeader
        title={`Order ${order.id}`}
        subtitle={`Placed ${new Date(order.createdAt).toLocaleString('en-IN')}`}
        actions={
          <Link to="/admin/orders">
            <Button variant="secondary" size="sm"><AppIcon name="arrowLeft" size="sm" /> All orders</Button>
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          {/* Status actions */}
          <section className="rounded-xl border border-border bg-surface p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-extrabold">Fulfilment</h2>
                <p className="mt-0.5 text-sm text-foreground-secondary">
                  Current status: <StatusBadge status={order.status} />
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {transitions
                  .filter((s) => s !== 'cancelled')
                  .map((s) => (
                    <Button key={s} size="sm" variant={s === 'delivered' ? 'success' : 'secondary'} onClick={() => apply(s)}>
                      Mark {s.replace(/-/g, ' ')}
                    </Button>
                  ))}
                {canTransition(order.status, 'cancelled') && (
                  <Button size="sm" variant="destructive" onClick={() => setConfirmCancel(true)}>
                    <AppIcon name="close" size="sm" /> Cancel order
                  </Button>
                )}
              </div>
            </div>
            {/* Status history */}
            <ol className="mt-5 space-y-2 border-t border-border pt-4">
              {(order.statusHistory ?? []).map((h, i) => (
                <li key={i} className="flex items-center gap-3 text-sm">
                  <span className={cn('h-2 w-2 rounded-full', h.status === order.status ? 'bg-primary' : 'bg-border-strong')} />
                  <span className="font-semibold capitalize">{h.status.replace(/-/g, ' ')}</span>
                  <span className="text-xs text-foreground-muted">
                    {new Date(h.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
                  </span>
                  {h.note && <span className="text-xs text-foreground-secondary">— {h.note}</span>}
                </li>
              ))}
            </ol>
          </section>

          {/* Items */}
          <section className="rounded-xl border border-border bg-surface p-5 shadow-xs">
            <h2 className="font-extrabold">Items ({itemCount})</h2>
            <ul className="mt-3 divide-y divide-border">
              {order.items.map((i) => (
                <li key={i.productId + (i.variant?.value ?? '')} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-md border border-border">
                    <ProductImage src={i.image} alt="" className="h-full w-full" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{i.name}</p>
                    <p className="text-xs text-foreground-muted">
                      {i.brand} · qty {i.qty}
                      {i.variant ? ` · ${i.variant.label}: ${i.variant.value}` : ''}
                    </p>
                  </div>
                  <span className="text-sm font-bold tabular-nums">{formatINR(i.price * i.qty)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-1.5 border-t border-border pt-4 text-sm">
              <div className="flex justify-between text-foreground-secondary"><dt>Subtotal</dt><dd className="tabular-nums">{formatINR(order.subtotal)}</dd></div>
              <div className="flex justify-between text-success"><dt>Discounts{order.couponCode ? ` (${order.couponCode})` : ''}</dt><dd className="tabular-nums">−{formatINR(order.discount)}</dd></div>
              <div className="flex justify-between text-foreground-secondary"><dt>Delivery</dt><dd className="tabular-nums">{order.deliveryFee === 0 ? 'FREE' : formatINR(order.deliveryFee)}</dd></div>
              <div className="flex justify-between pt-1 font-extrabold"><dt>Total</dt><dd className="tabular-nums">{formatINR(order.total)}</dd></div>
            </dl>
          </section>
        </div>

        <div className="space-y-4">
          {/* Customer */}
          <section className="rounded-xl border border-border bg-surface p-5 shadow-xs">
            <h2 className="font-extrabold">Customer</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-2"><dt className="text-foreground-muted">Name</dt><dd className="text-right font-semibold">{customer?.name ?? order.contact.name}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-foreground-muted">Email</dt><dd className="truncate text-right font-semibold">{order.contact.email}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-foreground-muted">Phone</dt><dd className="font-semibold">{order.contact.phone}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-foreground-muted">Account</dt><dd className="font-semibold">{customer ? customer.role.toLowerCase() : 'guest'}</dd></div>
            </dl>
            {customer && (
              <Link to={`/admin/customers/${customer.id}`} className="mt-3 inline-block text-sm font-bold text-primary hover:underline">
                View customer profile →
              </Link>
            )}
          </section>

          {/* Shipping */}
          <section className="rounded-xl border border-border bg-surface p-5 shadow-xs">
            <h2 className="font-extrabold">Shipping address</h2>
            <p className="mt-2 text-sm text-foreground-secondary">
              {order.address.fullName}<br />
              {order.address.line1}{order.address.line2 ? `, ${order.address.line2}` : ''}<br />
              {order.address.city}, {order.address.state} {order.address.pincode}<br />
              {order.address.phone}
            </p>
          </section>

          {/* Payment */}
          <section className="rounded-xl border border-border bg-surface p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold">Payment</h2>
              <StatusBadge status={order.paymentStatus ?? 'pending'} />
            </div>
            <p className="mt-2 text-sm text-foreground-secondary">
              {order.paymentMethod === 'upi' && 'UPI (simulated)'}
              {order.paymentMethod === 'card' && 'Card (simulated)'}
              {order.paymentMethod === 'cod' && 'Cash on delivery'}
            </p>
            <div className="mt-3 flex gap-2">
              {(['pending', 'paid', 'failed', 'refunded'] as PaymentStatus[]).map((ps) => (
                <button key={ps} type="button"
                  onClick={() => { setPaymentStatus(order.id, ps); toast.success(`Payment → ${ps}`) }}
                  className={cn(
                    'rounded-full border px-2.5 py-1 text-xs font-bold capitalize transition-colors',
                    (order.paymentStatus ?? 'pending') === ps
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border text-foreground-secondary hover:border-foreground-muted',
                  )}>
                  {ps}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-foreground-muted">Simulated statuses only — no real payment processing.</p>
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={confirmCancel}
        title="Cancel this order?"
        message={`Order ${order.id} will be cancelled and stock restored where applicable. The customer will see the updated status.`}
        confirmLabel="Cancel order"
        destructive
        onConfirm={() => apply('cancelled')}
        onCancel={() => setConfirmCancel(false)}
      />
    </div>
  )
}
