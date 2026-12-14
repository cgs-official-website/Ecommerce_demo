import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { AppIcon } from '@/components/common/AppIcon'
import { useCatalog } from '@/hooks/use-catalog'
import { useSettingsStore } from '@/stores/settings-store'
import { Button } from '@/components/ui/button'

const SHOP_LINKS = [
  { to: '/products', label: 'All Products' },
  { to: '/products?sort=discount', label: 'Deals & Offers' },
  { to: '/products?sort=newest', label: 'New Arrivals' },
  { to: '/products?sort=rating', label: 'Top Rated' },
  { to: '/category/electronics', label: 'Electronics' },
  { to: '/category/mens-fashion', label: "Men's Fashion" },
]

const HELP_LINKS = [
  { to: '/help', label: 'Help Centre' },
  { to: '/support', label: 'Support Tickets' },
  { to: '/faq', label: 'FAQs' },
  { to: '/contact', label: 'Contact Us' },
  { to: '/account/orders', label: 'Track Order' },
  { to: '/account', label: 'My Account' },
  { to: '/design-system', label: 'Design System', devOnly: true },
]

export function Footer() {
  const [email, setEmail] = useState('')
  const { activeCategories } = useCatalog()
  const settings = useSettingsStore()

  const subscribe = (e: React.FormEvent) => {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      toast.error('Please enter a valid email address')
      return
    }
    toast.success('Subscribed! Check your inbox for a welcome offer.')
    setEmail('')
  }

  return (
    <footer className="mt-auto border-t border-border bg-surface">
      {/* Newsletter */}
      <div className="border-b border-border bg-highlight/40">
        <div className="container-page flex flex-col items-center gap-6 py-10 text-center md:flex-row md:justify-between md:text-left">
          <div className="max-w-md">
            <h2 className="text-xl font-extrabold">Get 10% off your first order</h2>
            <p className="mt-1 text-sm text-foreground-secondary">
              Subscribe for deals, new arrivals and member-only offers.
            </p>
          </div>
          <form onSubmit={subscribe} className="flex w-full max-w-md gap-2">
            <label htmlFor="newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              className="h-11 min-w-0 flex-1 rounded-md border border-border-strong bg-surface px-4 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <Button type="submit">Subscribe</Button>
          </form>
        </div>
      </div>

      {/* Link columns */}
      <div className="container-page grid grid-cols-2 gap-8 py-12 md:grid-cols-4">
        <div className="col-span-2 md:col-span-1">
          <Link to="/" className="flex items-center gap-2 text-lg font-extrabold">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <AppIcon name="shoppingBasket" size="md" />
            </span>
            E-Commerce<span className="text-primary">.</span>
          </Link>
          <p className="mt-3 text-sm text-foreground-secondary">
            A premium multi-category storefront for Indian customers. Curated products, honest
            prices, fast delivery.
          </p>
          <div className="mt-4 flex gap-2">
            {(['instagram', 'facebookFill', 'twitterFill', 'youtube'] as const).map((icon) => (
              <a
                key={icon}
                href="#"
                onClick={(e) => e.preventDefault()}
                aria-label={`Follow us on ${icon}`}
                className="flex h-9 w-9 items-center justify-center rounded-md border border-border text-foreground-secondary transition-colors hover:bg-surface-sunken hover:text-foreground"
              >
                <AppIcon name={icon} size="md" />
              </a>
            ))}
          </div>
        </div>

        <nav aria-label="Shop">
          <h3 className="text-sm font-extrabold uppercase tracking-wide text-foreground">Shop</h3>
          <ul className="mt-3 space-y-2">
            {SHOP_LINKS.filter((l) => !('devOnly' in l) || import.meta.env.DEV).map((l) => (
              <li key={l.label}>
                <Link to={l.to} className="text-sm text-foreground-secondary hover:text-primary">
                  {l.label}
                </Link>
              </li>
            ))}
            {activeCategories.slice(0, 6).map((c) => (
              <li key={c.slug}>
                <Link
                  to={`/category/${c.slug}`}
                  className="text-sm text-foreground-secondary hover:text-primary"
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Customer service">
          <h3 className="text-sm font-extrabold uppercase tracking-wide text-foreground">
            Customer Service
          </h3>
          <ul className="mt-3 space-y-2">
            {HELP_LINKS.filter((l) => !('devOnly' in l) || import.meta.env.DEV).map((l) => (
              <li key={l.label}>
                <Link to={l.to} className="text-sm text-foreground-secondary hover:text-primary">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h3 className="text-sm font-extrabold uppercase tracking-wide text-foreground">
            We Accept
          </h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {(['visa', 'mastercard', 'googlePay', 'paypal', 'amazonPay'] as const).map((icon) => (
              <span
                key={icon}
                className="flex h-9 items-center gap-1 rounded-md border border-border bg-surface-sunken px-2 text-[10px] font-bold uppercase text-foreground-secondary"
              >
                <AppIcon name={icon} size="sm" />
                {icon}
              </span>
            ))}
          </div>
          <div className="mt-4 space-y-2 text-sm text-foreground-secondary">
            <p className="flex items-center gap-2">
              <AppIcon name="phone" size="sm" /> +91 98765 43210
            </p>
            <p className="flex items-center gap-2">
              <AppIcon name="envelope" size="sm" />{' '}
              <span className="break-all">{settings.supportEmail}</span>
            </p>
            <p className="flex items-center gap-2">
              <AppIcon name="alarmClock" size="sm" /> Mon–Sat, 9am–9pm IST
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-5 text-xs text-foreground-muted sm:flex-row">
          <p>© {new Date().getFullYear()} E-Commerce. All rights reserved.</p>
          <p className="flex items-center gap-1.5">
            <AppIcon name="rupee" size="xs" />
            Prices in INR (₹) · Demo storefront — no real transactions
          </p>
        </div>
      </div>
    </footer>
  )
}
