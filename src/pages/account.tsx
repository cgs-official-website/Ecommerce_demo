import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { AppIcon, type IconName } from '@/components/common/AppIcon'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatINR } from '@/lib/currency'
import { cn } from '@/lib/utils'
import { useAuthStore, getAccountById } from '@/stores/auth-store'
import { useOrdersStore } from '@/stores/orders-store'
import { useWishlistStore } from '@/stores/wishlist-store'
import { useSupportStore } from '@/stores/support-store'
import type { Order } from '@/types/cart'
import type { SupportTicket } from '@/types/admin'

const TABS: Array<{ to: string; label: string; icon: IconName; end?: boolean }> = [
  { to: '/account', label: 'Overview', icon: 'home', end: true },
  { to: '/account/orders', label: 'My Orders', icon: 'package' },
  { to: '/account/addresses', label: 'Addresses', icon: 'mapPin5' },
  { to: '/account/support', label: 'Support', icon: 'serviceBell1' },
  { to: '/account/profile', label: 'Profile', icon: 'user' },
]

export function AccountLayout() {
  const session = useAuthStore((s) => s.session)
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()

  if (!session) {
    return (
      <div className="container-page flex max-w-md flex-col items-center gap-4 py-24 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-surface-sunken">
          <AppIcon name="lock" size="xl" className="text-foreground-muted" />
        </span>
        <h1 className="text-2xl font-extrabold">Sign in required</h1>
        <p className="text-foreground-secondary">Sign in to view your orders, addresses and support tickets.</p>
        <Link to="/login" state={{ from: '/account' }}>
          <Button>Sign in</Button>
        </Link>
        <Link to="/products" className="text-sm font-bold text-primary hover:underline">
          Continue shopping
        </Link>
      </div>
    )
  }

  return (
    <div className="container-page py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">My Account</h1>
          <p className="mt-1 text-sm text-foreground-secondary">
            Welcome back, <span className="font-bold text-foreground">{session.name}</span>
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={() => {
            logout()
            toast.info('Signed out')
            navigate('/')
          }}
        >
          <AppIcon name="exit" size="sm" /> Sign out
        </Button>
      </div>

      {session.role === 'ADMIN' && (
        <Link
          to="/admin/dashboard"
          className="mb-6 flex items-center gap-3 rounded-xl border border-primary/40 bg-primary-subtle px-4 py-3 text-sm font-bold text-foreground transition-colors hover:bg-primary/20"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <AppIcon name="dashboard" size="md" />
          </span>
          <span className="flex-1">
            Admin Dashboard
            <span className="block text-xs font-semibold text-foreground-secondary">
              Manage products, orders, customers and store settings
            </span>
          </span>
          <AppIcon name="arrowRight" size="md" className="text-primary" />
        </Link>
      )}

      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)] [&>*]:min-w-0">
        <nav aria-label="Account" className="lg:sticky lg:top-36 lg:self-start">
          <ul className="flex gap-1 overflow-x-auto rounded-xl border border-border bg-surface p-1.5 no-scrollbar lg:flex-col lg:overflow-visible">
            {TABS.map((t) => (
              <li key={t.to} className="shrink-0">
                <NavLink
                  to={t.to}
                  end={t.end}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2.5 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-bold transition-colors',
                      isActive
                        ? 'bg-primary-subtle text-foreground'
                        : 'text-foreground-secondary hover:bg-surface-sunken',
                    )
                  }
                >
                  <AppIcon name={t.icon} size="md" />
                  {t.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  )
}

/** Orders belonging to the signed-in account (guest orders stay unlinked). */
function useMyOrders() {
  const session = useAuthStore((s) => s.session)
  const orders = useOrdersStore((s) => s.orders)
  return { session, orders: orders.filter((o) => o.customerId === session?.id) }
}

/* ---------------- Overview ---------------- */

export function AccountOverview() {
  const { session, orders } = useMyOrders()
  const account = getAccountById(session?.id)
  const wishlistCount = useWishlistStore((s) => s.items.length)
  const totalSpent = orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0)

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 [&>*]:min-w-0">
        {[
          { label: 'Orders', value: orders.length, icon: 'package', to: '/account/orders' },
          { label: 'Wishlist', value: wishlistCount, icon: 'heart', to: '/wishlist' },
          { label: 'Total spent', value: formatINR(totalSpent), icon: 'rupee', to: '/account/orders' },
          { label: 'Addresses', value: 1, icon: 'mapPin5', to: '/account/addresses' },
        ].map((s) => (
          <Link
            key={s.label}
            to={s.to}
            className="rounded-xl border border-border bg-surface p-4 shadow-xs transition-shadow hover:shadow-md"
          >
            <AppIcon name={s.icon as IconName} size="lg" className="text-primary" />
            <p className="mt-2 text-xl font-extrabold tabular-nums">{s.value}</p>
            <p className="text-xs font-semibold text-foreground-muted">{s.label}</p>
          </Link>
        ))}
      </div>
      <div className="rounded-xl border border-border bg-surface p-6">
        <h2 className="font-extrabold">Profile</h2>
        <dl className="mt-3 space-y-2 text-sm">
          <div className="flex justify-between gap-3"><dt className="text-foreground-muted">Name</dt><dd className="font-semibold">{account?.name ?? session?.name}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-foreground-muted">Email</dt><dd className="font-semibold">{account?.email ?? session?.email}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-foreground-muted">Phone</dt><dd className="font-semibold">{account?.phone ?? '—'}</dd></div>
        </dl>
        <Link to="/account/profile" className="mt-4 inline-block text-sm font-bold text-primary hover:underline">
          Edit profile →
        </Link>
      </div>
    </div>
  )
}

/* ---------------- Orders ---------------- */

export function AccountOrders() {
  const { orders } = useMyOrders()
  if (orders.length === 0) {
    return (
      <EmptyState
        icon="package"
        title="No orders yet"
        text="When you place a demo order, it will appear here."
        cta={{ to: '/products', label: 'Start shopping' }}
      />
    )
  }
  return (
    <ul className="space-y-4">
      {orders.map((o) => (
        <OrderCard key={o.id} order={o} />
      ))}
    </ul>
  )
}

function OrderCard({ order }: { order: Order }) {
  const itemCount = order.items.reduce((s, i) => s + i.qty, 0)
  return (
    <li className="rounded-xl border border-border bg-surface p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-extrabold">{order.id}</p>
          <p className="text-xs text-foreground-muted">
            {new Date(order.createdAt).toLocaleDateString('en-IN', {
              day: 'numeric', month: 'short', year: 'numeric',
            })}
            {' · '}
            {itemCount} {itemCount === 1 ? 'item' : 'items'}
            {order.couponCode ? ` · ${order.couponCode}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant={order.status === 'delivered' ? 'success' : 'info'} className="capitalize">
            {order.status.replace(/-/g, ' ')}
          </Badge>
          <span className="font-extrabold tabular-nums">{formatINR(order.total)}</span>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-3 overflow-x-auto no-scrollbar">
        {order.items.slice(0, 5).map((i) => (
          <div key={i.productId + (i.variant?.value ?? '')} className="h-14 w-14 shrink-0 overflow-hidden rounded-md border border-border">
            <img src={i.image} alt="" className="h-full w-full object-cover" loading="lazy" />
          </div>
        ))}
        {order.items.length > 5 && (
          <span className="text-xs font-semibold text-foreground-muted">+{order.items.length - 5} more</span>
        )}
      </div>
      <div className="mt-4 flex gap-2">
        <Link to={`/order/${order.id}`}>
          <Button variant="secondary" size="sm">Track order</Button>
        </Link>
        <Link to="/products">
          <Button variant="ghost" size="sm">Reorder</Button>
        </Link>
      </div>
    </li>
  )
}

/* ---------------- Addresses ---------------- */

export function AccountAddresses() {
  const session = useAuthStore((s) => s.session)
  const account = getAccountById(session?.id)
  const [addresses, setAddresses] = useState<Address[]>([
    {
      id: 'addr-1',
      label: 'Home',
      fullName: account?.name ?? session?.name ?? '',
      phone: account?.phone ?? '98765 43210',
      line1: '12, Residency Road, Apartment 4B',
      line2: 'Near City Mall',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400001',
      isDefault: true,
    },
  ])
  const [editing, setEditing] = useState<Address | null>(null)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-extrabold">Saved addresses</h2>
        <Button size="sm" onClick={() => setEditing({
          id: `addr-${Date.now()}`, label: 'Home', fullName: account?.name ?? '', phone: account?.phone ?? '',
          line1: '', line2: '', city: '', state: '', pincode: '', isDefault: addresses.length === 0,
        })}>
          <AppIcon name="plus" size="sm" /> Add address
        </Button>
      </div>
      {addresses.length === 0 && (
        <EmptyState icon="mapPin5" title="No saved addresses" text="Add an address for faster checkout." />
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {addresses.map((a) => (
          <div key={a.id} className="rounded-xl border border-border bg-surface p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <Badge variant={a.isDefault ? 'primary' : 'outline'}>{a.label}</Badge>
              {a.isDefault && <Badge variant="success">Default</Badge>}
            </div>
            <p className="mt-3 text-sm font-bold">{a.fullName}</p>
            <p className="mt-1 text-sm text-foreground-secondary">
              {a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />
              {a.city}, {a.state} {a.pincode}<br />
              {a.phone}
            </p>
            <div className="mt-4 flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => setEditing(a)}>
                <AppIcon name="pencil" size="sm" /> Edit
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setAddresses((list) => list.filter((x) => x.id !== a.id))
                  toast.info('Address removed')
                }}
              >
                <AppIcon name="trash3" size="sm" /> Delete
              </Button>
            </div>
          </div>
        ))}
      </div>
      {editing && (
        <AddressForm
          initial={editing}
          onSave={(a) => {
            setAddresses((list) =>
              list.some((x) => x.id === a.id)
                ? list.map((x) => (x.id === a.id ? a : x))
                : [...list, a],
            )
            setEditing(null)
            toast.success('Address saved')
          }}
          onCancel={() => setEditing(null)}
        />
      )}
    </div>
  )
}

interface Address {
  id: string
  label: string
  fullName: string
  phone: string
  line1: string
  line2?: string
  city: string
  state: string
  pincode: string
  isDefault?: boolean
}

function AddressForm({ initial, onSave, onCancel }: { initial: Address; onSave: (a: Address) => void; onCancel: () => void }) {
  const [a, setA] = useState(initial)
  const [err, setErr] = useState('')
  const save = () => {
    if (!a.fullName || !a.line1 || !a.city || !a.state || !/^\d{6}$/.test(a.pincode)) {
      setErr('Please fill all fields with a valid 6-digit PIN code.')
      return
    }
    onSave(a)
  }
  return (
    <div className="rounded-xl border border-primary/40 bg-surface p-5 shadow-md">
      <h3 className="font-extrabold">{initial.fullName ? 'Edit' : 'New'} address</h3>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <input className="field-input" placeholder="Label (Home/Work)" value={a.label}
          onChange={(e) => setA({ ...a, label: e.target.value })} />
        <input className="field-input" placeholder="Full name" value={a.fullName}
          onChange={(e) => setA({ ...a, fullName: e.target.value })} />
        <input className="field-input sm:col-span-2" placeholder="Flat, street, area" value={a.line1}
          onChange={(e) => setA({ ...a, line1: e.target.value })} />
        <input className="field-input" placeholder="Landmark (optional)" value={a.line2 ?? ''}
          onChange={(e) => setA({ ...a, line2: e.target.value })} />
        <input className="field-input" placeholder="City" value={a.city}
          onChange={(e) => setA({ ...a, city: e.target.value })} />
        <input className="field-input" placeholder="State" value={a.state}
          onChange={(e) => setA({ ...a, state: e.target.value })} />
        <input className="field-input" placeholder="PIN code" inputMode="numeric" maxLength={6} value={a.pincode}
          onChange={(e) => setA({ ...a, pincode: e.target.value.replace(/\D/g, '') })} />
        <input className="field-input" placeholder="Phone" value={a.phone}
          onChange={(e) => setA({ ...a, phone: e.target.value })} />
      </div>
      {err && <p className="mt-2 text-sm font-semibold text-error">{err}</p>}
      <div className="mt-4 flex gap-2">
        <Button size="sm" onClick={save}>Save address</Button>
        <Button size="sm" variant="secondary" onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  )
}

/* ---------------- Support tickets ---------------- */

const TICKET_STATUS_LABEL: Record<SupportTicket['status'], string> = {
  open: 'Open',
  'in-progress': 'In progress',
  'awaiting-customer': 'Awaiting your reply',
  resolved: 'Resolved',
  closed: 'Closed',
}

export function AccountSupport() {
  const session = useAuthStore((s) => s.session)
  const tickets = useSupportStore((s) => s.tickets)
  const reply = useSupportStore((s) => s.reply)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [draft, setDraft] = useState('')

  const mine = tickets.filter(
    (t) => t.customerId === session?.id || (session && t.customerEmail.toLowerCase() === session.email.toLowerCase()),
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-extrabold">Support tickets</h2>
        <Link to="/support">
          <Button size="sm"><AppIcon name="plus" size="sm" /> New ticket</Button>
        </Link>
      </div>
      {mine.length === 0 ? (
        <EmptyState
          icon="serviceBell1"
          title="No support tickets"
          text="Need help with an order or product? Open a ticket and our team will reply here."
          cta={{ to: '/support', label: 'Contact support' }}
        />
      ) : (
        <ul className="space-y-3">
          {mine.map((t) => {
            const open = expanded === t.id
            const lastMsg = t.messages[t.messages.length - 1]
            return (
              <li key={t.id} className="overflow-hidden rounded-xl border border-border bg-surface shadow-xs">
                <button
                  type="button"
                  onClick={() => setExpanded(open ? null : t.id)}
                  aria-expanded={open}
                  className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
                >
                  <div className="min-w-0">
                    <p className="truncate font-extrabold">{t.subject}</p>
                    <p className="mt-0.5 text-xs text-foreground-muted">
                      {t.id} · {new Date(t.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      {lastMsg ? ` · ${lastMsg.authorName}: ${lastMsg.text.slice(0, 60)}` : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge variant={t.status === 'resolved' || t.status === 'closed' ? 'success' : 'info'}>
                      {TICKET_STATUS_LABEL[t.status]}
                    </Badge>
                    <AppIcon name={open ? 'chevronUp' : 'chevronDown'} size="md" className="text-foreground-muted" />
                  </div>
                </button>
                {open && (
                  <div className="border-t border-border px-5 py-4">
                    <ul className="space-y-3">
                      {t.messages.map((m) => (
                        <li key={m.id} className={cn('flex', m.author === 'customer' ? 'justify-end' : 'justify-start')}>
                          <div className={cn(
                            'max-w-[85%] rounded-2xl px-4 py-2.5 text-sm',
                            m.author === 'customer' ? 'rounded-br-sm bg-primary-subtle' : 'rounded-bl-sm bg-surface-sunken',
                          )}>
                            <p className="text-[11px] font-extrabold uppercase tracking-wide text-foreground-muted">
                              {m.authorName}
                            </p>
                            <p className="mt-0.5 whitespace-pre-wrap">{m.text}</p>
                            <p className="mt-1 text-right text-[10px] text-foreground-muted">
                              {new Date(m.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                    {t.status !== 'closed' && t.status !== 'resolved' && (
                      <div className="mt-4 border-t border-border pt-4">
                        <textarea
                          className="field-input min-h-20 py-3"
                          placeholder="Reply to support…"
                          value={draft}
                          onChange={(e) => setDraft(e.target.value)}
                          aria-label="Reply to ticket"
                        />
                        <div className="mt-2 flex justify-end">
                          <Button size="sm" disabled={draft.trim().length < 2}
                            onClick={() => {
                              reply(t.id, 'customer', session?.name ?? 'Customer', draft.trim())
                              setDraft('')
                              toast.success('Reply sent')
                            }}>
                            Send reply
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

/* ---------------- Profile ---------------- */

export function AccountProfile() {
  const session = useAuthStore((s) => s.session)
  const account = getAccountById(session?.id)
  const updateProfile = useAuthStore((s) => s.updateProfile)
  const [prefs, setPrefs] = useState({ offers: true, orderUpdates: true, newsletter: false })
  const [name, setName] = useState(account?.name ?? '')
  const [email, setEmail] = useState(account?.email ?? '')

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-surface p-6 shadow-xs">
        <h2 className="font-extrabold">Personal information</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-bold">Full name</span>
            <input className="field-input" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-bold">Email</span>
            <input type="email" className="field-input" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
        </div>
        <Button
          className="mt-4"
          size="sm"
          onClick={() => {
            if (!/^\S+@\S+\.\S+$/.test(email) || name.trim().length < 2) {
              toast.error('Enter a valid name and email')
              return
            }
            if (session) updateProfile(session.id, { name: name.trim(), email: email.trim() })
            toast.success('Profile updated')
          }}
        >
          Save changes
        </Button>
      </section>

      <section className="rounded-xl border border-border bg-surface p-6 shadow-xs">
        <h2 className="font-extrabold">Notification preferences</h2>
        <div className="mt-4 space-y-1">
          {(
            [
              ['offers', 'Offers & promotions', 'Exclusive deals and new arrivals'],
              ['orderUpdates', 'Order updates', 'Delivery status and tracking alerts'],
              ['newsletter', 'Newsletter', 'Weekly product picks and tips'],
            ] as const
          ).map(([key, label, desc]) => (
            <label key={key} className="flex cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 hover:bg-surface-sunken">
              <span>
                <span className="block text-sm font-bold">{label}</span>
                <span className="text-xs text-foreground-muted">{desc}</span>
              </span>
              <input
                type="checkbox"
                checked={prefs[key]}
                onChange={(e) => setPrefs({ ...prefs, [key]: e.target.checked })}
                className="h-5 w-5 accent-[var(--primary)]"
              />
            </label>
          ))}
        </div>
        <Button size="sm" variant="secondary" className="mt-4" onClick={() => toast.success('Preferences saved')}>
          Save preferences
        </Button>
      </section>
    </div>
  )
}

/* ---------------- Shared ---------------- */

function EmptyState({
  icon,
  title,
  text,
  cta,
}: {
  icon: IconName
  title: string
  text: string
  cta?: { to: string; label: string }
}) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-border-strong py-16 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-surface-sunken">
        <AppIcon name={icon} size="xl" className="text-foreground-muted" />
      </span>
      <div>
        <p className="font-extrabold">{title}</p>
        <p className="mt-1 text-sm text-foreground-secondary">{text}</p>
      </div>
      {cta && (
        <Link to={cta.to}>
          <Button variant="secondary" size="sm">{cta.label}</Button>
        </Link>
      )}
    </div>
  )
}
