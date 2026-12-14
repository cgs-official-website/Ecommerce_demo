import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { AppIcon, type IconName } from '@/components/common/AppIcon'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'
import { useOrdersStore } from '@/stores/orders-store'
import { useSupportStore } from '@/stores/support-store'
import type { TicketCategory, TicketPriority, SupportTicket } from '@/types/admin'

const CATEGORIES: Array<{ id: TicketCategory; label: string; icon: IconName; desc: string }> = [
  { id: 'order', label: 'Order issue', icon: 'package', desc: 'Tracking, delays, cancellations' },
  { id: 'product', label: 'Product question', icon: 'boxClosed', desc: 'Specs, availability, authenticity' },
  { id: 'payment', label: 'Payment', icon: 'creditCards', desc: 'UPI, card, refunds, COD' },
  { id: 'delivery', label: 'Delivery', icon: 'truckDelivery1', desc: 'PIN code, timelines, shipping' },
  { id: 'returns', label: 'Returns & refunds', icon: 'refreshCircle1Clockwise', desc: '7-day easy returns' },
  { id: 'general', label: 'General enquiry', icon: 'message2Question', desc: 'Anything else' },
]

const PRIORITIES: Array<{ id: TicketPriority; label: string }> = [
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Medium' },
  { id: 'high', label: 'High' },
  { id: 'urgent', label: 'Urgent' },
]

const STATUS_LABEL: Record<SupportTicket['status'], string> = {
  open: 'Open',
  'in-progress': 'In progress',
  'awaiting-customer': 'Awaiting your reply',
  resolved: 'Resolved',
  closed: 'Closed',
}

export function SupportPage() {
  const session = useAuthStore((s) => s.session)
  const orders = useOrdersStore((s) => s.orders)
  const tickets = useSupportStore((s) => s.tickets)
  const createTicket = useSupportStore((s) => s.createTicket)

  const [category, setCategory] = useState<TicketCategory>('general')
  const [priority, setPriority] = useState<TicketPriority>('medium')
  const [relatedOrderId, setRelatedOrderId] = useState('')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submittedId, setSubmittedId] = useState<string | null>(null)
  const [expanded, setExpanded] = useState<string | null>(null)

  const myTickets = tickets.filter(
    (t) =>
      (session && (t.customerId === session.id || t.customerEmail.toLowerCase() === session.email.toLowerCase())) ||
      (!session && false),
  )

  const myOrders = session ? orders.filter((o) => o.customerId === session.id) : []

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (subject.trim().length < 4) errs.subject = 'Give your ticket a subject (4+ characters)'
    if (message.trim().length < 10) errs.message = 'Describe your issue (10+ characters)'
    setErrors(errs)
    if (Object.keys(errs).length) return

    const ticket = createTicket({
      customerName: session?.name ?? 'Guest shopper',
      customerEmail: session?.email ?? 'guest@ecommerce.demo',
      customerId: session?.id,
      subject: subject.trim(),
      category,
      priority,
      relatedOrderId: relatedOrderId || undefined,
      message: message.trim(),
    })
    setSubmittedId(ticket.id)
    setSubject('')
    setMessage('')
    toast.success(`Ticket ${ticket.id} created`)
  }

  return (
    <div className="container-page py-10">
      {/* Hero */}
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-3xl font-extrabold tracking-tight">Customer support</h1>
        <p className="mt-2 text-foreground-secondary">
          This is a demonstration store — tickets are handled locally and replies appear in your account.
        </p>
      </div>

      <div className="mx-auto mt-10 grid max-w-5xl gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-8">
          {/* Ticket form */}
          <section className="rounded-xl border border-border bg-surface p-6 shadow-xs">
            <h2 className="text-lg font-extrabold">Open a support ticket</h2>
            <p className="mt-1 text-sm text-foreground-secondary">
              {session ? `Signed in as ${session.name}` : 'Sign in to track your tickets, or submit as a guest.'}
            </p>

            {submittedId && (
              <div className="mt-4 flex items-center gap-3 rounded-lg border border-success/40 bg-success-subtle px-4 py-3 text-sm font-semibold text-success">
                <AppIcon name="checkmarkCircle" size="md" />
                Ticket {submittedId} created — our team will reply here.
              </div>
            )}

            <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
              <div>
                <p className="mb-2 text-sm font-bold">What do you need help with?</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {CATEGORIES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCategory(c.id)}
                      aria-pressed={category === c.id}
                      className={cn(
                        'flex items-start gap-3 rounded-lg border p-3 text-left transition-colors',
                        category === c.id
                          ? 'border-primary bg-primary-subtle'
                          : 'border-border hover:border-border-strong',
                      )}
                    >
                      <AppIcon name={c.icon} size="lg" className={cn('mt-0.5 shrink-0', category === c.id ? 'text-primary' : 'text-foreground-muted')} />
                      <span>
                        <span className="block text-sm font-bold">{c.label}</span>
                        <span className="block text-xs text-foreground-secondary">{c.desc}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-bold">Subject</span>
                  <input className="field-input" value={subject} onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. Order EC-… hasn't arrived" />
                  {errors.subject && <span className="mt-1 block text-xs font-semibold text-error">{errors.subject}</span>}
                </label>
                <div className="block">
                  <span className="mb-1.5 block text-sm font-bold">Priority</span>
                  <div className="flex gap-1.5">
                    {PRIORITIES.map((p) => (
                      <button key={p.id} type="button" onClick={() => setPriority(p.id)}
                        className={cn(
                          'flex-1 rounded-lg border px-2 py-2 text-xs font-bold capitalize transition-colors',
                          priority === p.id ? 'border-primary bg-primary-subtle' : 'border-border text-foreground-secondary hover:border-border-strong',
                        )}>
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {myOrders.length > 0 && (
                <label className="block">
                  <span className="mb-1.5 block text-sm font-bold">Related order (optional)</span>
                  <select className="field-input" value={relatedOrderId} onChange={(e) => setRelatedOrderId(e.target.value)}>
                    <option value="">None</option>
                    {myOrders.map((o) => (
                      <option key={o.id} value={o.id}>{o.id} — {new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</option>
                    ))}
                  </select>
                </label>
              )}

              <label className="block">
                <span className="mb-1.5 block text-sm font-bold">Message</span>
                <textarea className="field-input min-h-32 py-3" value={message} onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your issue in detail…" />
                {errors.message && <span className="mt-1 block text-xs font-semibold text-error">{errors.message}</span>}
              </label>

              {!session && (
                <p className="rounded-lg bg-info-subtle px-4 py-3 text-xs font-semibold text-info">
                  You're browsing as a guest — the ticket will be linked to your email.{' '}
                  <Link to="/login" className="underline">Sign in</Link> to track replies in your account.
                </p>
              )}

              <Button type="submit" size="lg">Submit ticket</Button>
            </form>
          </section>

          {/* My tickets */}
          {session && myTickets.length > 0 && (
            <section className="rounded-xl border border-border bg-surface p-6 shadow-xs">
              <h2 className="text-lg font-extrabold">My tickets</h2>
              <ul className="mt-4 space-y-3">
                {myTickets.map((t) => {
                  const open = expanded === t.id
                  return (
                    <li key={t.id} className="overflow-hidden rounded-lg border border-border">
                      <button type="button" onClick={() => setExpanded(open ? null : t.id)} aria-expanded={open}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold">{t.subject}</p>
                          <p className="text-xs text-foreground-muted">{t.id}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <Badge variant={t.status === 'resolved' || t.status === 'closed' ? 'success' : 'info'}>
                            {STATUS_LABEL[t.status]}
                          </Badge>
                          <AppIcon name={open ? 'chevronUp' : 'chevronDown'} size="md" className="text-foreground-muted" />
                        </div>
                      </button>
                      {open && (
                        <div className="space-y-3 border-t border-border bg-surface-sunken/40 px-4 py-4">
                          {t.messages.map((m) => (
                            <div key={m.id} className={cn('flex', m.author === 'customer' ? 'justify-end' : 'justify-start')}>
                              <div className={cn(
                                'max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm',
                                m.author === 'customer' ? 'bg-primary-subtle' : 'bg-surface',
                              )}>
                                <p className="text-[11px] font-extrabold text-foreground-muted">{m.authorName}</p>
                                <p className="mt-0.5 whitespace-pre-wrap">{m.text}</p>
                              </div>
                            </div>
                          ))}
                          <Link to="/account/support" className="inline-block text-xs font-bold text-primary hover:underline">
                            Reply in account →
                          </Link>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
        </div>

        {/* Contact details */}
        <aside className="h-fit space-y-4">
          <div className="rounded-xl border border-border bg-surface p-5 shadow-xs">
            <p className="flex items-center gap-2 font-extrabold">
              <AppIcon name="serviceBell1" size="md" className="text-primary" /> Support hours
            </p>
            <p className="mt-2 text-sm text-foreground-secondary">Mon–Sat · 9:00 AM – 6:00 PM IST</p>
            <p className="mt-1 text-xs text-foreground-muted">Demo store — no real calls or emails are sent.</p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-5 shadow-xs">
            <p className="font-extrabold">Quick answers</p>
            <ul className="mt-3 space-y-2">
              {[
                { to: '/faq', label: 'Browse FAQs' },
                { to: '/account/orders', label: 'Track an order' },
                { to: '/products', label: 'Continue shopping' },
              ].map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="text-sm font-semibold text-primary hover:underline">{l.label} →</Link>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  )
}
