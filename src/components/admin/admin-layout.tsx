import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { AppIcon, type IconName } from '@/components/common/AppIcon'
import { ThemeSwitcher } from '@/components/common/ThemeSwitcher'
import { useAuthStore } from '@/stores/auth-store'
import { useSupportStore } from '@/stores/support-store'
import { cn } from '@/lib/utils'

interface NavItem {
  to: string
  label: string
  icon: IconName
  end?: boolean
}

interface NavGroup {
  label: string
  items: NavItem[]
}

const NAV: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { to: '/admin/dashboard', label: 'Dashboard', icon: 'dashboard' },
      { to: '/admin/analytics', label: 'Analytics', icon: 'barChartDollar' },
    ],
  },
  {
    label: 'Catalogue',
    items: [
      { to: '/admin/products', label: 'Products', icon: 'boxClosed' },
      { to: '/admin/categories', label: 'Categories', icon: 'grid' },
      { to: '/admin/brands', label: 'Brands', icon: 'tag' },
      { to: '/admin/inventory', label: 'Inventory', icon: 'list' },
    ],
  },
  {
    label: 'Sales',
    items: [
      { to: '/admin/orders', label: 'Orders', icon: 'package' },
      { to: '/admin/customers', label: 'Customers', icon: 'users' },
      { to: '/admin/coupons', label: 'Coupons', icon: 'badgeDecagramPercent' },
    ],
  },
  {
    label: 'Customer Experience',
    items: [
      { to: '/admin/reviews', label: 'Reviews', icon: 'starFill' },
      { to: '/admin/support', label: 'Support tickets', icon: 'serviceBell1' },
    ],
  },
  {
    label: 'Administration',
    items: [{ to: '/admin/settings', label: 'Store settings', icon: 'cog' }],
  },
]

const CRUMBS: Record<string, string> = {
  dashboard: 'Dashboard',
  analytics: 'Analytics',
  products: 'Products',
  categories: 'Categories',
  brands: 'Brands',
  inventory: 'Inventory',
  orders: 'Orders',
  customers: 'Customers',
  coupons: 'Coupons',
  reviews: 'Reviews',
  support: 'Support tickets',
  settings: 'Store settings',
  new: 'New product',
  edit: 'Edit',
}

function SidebarContent({ onNavigate, collapsed }: { onNavigate?: () => void; collapsed?: boolean }) {
  const openTickets = useSupportStore((s) => s.tickets.filter((t) => t.status !== 'resolved' && t.status !== 'closed').length)
  return (
    <div className="flex h-full flex-col">
      <div className={cn('flex h-16 items-center gap-2.5 border-b border-border', collapsed ? 'justify-center px-2' : 'px-5')}>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <AppIcon name="shoppingBasket" size="md" label="Store" />
        </span>
        {!collapsed && (
          <div className="leading-tight">
            <p className="text-sm font-extrabold">E-Commerce</p>
            <p className="text-[11px] font-bold uppercase tracking-wide text-foreground-muted">Admin</p>
          </div>
        )}
      </div>
      <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3 py-4">
        {NAV.map((g) => (
          <div key={g.label} className="mb-5">
            {!collapsed && (
              <p className="mb-1.5 px-3 text-[10px] font-extrabold uppercase tracking-widest text-foreground-muted">
                {g.label}
              </p>
            )}
            <ul className="space-y-0.5">
              {g.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    title={collapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold transition-colors',
                        collapsed && 'justify-center px-0',
                        isActive
                          ? 'bg-primary-subtle text-foreground'
                          : 'text-foreground-secondary hover:bg-surface-sunken hover:text-foreground',
                      )
                    }
                  >
                    <AppIcon name={item.icon} size="md" className="shrink-0" />
                    {!collapsed && <span className="flex-1">{item.label}</span>}
                    {!collapsed && item.to === '/admin/support' && openTickets > 0 && (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-extrabold text-accent-foreground">
                        {openTickets}
                      </span>
                    )}
                    {collapsed && item.to === '/admin/support' && openTickets > 0 && (
                      <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-extrabold text-accent-foreground">
                        {openTickets}
                      </span>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-border p-3">
        <Link
          to="/"
          title="View storefront"
          className={cn(
            'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-foreground-secondary transition-colors hover:bg-surface-sunken hover:text-foreground',
            collapsed && 'justify-center px-0',
          )}
          onClick={onNavigate}
        >
          <AppIcon name="home" size="md" />
          {!collapsed && 'View storefront'}
        </Link>
      </div>
    </div>
  )
}

function AdminHeader() {
  const session = useAuthStore((s) => s.session)
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [mobileNav, setMobileNav] = useState(false)

  const segments = pathname.replace(/^\/admin\/?/, '').split('/').filter(Boolean)
  const crumbs = segments.map((s) => CRUMBS[s] ?? (s.length > 12 ? `${s.slice(0, 8)}…` : s))

  return (
    <>
      <header className="sticky top-0 z-(--z-sticky) flex h-16 items-center gap-3 border-b border-border bg-background/95 px-4 backdrop-blur-md sm:px-6">
        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-md text-foreground-secondary hover:bg-surface-sunken lg:hidden"
          onClick={() => setMobileNav(true)}
          aria-label="Open admin navigation"
        >
          <AppIcon name="menuHamburger1" size="lg" />
        </button>

        <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
          <ol className="flex items-center gap-1.5 text-sm">
            <li>
              <Link to="/admin/dashboard" className="font-bold text-primary hover:underline">
                Admin
              </Link>
            </li>
            {crumbs.map((c, i) => (
              <li key={i} className="flex items-center gap-1.5">
                <AppIcon name="chevronRight" size={12} className="text-foreground-muted" />
                <span className={cn('truncate', i === crumbs.length - 1 ? 'font-bold text-foreground' : 'text-foreground-muted')}>
                  {c}
                </span>
              </li>
            ))}
          </ol>
        </nav>

        <div className="flex items-center gap-1.5">
          <ThemeSwitcher />
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="flex h-10 items-center gap-2 rounded-md px-2 text-sm font-bold text-foreground-secondary transition-colors hover:bg-surface-sunken hover:text-foreground"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-subtle text-primary">
                <AppIcon name="user" size="md" />
              </span>
              <span className="hidden max-w-32 truncate sm:inline">{session?.name}</span>
              <AppIcon name="chevronDown" size="sm" className="text-foreground-muted" />
            </button>
            <AnimatePresence>
              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} aria-hidden="true" />
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 z-50 mt-1 w-52 overflow-hidden rounded-xl border border-border bg-surface py-1 shadow-lg"
                    role="menu"
                  >
                    <div className="border-b border-border px-4 py-2.5">
                      <p className="truncate text-sm font-extrabold">{session?.name}</p>
                      <p className="truncate text-xs text-foreground-muted">{session?.email}</p>
                    </div>
                    <Link
                      to="/"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-foreground-secondary hover:bg-surface-sunken"
                    >
                      <AppIcon name="home" size="md" /> View storefront
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false)
                        logout()
                        navigate('/login', { replace: true })
                      }}
                      className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-semibold text-error hover:bg-error-subtle"
                    >
                      <AppIcon name="exit" size="md" /> Sign out
                    </button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* Mobile nav drawer */}
      <AnimatePresence>
        {mobileNav && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-(--z-overlay) bg-overlay lg:hidden"
              onClick={() => setMobileNav(false)}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.25, ease: [0.32, 0.72, 0, 1] }}
              className="fixed inset-y-0 left-0 z-(--z-modal) w-72 max-w-[85vw] border-r border-border bg-background lg:hidden"
              role="dialog"
              aria-modal="true"
              aria-label="Admin navigation"
            >
              <button
                type="button"
                onClick={() => setMobileNav(false)}
                aria-label="Close navigation"
                className="absolute right-3 top-4 flex h-9 w-9 items-center justify-center rounded-md text-foreground-muted hover:bg-surface-sunken"
              >
                <AppIcon name="close" size="lg" />
              </button>
              <SidebarContent onNavigate={() => setMobileNav(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  )
}

function DesktopSidebar() {
  const [collapsed, setCollapsed] = useState(false)
  return (
    <aside
      className={cn(
        'sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-border bg-surface transition-[width] duration-200 lg:flex',
        collapsed ? 'w-[68px]' : 'w-60',
      )}
    >
      <div className="flex-1 overflow-hidden">
        <SidebarContent collapsed={collapsed} />
      </div>
      <button
        type="button"
        onClick={() => setCollapsed((v) => !v)}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        className="flex h-11 items-center justify-center border-t border-border text-foreground-muted transition-colors hover:bg-surface-sunken hover:text-foreground"
      >
        <AppIcon name={collapsed ? 'chevronRight' : 'chevronLeft'} size="md" />
      </button>
    </aside>
  )
}

export function AdminLayout() {
  // Keep the storefront scroll position independent.
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [])

  return (
    <div className="flex min-h-dvh bg-background text-foreground">
      <DesktopSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminHeader />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
