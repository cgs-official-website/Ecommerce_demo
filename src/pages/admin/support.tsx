import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { AppIcon } from '@/components/common/AppIcon'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useSupportStore } from '@/stores/support-store'
import { useAuthStore } from '@/stores/auth-store'
import type { TicketStatus, TicketPriority } from '@/types/admin'
import { AdminPageHeader, AdminEmptyState, StatusBadge } from '@/components/admin/ui'
import { cn } from '@/lib/utils'

const STATUSES: TicketStatus[] = ['open', 'in-progress', 'awaiting-customer', 'resolved', 'closed']
const PRIORITIES: TicketPriority[] = ['low', 'medium', 'high', 'urgent']

const CATEGORY_LABELS: Record<string, string> = {
  order: 'Order', product: 'Product', payment: 'Payment', delivery: 'Delivery', returns: 'Returns', general: 'General',
}

export function AdminSupportPage() {
  const tickets = useSupportStore((s) => s.tickets)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    return tickets.filter((t) => {
      if (status && t.status !== status) return false
      if (priority && t.priority !== priority) return false
      if (query && !`${t.id} ${t.subject} ${t.customerName} ${t.customerEmail}`.toLowerCase().includes(query)) return false
      return true
    })
  }, [tickets, q, status, priority])

  return (
    <div>
      <AdminPageHeader title="Support tickets" subtitle="Customer enquiries — replies appear in the customer's account" />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <AppIcon name="search" size="sm" className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tickets…"
            className="field-input pl-9" aria-label="Search tickets" />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="field-input w-auto" aria-label="Filter by status">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s.replace(/-/g, ' ')}</option>)}
        </select>
        <select value={priority} onChange={(e) => setPriority(e.target.value)} className="field-input w-auto" aria-label="Filter by priority">
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <span className="ml-auto text-sm font-semibold text-foreground-secondary">{filtered.length} tickets</span>
      </div>

      {filtered.length === 0 ? (
        <AdminEmptyState icon="serviceBell1" title="No tickets" text="Customer support tickets will appear here." />
      ) : (
        <ul className="space-y-3">
          {filtered.map((t) => {
            const last = t.messages[t.messages.length - 1]
            return (
              <li key={t.id}>
                <Link to={`/admin/support/${t.id}`}
                  className="block rounded-xl border border-border bg-surface p-4 shadow-xs transition-shadow hover:shadow-md">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={t.status} />
                      <Badge variant="outline">{CATEGORY_LABELS[t.category]}</Badge>
                      <StatusBadge status={t.priority} />
                    </div>
                    <span className="text-xs text-foreground-muted">
                      {new Date(t.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </span>
                  </div>
                  <p className="mt-2 font-extrabold">{t.subject}</p>
                  <p className="mt-0.5 text-sm text-foreground-secondary">
                    {t.customerName} · {t.id}
                    {t.relatedOrderId ? ` · re: ${t.relatedOrderId}` : ''}
                  </p>
                  {last && (
                    <p className="mt-2 line-clamp-1 text-xs text-foreground-muted">
                      Last: {last.author === 'support' ? 'Support' : last.authorName} — {last.text}
                    </p>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export function AdminTicketDetailPage() {
  const { id } = useParams()
  const tickets = useSupportStore((s) => s.tickets)
  const reply = useSupportStore((s) => s.reply)
  const setStatus = useSupportStore((s) => s.setStatus)
  const setPriority = useSupportStore((s) => s.setPriority)
  const session = useAuthStore((s) => s.session)

  const [text, setText] = useState('')
  const ticket = tickets.find((t) => t.id === id)

  if (!ticket) {
    return <AdminEmptyState icon="serviceBell1" title="Ticket not found" text={`No ticket matches “${id}”.`}
      action={<Link to="/admin/support"><Button size="sm" variant="secondary">Back to tickets</Button></Link>} />
  }

  const send = () => {
    if (text.trim().length < 2) return
    reply(ticket.id, 'support', session?.name ?? 'Support', text.trim())
    setText('')
    toast.success('Reply sent (simulated)')
  }

  return (
    <div>
      <AdminPageHeader
        title={ticket.subject}
        subtitle={`${ticket.id} · ${ticket.customerName} <${ticket.customerEmail}>`}
        actions={
          <Link to="/admin/support">
            <Button variant="secondary" size="sm"><AppIcon name="arrowLeft" size="sm" /> All tickets</Button>
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-4">
          {/* Conversation */}
          <section className="rounded-xl border border-border bg-surface p-5 shadow-xs">
            <h2 className="font-extrabold">Conversation</h2>
            <ul className="mt-4 space-y-3">
              {ticket.messages.map((m) => (
                <li key={m.id} className={cn('flex', m.author === 'support' ? 'justify-end' : 'justify-start')}>
                  <div className={cn(
                    'max-w-[85%] rounded-2xl px-4 py-2.5 text-sm',
                    m.author === 'support'
                      ? 'rounded-br-sm bg-primary-subtle'
                      : 'rounded-bl-sm bg-surface-sunken',
                  )}>
                    <p className="text-[11px] font-extrabold uppercase tracking-wide text-foreground-muted">
                      {m.authorName} · {m.author}
                    </p>
                    <p className="mt-0.5 whitespace-pre-wrap">{m.text}</p>
                    <p className="mt-1 text-right text-[10px] text-foreground-muted">
                      {new Date(m.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
                    </p>
                  </div>
                </li>
              ))}
            </ul>

            {ticket.status !== 'closed' && ticket.status !== 'resolved' ? (
              <div className="mt-5 border-t border-border pt-4">
                <textarea
                  className="field-input min-h-24 py-3"
                  placeholder="Write a reply… (visible to the customer)"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  aria-label="Reply message"
                />
                <div className="mt-2 flex justify-end gap-2">
                  <Button size="sm" onClick={send} disabled={text.trim().length < 2}>
                    <AppIcon name="chatBubble2" size="sm" />
                    Send reply
                  </Button>
                </div>
              </div>
            ) : (
              <p className="mt-4 rounded-lg bg-surface-sunken px-4 py-3 text-sm text-foreground-secondary">
                This ticket is {ticket.status} — reopen it to reply.
              </p>
            )}
          </section>
        </div>

        {/* Meta */}
        <div className="space-y-4">
          <section className="rounded-xl border border-border bg-surface p-5 shadow-xs">
            <h2 className="font-extrabold">Details</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-2"><dt className="text-foreground-muted">Category</dt><dd className="font-semibold">{CATEGORY_LABELS[ticket.category]}</dd></div>
              {ticket.relatedOrderId && (
                <div className="flex justify-between gap-2"><dt className="text-foreground-muted">Order</dt><dd className="font-semibold">{ticket.relatedOrderId}</dd></div>
              )}
              <div className="flex justify-between gap-2"><dt className="text-foreground-muted">Created</dt><dd className="font-semibold">{new Date(ticket.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-foreground-muted">Updated</dt><dd className="font-semibold">{new Date(ticket.updatedAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</dd></div>
            </dl>
          </section>

          <section className="rounded-xl border border-border bg-surface p-5 shadow-xs">
            <h2 className="font-extrabold">Status</h2>
            <div className="mt-3 space-y-1.5">
              {STATUSES.map((s) => (
                <button key={s} type="button" onClick={() => { setStatus(ticket.id, s); toast.success(`Status → ${s.replace(/-/g, ' ')}`) }}
                  className={cn(
                    'flex w-full items-center justify-between rounded-lg border px-3 py-2 text-sm font-bold capitalize transition-colors',
                    ticket.status === s ? 'border-primary bg-primary-subtle text-foreground' : 'border-border text-foreground-secondary hover:border-foreground-muted',
                  )}>
                  {s.replace(/-/g, ' ')}
                  {ticket.status === s && <AppIcon name="checkmark" size="sm" className="text-primary" />}
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-border bg-surface p-5 shadow-xs">
            <h2 className="font-extrabold">Priority</h2>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {PRIORITIES.map((p) => (
                <button key={p} type="button" onClick={() => { setPriority(ticket.id, p); toast.success(`Priority → ${p}`) }}
                  className={cn(
                    'rounded-full border px-3 py-1 text-xs font-bold capitalize transition-colors',
                    ticket.priority === p ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-foreground-secondary hover:border-foreground-muted',
                  )}>
                  {p}
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
