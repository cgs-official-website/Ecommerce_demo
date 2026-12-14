import { useState, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { AppIcon, type IconName } from '@/components/common/AppIcon'
import { Button } from '@/components/ui/button'
import { ProductImage } from '@/components/storefront/product-image'
import { formatINR } from '@/lib/currency'
import { cn } from '@/lib/utils'
import { useCartStore, cartTotals, cartItemKey } from '@/stores/cart-store'
import { useOrdersStore } from '@/stores/orders-store'
import { useCouponStore } from '@/stores/coupon-store'
import { useSettingsStore } from '@/stores/settings-store'
import { useCatalogStore } from '@/stores/catalog-store'
import { useAuthStore } from '@/stores/auth-store'
import type { Order, ShippingAddress } from '@/types/cart'
import type { PaymentMethodId } from '@/types/admin'

const DELIVERY_OPTIONS = [
  { id: 'standard', label: 'Standard Delivery', eta: '4–7 business days' },
  { id: 'express', label: 'Express Delivery', eta: '2–3 business days' },
] as const
const PAYMENTS: Array<{ id: PaymentMethodId; label: string; icon: IconName; hint: string }> = [
  { id: 'upi', label: 'UPI', icon: 'mobile', hint: 'GPay, PhonePe, Paytm & more' },
  { id: 'card', label: 'Credit / Debit Card', icon: 'creditCards', hint: 'Visa, Mastercard, RuPay' },
  { id: 'cod', label: 'Cash on Delivery', icon: 'wallet', hint: 'Pay when it arrives' },
]

const INDIAN_STATES = [
  'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana',
  'Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur',
  'Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu',
  'Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Delhi','Jammu & Kashmir',
  'Ladakh','Puducherry','Chandigarh','Other',
]

export function CheckoutPage() {
  const items = useCartStore((s) => s.items)
  const couponCode = useCartStore((s) => s.couponCode)
  const clear = useCartStore((s) => s.clear)
  const placeOrder = useOrdersStore((s) => s.placeOrder)
  const validateCoupon = useCouponStore((s) => s.validateCoupon)
  const recordCouponUsage = useCouponStore((s) => s.recordUsage)
  const settings = useSettingsStore()
  const session = useAuthStore((s) => s.session)
  const navigate = useNavigate()

  const enabledPayments = PAYMENTS.filter((p) => settings.enabledPayments.includes(p.id))

  const [step, setStep] = useState(1)
  const [contact, setContact] = useState({ name: session?.name ?? '', phone: '', email: session?.email ?? '' })
  const [address, setAddress] = useState<ShippingAddress>({
    fullName: session?.name ?? '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '',
  })
  const [deliveryId, setDeliveryId] = useState<string>('standard')
  const [payment, setPayment] = useState<PaymentMethodId>(enabledPayments[0]?.id ?? 'cod')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [placing, setPlacing] = useState(false)

  const { subtotal, savings } = cartTotals(items)
  const couponCheck = couponCode ? validateCoupon(couponCode, subtotal) : null
  const couponDiscount = couponCheck?.ok ? couponCheck.discount : 0
  const freeShipping = couponCheck?.ok && couponCheck.freeShipping
  const standardFee = subtotal >= settings.freeDeliveryAbove || freeShipping ? 0 : settings.standardDeliveryFee
  const deliveryFee = deliveryId === 'express' ? (freeShipping ? 0 : settings.expressDeliveryFee) : standardFee
  const total = Math.max(0, subtotal - couponDiscount) + deliveryFee

  const orderItems = useMemo(
    () =>
      items.map((i) => ({
        ...i,
        compareAtPrice: i.compareAtPrice,
      })),
    [items],
  )

  if (items.length === 0) {
    return (
      <div className="container-page flex flex-col items-center gap-4 py-24 text-center">
        <AppIcon name="cart" size="xl" className="text-foreground-muted" />
        <h1 className="text-2xl font-extrabold">Nothing to checkout</h1>
        <p className="text-foreground-secondary">Your cart is empty.</p>
        <Link to="/products">
          <Button>Continue shopping</Button>
        </Link>
      </div>
    )
  }

  const validateContact = () => {
    const e: Record<string, string> = {}
    if (contact.name.trim().length < 2) e.name = 'Enter your full name'
    if (!/^[6-9]\d{9}$/.test(contact.phone.replace(/\D/g, '').slice(-10)))
      e.phone = 'Enter a valid 10-digit Indian mobile number'
    if (!/^\S+@\S+\.\S+$/.test(contact.email)) e.email = 'Enter a valid email address'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const validateAddress = () => {
    const e: Record<string, string> = {}
    if (address.fullName.trim().length < 2) e.fullName = 'Required'
    if (!/^[6-9]\d{9}$/.test(address.phone.replace(/\D/g, '').slice(-10)))
      e.phone = 'Valid 10-digit mobile required'
    if (address.line1.trim().length < 5) e.line1 = 'Enter house/flat, street'
    if (address.city.trim().length < 2) e.city = 'Required'
    if (!address.state) e.state = 'Select a state'
    if (!/^\d{6}$/.test(address.pincode)) e.pincode = 'Enter a valid 6-digit PIN code'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const placeDemoOrder = () => {
    // Revalidate stock before placing — catalogue may have changed since items were added.
    const catalog = useCatalogStore.getState()
    for (const item of items) {
      const p = catalog.products.find((x) => x.id === item.productId)
      if (!p || p.status === 'archived') {
        toast.error(`“${item.name}” is no longer available — please update your cart.`)
        return
      }
      if (item.qty > p.stock) {
        toast.error(`Only ${p.stock} left of “${item.name}” — please update your cart.`)
        return
      }
    }
    // Revalidate coupon at order time.
    if (couponCode && couponCheck && !couponCheck.ok) {
      toast.error(`Coupon ${couponCode}: ${couponCheck.error}`)
      return
    }

    setPlacing(true)
    const order: Order = {
      id: `EC-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 900 + 100)}`,
      createdAt: new Date().toISOString(),
      status: 'confirmed',
      customerId: session?.id ?? 'guest',
      paymentStatus: payment === 'cod' ? 'pending' : 'paid',
      statusHistory: [{ status: 'confirmed', at: new Date().toISOString() }],
      items: orderItems,
      subtotal,
      discount: savings + couponDiscount,
      deliveryFee,
      total,
      couponCode: couponCode ?? undefined,
      paymentMethod: payment,
      address,
      contact,
    }
    placeOrder(order)
    if (couponCode && couponCheck?.ok) recordCouponUsage(couponCode)
    clear()
    setTimeout(() => {
      setPlacing(false)
      navigate(`/order/${order.id}`, { state: { order } })
    }, 900)
  }

  const steps = [
    { n: 1, label: 'Contact', done: step > 1 },
    { n: 2, label: 'Address', done: step > 2 },
    { n: 3, label: 'Delivery & Payment', done: false },
  ]

  return (
    <div className="container-page py-8">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Checkout</h1>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-foreground-secondary">
          <AppIcon name="info" size="sm" className="text-warning" />
          Demo checkout — no real payment is processed and no data leaves your browser.
        </p>

        {/* Stepper */}
        <ol className="mt-6 flex items-center gap-2">
          {steps.map((s, i) => (
            <li key={s.n} className="flex flex-1 items-center gap-2">
              <span
                className={cn(
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-extrabold',
                  s.done || step === s.n
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-surface-sunken text-foreground-muted',
                )}
              >
                {s.done ? <AppIcon name="checkmark" size="sm" /> : s.n}
              </span>
              <span
                className={cn(
                  'hidden text-sm font-bold sm:inline',
                  step === s.n ? 'text-foreground' : 'text-foreground-muted',
                )}
              >
                {s.label}
              </span>
              {i < steps.length - 1 && <span className="h-px flex-1 bg-border" aria-hidden="true" />}
            </li>
          ))}
        </ol>

        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-6">
            {/* Step 1: Contact */}
            {step === 1 && (
              <section className="rounded-xl border border-border bg-surface p-6 shadow-xs">
                <h2 className="text-lg font-extrabold">Contact details</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Field label="Full name" error={errors.name}>
                    <input value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })}
                      className="field-input" placeholder="As per government ID" autoComplete="name" />
                  </Field>
                  <Field label="Mobile number" error={errors.phone}>
                    <div className="flex">
                      <span className="flex h-11 items-center rounded-l-md border border-r-0 border-border-strong bg-surface-sunken px-3 text-sm font-bold">
                        +91
                      </span>
                      <input value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })}
                        inputMode="numeric" maxLength={10} className="field-input rounded-l-none" placeholder="98765 43210" autoComplete="tel" />
                    </div>
                  </Field>
                  <Field label="Email" error={errors.email} className="sm:col-span-2">
                    <input type="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })}
                      className="field-input" placeholder="you@example.com" autoComplete="email" />
                  </Field>
                </div>
                <Button className="mt-5 w-full sm:w-auto" onClick={() => validateContact() && setStep(2)}>
                  Continue to address
                  <AppIcon name="arrowRight" size="sm" />
                </Button>
              </section>
            )}

            {/* Step 2: Address */}
            {step === 2 && (
              <section className="rounded-xl border border-border bg-surface p-6 shadow-xs">
                <h2 className="text-lg font-extrabold">Shipping address</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Field label="Full name" error={errors.fullName}>
                    <input value={address.fullName} onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
                      className="field-input" placeholder="Recipient name" />
                  </Field>
                  <Field label="Mobile number" error={errors.phone}>
                    <div className="flex">
                      <span className="flex h-11 items-center rounded-l-md border border-r-0 border-border-strong bg-surface-sunken px-3 text-sm font-bold">+91</span>
                      <input value={address.phone} onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                        inputMode="numeric" maxLength={10} className="field-input rounded-l-none" placeholder="98765 43210" />
                    </div>
                  </Field>
                  <Field label="Flat / House no., street" error={errors.line1} className="sm:col-span-2">
                    <input value={address.line1} onChange={(e) => setAddress({ ...address, line1: e.target.value })}
                      className="field-input" placeholder="12, MG Road, Apartment 4B" />
                  </Field>
                  <Field label="Landmark / Area (optional)">
                    <input value={address.line2} onChange={(e) => setAddress({ ...address, line2: e.target.value })}
                      className="field-input" placeholder="Near city mall" />
                  </Field>
                  <Field label="City / Town" error={errors.city}>
                    <input value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })}
                      className="field-input" placeholder="Mumbai" />
                  </Field>
                  <Field label="State" error={errors.state}>
                    <select value={address.state} onChange={(e) => setAddress({ ...address, state: e.target.value })}
                      className="field-input appearance-none" aria-label="State">
                      <option value="">Select state</option>
                      {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </Field>
                  <Field label="PIN code" error={errors.pincode}>
                    <input value={address.pincode} onChange={(e) => setAddress({ ...address, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                      inputMode="numeric" maxLength={6} className="field-input tabular-nums" placeholder="400001" />
                  </Field>
                </div>
                <div className="mt-5 flex gap-2">
                  <Button variant="secondary" onClick={() => setStep(1)}>Back</Button>
                  <Button onClick={() => validateAddress() && setStep(3)}>
                    Continue
                    <AppIcon name="arrowRight" size="sm" />
                  </Button>
                </div>
              </section>
            )}

            {/* Step 3: Delivery & payment */}
            {step === 3 && (
              <>
                <section className="rounded-xl border border-border bg-surface p-6 shadow-xs">
                  <h2 className="text-lg font-extrabold">Delivery option</h2>
                  <div className="mt-4 space-y-2">
                    {DELIVERY_OPTIONS.map((d) => {
                      const fee = d.id === 'express' ? (freeShipping ? 0 : settings.expressDeliveryFee) : standardFee
                      return (
                        <label
                          key={d.id}
                          className={cn(
                            'flex cursor-pointer items-center justify-between rounded-lg border p-4 transition-colors',
                            deliveryId === d.id
                              ? 'border-primary bg-primary-subtle'
                              : 'border-border hover:border-border-strong',
                          )}
                        >
                          <span className="flex items-center gap-3">
                            <input
                              type="radio"
                              name="delivery"
                              checked={deliveryId === d.id}
                              onChange={() => setDeliveryId(d.id)}
                              className="accent-[var(--primary)]"
                            />
                            <span>
                              <span className="block text-sm font-bold">{d.label}</span>
                              <span className="text-xs text-foreground-secondary">{d.eta}</span>
                            </span>
                          </span>
                          <span className="text-sm font-extrabold tabular-nums">
                            {fee === 0 ? 'FREE' : formatINR(fee)}
                          </span>
                        </label>
                      )
                    })}
                  </div>
                </section>

                <section className="rounded-xl border border-border bg-surface p-6 shadow-xs">
                  <h2 className="text-lg font-extrabold">Payment method</h2>
                  <div className="mt-4 space-y-2">
                    {enabledPayments.map((p) => (
                      <label
                        key={p.id}
                        className={cn(
                          'flex cursor-pointer items-center gap-3 rounded-lg border p-4 transition-colors',
                          payment === p.id
                            ? 'border-primary bg-primary-subtle'
                            : 'border-border hover:border-border-strong',
                        )}
                      >
                        <input
                          type="radio"
                          name="payment"
                          checked={payment === p.id}
                          onChange={() => setPayment(p.id)}
                          className="accent-[var(--primary)]"
                        />
                        <AppIcon name={p.icon} size="lg" className="text-primary" />
                        <span className="flex-1">
                          <span className="block text-sm font-bold">{p.label}</span>
                          <span className="text-xs text-foreground-secondary">{p.hint}</span>
                        </span>
                        {payment === p.id && (
                          <AppIcon name="checkmarkCircle" size="md" className="text-primary" />
                        )}
                      </label>
                    ))}
                  </div>
                  {payment !== 'cod' && (
                    <p className="mt-4 rounded-lg bg-info-subtle px-4 py-3 text-sm font-semibold text-info">
                      Demo only — no card or UPI details are collected or stored.
                    </p>
                  )}
                </section>

                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => setStep(2)}>Back</Button>
                  <Button
                    size="lg"
                    className="flex-1"
                    disabled={placing}
                    onClick={placeDemoOrder}
                  >
                    {placing ? (
                      <>
                        <AppIcon name="spinnerArrow" size="sm" className="animate-spin" />
                        Placing order…
                      </>
                    ) : (
                      <>
                        Place demo order · {formatINR(total)}
                      </>
                    )}
                  </Button>
                </div>
              </>
            )}
          </div>

          {/* Summary */}
          <aside className="h-fit rounded-xl border border-border bg-surface p-5 shadow-xs lg:sticky lg:top-36">
            <h2 className="text-lg font-extrabold">Order summary</h2>
            <ul className="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1">
              {items.map((i) => (
                <li key={cartItemKey(i)} className="flex gap-3">
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md border border-border">
                    <ProductImage src={i.image} alt="" className="h-full w-full" />
                    <span className="absolute -right-0 -top-0 flex h-5 min-w-5 items-center justify-center rounded-bl-md bg-foreground px-1 text-[10px] font-extrabold text-background">
                      {i.qty}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-semibold leading-snug">{i.name}</p>
                    {i.variant && (
                      <p className="text-xs text-foreground-muted">
                        {i.variant.label}: {i.variant.value}
                      </p>
                    )}
                  </div>
                  <span className="text-sm font-bold tabular-nums">
                    {formatINR(i.price * i.qty)}
                  </span>
                </li>
              ))}
            </ul>
            {step > 1 && (
              <div className="mt-4 rounded-lg bg-surface-sunken p-3 text-xs">
                <p className="font-bold">Deliver to</p>
                <p className="mt-1 text-foreground-secondary">
                  {address.fullName || '—'}
                  <br />
                  {address.line1}
                  {address.line2 ? `, ${address.line2}` : ''}
                  <br />
                  {address.city}, {address.state} {address.pincode}
                </p>
              </div>
            )}
            <dl className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
              <div className="flex justify-between text-foreground-secondary">
                <dt>Subtotal</dt>
                <dd className="tabular-nums">{formatINR(subtotal)}</dd>
              </div>
              {savings > 0 && (
                <div className="flex justify-between text-success">
                  <dt>Discounts</dt>
                  <dd className="tabular-nums">−{formatINR(savings + couponDiscount)}</dd>
                </div>
              )}
              {couponCode && (
                <div className="flex justify-between text-success">
                  <dt>Coupon {couponCode}</dt>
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
          </aside>
        </div>
      </div>
    </div>
  )
}

function Field({
  label,
  error,
  children,
  className,
}: {
  label: string
  error?: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <label className={cn('block', className)}>
      <span className="mb-1.5 block text-sm font-bold">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs font-semibold text-error">{error}</span>}
    </label>
  )
}
