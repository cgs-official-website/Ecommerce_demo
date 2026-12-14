import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { AppIcon } from '@/components/common/AppIcon'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatINR } from '@/lib/currency'
import { useAuthStore } from '@/stores/auth-store'
import { useOrdersStore } from '@/stores/orders-store'
import { useSupportStore } from '@/stores/support-store'
import type { Account } from '@/types/admin'
import { AdminPageHeader, AdminTable, Td, StatusBadge, AdminEmptyState, ConfirmDialog } from '@/components/admin/ui'
import { cn } from '@/lib/utils'

export function AdminCustomersPage() {
  const accounts = useAuthStore((s) => s.accounts)
  const orders = useOrdersStore((s) => s.orders)
  const setAccountActive = useAuthStore((s) => s.setAccountActive)

  const [q, setQ] = useState('')
  const [role, setRole] = useState('')
  const [confirmToggle, setConfirmToggle] = useState<Account | null>(null)

  const customers = useMemo(() => {
    const query = q.trim().toLowerCase()
    return accounts.filter((a) => {
      if (role && a.role !== role) return false
      if (query && !`${a.name} ${a.email} ${a.phone ?? ''}`.toLowerCase().includes(query)) return false
      return true
    })
  }, [accounts, q, role])

  const statsFor = (id: string) => {
    const mine = orders.filter((o) => o.customerId === id)
    return {
      orders: mine.length,
      spent: mine.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0),
    }
  }

  return (
    <div>
      <AdminPageHeader title="Customers" subtitle="Registered demonstration accounts" />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <AppIcon name="search" size="sm" className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, phone…"
            className="field-input pl-9" aria-label="Search customers" />
        </div>
        <select value={role} onChange={(e) => setRole(e.target.value)} className="field-input w-auto" aria-label="Filter by role">
          <option value="">All roles</option>
          <option value="CUSTOMER">Customers</option>
          <option value="ADMIN">Admins</option>
        </select>
        <span className="ml-auto text-sm font-semibold text-foreground-secondary">{customers.length} accounts</span>
      </div>

      {customers.length === 0 ? (
        <AdminEmptyState icon="users" title="No customers found" />
      ) : (
        <AdminTable head={['Customer', 'Role', 'Orders', 'Total spent', 'Joined', 'Status', 'Actions']} minWidth={820}>
          {customers.map((a) => {
            const st = statsFor(a.id)
            return (
              <tr key={a.id} className={cn(!a.active && 'opacity-60')}>
                <Td>
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-subtle font-extrabold text-primary">
                      {a.name.slice(0, 1).toUpperCase()}
                    </span>
                    <div>
                      <p className="font-bold">{a.name}</p>
                      <p className="text-xs text-foreground-muted">{a.email}{a.phone ? ` · ${a.phone}` : ''}</p>
                    </div>
                  </div>
                </Td>
                <Td><Badge variant={a.role === 'ADMIN' ? 'primary' : 'outline'}>{a.role.toLowerCase()}</Badge></Td>
                <Td className="tabular-nums">{st.orders}</Td>
                <Td className="font-bold tabular-nums">{formatINR(st.spent)}</Td>
                <Td className="whitespace-nowrap text-xs text-foreground-secondary">
                  {new Date(a.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </Td>
                <Td><StatusBadge status={a.active ? 'active' : 'archived'} /></Td>
                <Td>
                  <div className="flex items-center gap-1">
                    <Link to={`/admin/customers/${a.id}`}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-foreground-secondary hover:bg-surface-sunken"
                      aria-label={`View ${a.name}`} title="View">
                      <AppIcon name="eye" size="sm" />
                    </Link>
                    {a.role === 'CUSTOMER' && (
                      <button type="button"
                        onClick={() => setConfirmToggle(a)}
                        className={cn('flex h-8 w-8 items-center justify-center rounded-md',
                          a.active ? 'text-foreground-secondary hover:bg-surface-sunken' : 'text-success hover:bg-success-subtle')}
                        aria-label={a.active ? `Deactivate ${a.name}` : `Activate ${a.name}`}
                        title={a.active ? 'Deactivate' : 'Activate'}>
                        <AppIcon name={a.active ? 'lock' : 'checkmarkCircle'} size="sm" />
                      </button>
                    )}
                  </div>
                </Td>
              </tr>
            )
          })}
        </AdminTable>
      )}

      <ConfirmDialog
        open={!!confirmToggle}
        title={confirmToggle?.active ? 'Deactivate customer?' : 'Activate customer?'}
        message={
          confirmToggle?.active
            ? `“${confirmToggle.name}” will be signed out and unable to log in or act until reactivated.`
            : `“${confirmToggle?.name}” will be able to sign in again.`
        }
        confirmLabel={confirmToggle?.active ? 'Deactivate' : 'Activate'}
        destructive={!!confirmToggle?.active}
        onConfirm={() => {
          if (confirmToggle) {
            setAccountActive(confirmToggle.id, !confirmToggle.active)
            toast.success(confirmToggle.active ? 'Customer deactivated' : 'Customer activated')
          }
        }}
        onCancel={() => setConfirmToggle(null)}
      />
    </div>
  )
}

export function AdminCustomerDetailPage() {
  const { id } = useParams()
  const accounts = useAuthStore((s) => s.accounts)
  const orders = useOrdersStore((s) => s.orders)
  const tickets = useSupportStore((s) => s.tickets)
  const account = accounts.find((a) => a.id === id)

  if (!account) {
    return <AdminEmptyState icon="users" title="Customer not found" text={`No account matches “${id}”.`}
      action={<Link to="/admin/customers"><Button size="sm" variant="secondary">Back to customers</Button></Link>} />
  }

  const mine = orders.filter((o) => o.customerId === account.id)
  const spent = mine.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0)
  const myTickets = tickets.filter((t) => t.customerId === account.id || t.customerEmail === account.email)

  return (
    <div>
      <AdminPageHeader
        title={account.name}
        subtitle={account.email}
        actions={
          <Link to="/admin/customers">
            <Button variant="secondary" size="sm"><AppIcon name="arrowLeft" size="sm" /> All customers</Button>
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <section className="h-fit rounded-xl border border-border bg-surface p-5 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-subtle text-xl font-extrabold text-primary">
              {account.name.slice(0, 1).toUpperCase()}
            </span>
            <div>
              <p className="font-extrabold">{account.name}</p>
              <Badge variant={account.role === 'ADMIN' ? 'primary' : 'outline'} className="mt-1">{account.role.toLowerCase()}</Badge>
            </div>
          </div>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between gap-2"><dt className="text-foreground-muted">Email</dt><dd className="truncate font-semibold">{account.email}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-foreground-muted">Phone</dt><dd className="font-semibold">{account.phone ?? '—'}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-foreground-muted">Joined</dt><dd className="font-semibold">{new Date(account.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-foreground-muted">Status</dt><dd><StatusBadge status={account.active ? 'active' : 'archived'} /></dd></div>
          </dl>
          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-border pt-4 text-center">
            <div className="rounded-lg bg-surface-sunken p-3">
              <p className="text-lg font-extrabold tabular-nums">{mine.length}</p>
              <p className="text-[11px] font-semibold text-foreground-muted">Orders</p>
            </div>
            <div className="rounded-lg bg-surface-sunken p-3">
              <p className="text-lg font-extrabold tabular-nums">{formatINR(spent)}</p>
              <p className="text-[11px] font-semibold text-foreground-muted">Spent</p>
            </div>
          </div>
        </section>

        <div className="space-y-6">
          <section className="rounded-xl border border-border bg-surface p-5 shadow-xs">
            <h2 className="font-extrabold">Order history</h2>
            {mine.length === 0 ? (
              <p className="mt-3 text-sm text-foreground-secondary">No orders yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-border">
                {mine.map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                    <div>
                      <Link to={`/admin/orders/${o.id}`} className="text-sm font-bold hover:text-primary">{o.id}</Link>
                      <p className="text-xs text-foreground-muted">
                        {new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · {o.items.reduce((s, i) => s + i.qty, 0)} items
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={o.status} />
                      <span className="text-sm font-extrabold tabular-nums">{formatINR(o.total)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-border bg-surface p-5 shadow-xs">
            <h2 className="font-extrabold">Support tickets</h2>
            {myTickets.length === 0 ? (
              <p className="mt-3 text-sm text-foreground-secondary">No support tickets.</p>
            ) : (
              <ul className="mt-3 divide-y divide-border">
                {myTickets.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <Link to={`/admin/support/${t.id}`} className="block truncate text-sm font-bold hover:text-primary">{t.subject}</Link>
                      <p className="text-xs text-foreground-muted">{t.id} · {new Date(t.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</p>
                    </div>
                    <StatusBadge status={t.status} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
