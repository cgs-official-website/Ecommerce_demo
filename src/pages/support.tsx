import { useState } from 'react'
import { toast } from 'sonner'
import { AppIcon, type IconName } from '@/components/common/AppIcon'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

/* ---------------- Help centre ---------------- */

const HELP_TOPICS: Array<{ icon: IconName; title: string; desc: string }> = [
  { icon: 'truckDelivery1', title: 'Orders & shipping', desc: 'Track orders, delivery timelines and shipping info.' },
  { icon: 'refreshCircle1Clockwise', title: 'Returns & refunds', desc: '7-day easy returns on eligible items.' },
  { icon: 'creditCards', title: 'Payments', desc: 'UPI, cards, net banking and cash on delivery.' },
  { icon: 'shield2Check', title: 'Product authenticity', desc: 'How we verify every product we sell.' },
  { icon: 'user', title: 'Account help', desc: 'Manage your profile, addresses and preferences.' },
  { icon: 'message2Question', title: 'Contact support', desc: 'Reach our care team via chat or email.' },
]

const FAQS: Array<{ q: string; a: string }> = [
  {
    q: 'Is this a real store?',
    a: 'No — this is a front-end demo. Products, prices, ratings and stock are mock data. Checkout simulates the full flow without processing payments or storing credentials.',
  },
  {
    q: 'How does delivery work?',
    a: 'Enter a PIN code on any product page to check delivery availability and estimated time. Orders above ₹499 qualify for free standard delivery.',
  },
  {
    q: 'What payment methods are supported?',
    a: 'The demo checkout supports UPI, credit/debit cards and cash on delivery. No real payment details are collected.',
  },
  {
    q: 'Can I return a product?',
    a: 'Eligible items can be returned within 7 days of delivery. Since this is a demo, returns are simulated only.',
  },
  {
    q: 'How do coupons work?',
    a: 'Try WELCOME10 for 10% off or FREESHIP for free delivery. Apply them in the cart or at checkout.',
  },
  {
    q: 'Where is my order?',
    a: 'After placing a demo order, visit Account → My Orders to see the tracking timeline.',
  },
]

export function HelpPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  return (
    <div className="container-page py-10">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-3xl font-extrabold tracking-tight">How can we help?</h1>
        <p className="mt-2 text-foreground-secondary">
          Browse topics or jump straight to answers.
        </p>
      </div>

      <div className="mx-auto mt-10 grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {HELP_TOPICS.map((t) => (
          <button
            key={t.title}
            type="button"
            onClick={() => {
              setOpenFaq(null)
              document.getElementById('faqs')?.scrollIntoView({ behavior: 'smooth' })
            }}
            className="rounded-xl border border-border bg-surface p-5 text-left shadow-xs transition-shadow hover:shadow-md"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary-subtle text-primary">
              <AppIcon name={t.icon} size="lg" />
            </span>
            <p className="mt-3 font-extrabold">{t.title}</p>
            <p className="mt-1 text-sm text-foreground-secondary">{t.desc}</p>
          </button>
        ))}
      </div>

      <section id="faqs" className="mx-auto mt-14 max-w-3xl">
        <h2 className="text-xl font-extrabold">Frequently asked questions</h2>
        <div className="mt-4 space-y-2">
          {FAQS.map((f, i) => (
            <div key={f.q} className="overflow-hidden rounded-xl border border-border bg-surface">
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                aria-expanded={openFaq === i}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
              >
                <span className="text-sm font-bold">{f.q}</span>
                <AppIcon
                  name={openFaq === i ? 'chevronUp' : 'chevronDown'}
                  size="md"
                  className="shrink-0 text-foreground-muted"
                />
              </button>
              {openFaq === i && (
                <p className="border-t border-border px-5 py-4 text-sm text-foreground-secondary">
                  {f.a}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

/* ---------------- FAQ page ---------------- */

export function FaqPage() {
  const [open, setOpen] = useState<number | null>(0)
  const categories = ['Orders', 'Payments', 'Returns', 'Account']
  return (
    <div className="container-page py-10">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-extrabold tracking-tight">Frequently asked questions</h1>
        <p className="mt-2 text-foreground-secondary">
          Everything you need to know about shopping with us.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {categories.map((c) => (
            <Badge key={c} variant="outline">{c}</Badge>
          ))}
        </div>
        <div className="mt-8 space-y-2">
          {FAQS.map((f, i) => (
            <div key={f.q} className="overflow-hidden rounded-xl border border-border bg-surface">
              <button
                type="button"
                onClick={() => setOpen(open === i ? null : i)}
                aria-expanded={open === i}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
              >
                <span className="text-sm font-bold">{f.q}</span>
                <AppIcon name={open === i ? 'chevronUp' : 'chevronDown'} size="md" className="shrink-0 text-foreground-muted" />
              </button>
              {open === i && <p className="border-t border-border px-5 py-4 text-sm text-foreground-secondary">{f.a}</p>}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ---------------- Contact ---------------- */

export function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (form.name.trim().length < 2) errs.name = 'Required'
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'Valid email required'
    if (form.message.trim().length < 10) errs.message = 'Tell us a bit more (10+ characters)'
    setErrors(errs)
    if (Object.keys(errs).length) return
    toast.success('Message sent! We\'ll get back to you soon (simulated).')
    setForm({ name: '', email: '', subject: '', message: '' })
  }

  return (
    <div className="container-page py-10">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-3xl font-extrabold tracking-tight">Contact us</h1>
        <p className="mt-2 text-foreground-secondary">
          Questions about an order or product? We're here to help.
        </p>

        <div className="mt-8 grid gap-8 md:grid-cols-[minmax(0,1fr)_320px]">
          <form onSubmit={submit} className="space-y-4 rounded-xl border border-border bg-surface p-6 shadow-xs" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-bold">Name</span>
                <input className="field-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                {errors.name && <span className="mt-1 block text-xs font-semibold text-error">{errors.name}</span>}
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-bold">Email</span>
                <input type="email" className="field-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                {errors.email && <span className="mt-1 block text-xs font-semibold text-error">{errors.email}</span>}
              </label>
            </div>
            <label className="block">
              <span className="mb-1.5 block text-sm font-bold">Subject</span>
              <input className="field-input" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="Order issue, product question…" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-bold">Message</span>
              <textarea className="field-input min-h-32 py-3" value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="How can we help?" />
              {errors.message && <span className="mt-1 block text-xs font-semibold text-error">{errors.message}</span>}
            </label>
            <Button type="submit">Send message</Button>
          </form>

          <aside className="space-y-4">
            {[
              { icon: 'phone' as IconName, title: 'Phone', lines: ['+91 98765 43210', 'Mon–Sat, 9am–9pm IST'] },
              { icon: 'envelope' as IconName, title: 'Email', lines: ['care@ecommerce.example', 'We reply within 24h'] },
              { icon: 'mapPin5' as IconName, title: 'Office', lines: ['Level 4, Tech Park, Mumbai', 'Maharashtra 400001'] },
            ].map((c) => (
              <div key={c.title} className="rounded-xl border border-border bg-surface p-5 shadow-xs">
                <p className="flex items-center gap-2 font-extrabold">
                  <AppIcon name={c.icon} size="md" className="text-primary" /> {c.title}
                </p>
                {c.lines.map((l) => (
                  <p key={l} className="mt-1 text-sm text-foreground-secondary">{l}</p>
                ))}
              </div>
            ))}
          </aside>
        </div>
      </div>
    </div>
  )
}
