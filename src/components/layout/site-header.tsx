import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { AppIcon } from '@/components/common/AppIcon'
import { ThemeSwitcher } from '@/components/common/ThemeSwitcher'
import { useCatalog } from '@/hooks/use-catalog'
import { useSettingsStore } from '@/stores/settings-store'
import { useAuthStore } from '@/stores/auth-store'
import { useCartStore, cartTotals } from '@/stores/cart-store'
import { useWishlistStore } from '@/stores/wishlist-store'
import { cn } from '@/lib/utils'
import { formatINR } from '@/lib/currency'
import { ProductImage } from '@/components/storefront/product-image'
import { RatingStars } from '@/components/storefront/rating-stars'

function CartButton({ onOpen }: { onOpen: () => void }) {
  const items = useCartStore((s) => s.items)
  const { count } = cartTotals(items)
  return (
    <button
      type="button"
      onClick={onOpen}
      className="relative flex h-11 items-center gap-2 rounded-md px-2 text-foreground-secondary transition-colors hover:bg-surface-sunken hover:text-foreground"
      aria-label={`Shopping cart, ${count} items`}
    >
      <AppIcon name="cart" size="lg" />
      <span className="hidden text-sm font-semibold lg:inline">Cart</span>
      {count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-extrabold text-primary-foreground">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </button>
  )
}

function SearchBar() {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const navigate = useNavigate()
  const boxRef = useRef<HTMLDivElement>(null)
  const { visible } = useCatalog()

  const suggestions = q.trim().length >= 2
    ? visible
        .filter(
          (p) =>
            p.name.toLowerCase().includes(q.trim().toLowerCase()) ||
            p.brand.toLowerCase().includes(q.trim().toLowerCase()) ||
            p.tags.some((t) => t.toLowerCase().includes(q.trim().toLowerCase())),
        )
        .slice(0, 6)
    : []

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  const submit = (query: string) => {
    const query2 = query.trim()
    if (!query2) return
    setOpen(false)
    navigate(`/search?q=${encodeURIComponent(query2)}`)
  }

  return (
    <div ref={boxRef} className="relative order-last w-full min-w-0 max-w-2xl flex-1 basis-full md:order-none md:basis-0">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault()
          submit(q)
        }}
        className="flex h-12 items-center overflow-hidden rounded-lg border border-border-strong bg-surface shadow-xs transition-shadow focus-within:ring-2 focus-within:ring-ring"
      >
        <AppIcon name="search" size="md" className="ml-4 text-foreground-muted" />
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setOpen(true)
            setActive(-1)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setActive((i) => Math.min(i + 1, suggestions.length - 1))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActive((i) => Math.max(i - 1, -1))
            } else if (e.key === 'Enter' && active >= 0 && suggestions[active]) {
              e.preventDefault()
              navigate(`/product/${suggestions[active].slug}`)
              setOpen(false)
            } else if (e.key === 'Escape') {
              setOpen(false)
            }
          }}
          placeholder="Search for products, brands and more"
          aria-label="Search products"
          className="h-full min-w-0 flex-1 bg-transparent px-3 text-base text-foreground placeholder:text-foreground-muted focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        <button
          type="submit"
          className="flex h-full items-center gap-2 bg-primary px-5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-hover"
        >
          <span className="hidden sm:inline">Search</span>
          <AppIcon name="search" size="md" />
        </button>
      </form>

      <AnimatePresence>
        {open && suggestions.length > 0 && (
          <motion.ul
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="absolute inset-x-0 top-full z-(--z-dropdown) mt-2 overflow-hidden rounded-xl border border-border bg-surface shadow-lg"
            role="listbox"
          >
            {suggestions.map((p, i) => (
              <li key={p.id}>
                <Link
                  to={`/product/${p.slug}`}
                  onClick={() => setOpen(false)}
                  onMouseEnter={() => setActive(i)}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2.5 transition-colors',
                    i === active ? 'bg-surface-sunken' : 'hover:bg-surface-sunken',
                  )}
                  role="option"
                  aria-selected={i === active}
                >
                  <ProductImage src={p.image} alt="" className="h-11 w-11 shrink-0 rounded-md" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-foreground">
                      {p.name}
                    </span>
                    <span className="flex items-center gap-1.5 text-xs text-foreground-muted">
                      <RatingStars rating={p.rating} size="xs" />
                      {formatINR(p.price)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={() => submit(q)}
                className="flex w-full items-center justify-center gap-2 border-t border-border px-3 py-2.5 text-sm font-semibold text-primary hover:bg-surface-sunken"
              >
                See all results for “{q.trim()}”
                <AppIcon name="arrowRight" size="sm" />
              </button>
            </li>
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}

function CategoriesMenu() {
  const { activeCategories } = useCatalog()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const btnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        btnRef.current?.focus()
      }
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const closeAll = () => setOpen(false)

  return (
    <div ref={ref} className="relative">
      <button
        ref={btnRef}
        type="button"
        className="hidden h-full items-center gap-1.5 px-3 text-sm font-bold text-foreground hover:bg-surface-sunken lg:flex lg:px-4"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && !open) {
            e.preventDefault()
            setOpen(true)
          }
        }}
      >
        <AppIcon name="grid" size="md" />
        Categories
        <AppIcon name={open ? 'chevronUp' : 'chevronDown'} size="sm" className="text-foreground-muted" />
      </button>

      {/* Desktop mega-menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 top-full z-(--z-dropdown) mt-1 w-[min(92vw,560px)] overflow-hidden rounded-xl border border-border bg-surface shadow-xl"
            role="menu"
          >
            <div className="grid max-h-[70vh] grid-cols-2 gap-1 overflow-y-auto p-3 sm:grid-cols-3">
              <Link
                to="/products"
                role="menuitem"
                onClick={closeAll}
                className="col-span-full flex items-center gap-2.5 rounded-lg bg-primary-subtle px-3 py-2.5 text-sm font-extrabold text-foreground"
              >
                <AppIcon name="grid" size="md" className="text-primary" />
                All Products
              </Link>
              {activeCategories.map((c) => (
                <Link
                  key={c.slug}
                  to={`/category/${c.slug}`}
                  role="menuitem"
                  onClick={closeAll}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-foreground-secondary transition-colors hover:bg-surface-sunken hover:text-foreground"
                >
                  <AppIcon name={c.icon} size="md" className="shrink-0 text-primary" />
                  <span className="truncate">{c.name}</span>
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function AccountMenu() {
  const session = useAuthStore((s) => s.session)
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const btnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        btnRef.current?.focus()
      }
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!session) {
    return (
      <Link
        to="/login"
        className="hidden h-11 items-center gap-2 rounded-md px-2 text-foreground-secondary transition-colors hover:bg-surface-sunken hover:text-foreground md:flex"
      >
        <AppIcon name="user" size="lg" />
        <span className="flex flex-col items-start leading-tight">
          <span className="text-[10px] font-bold uppercase text-foreground-muted">Hello,</span>
          <span className="max-w-28 truncate text-sm font-semibold text-foreground">Sign in</span>
        </span>
      </Link>
    )
  }

  const itemCls =
    'flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-foreground-secondary transition-colors hover:bg-surface-sunken hover:text-foreground'

  return (
    <div ref={ref} className="relative hidden md:block">
      <button
        ref={btnRef}
        type="button"
        className="flex h-11 items-center gap-2 rounded-md px-2 text-foreground-secondary transition-colors hover:bg-surface-sunken hover:text-foreground"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Account menu for ${session.name}`}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && !open) {
            e.preventDefault()
            setOpen(true)
          }
        }}
      >
        <AppIcon name="user" size="lg" />
        <span className="hidden flex-col items-start leading-tight xl:flex">
          <span className="text-[10px] font-bold uppercase text-foreground-muted">Hello,</span>
          <span className="max-w-28 truncate text-sm font-semibold text-foreground">
            {session.name.split(' ')[0]}
          </span>
        </span>
        <AppIcon
          name={open ? 'chevronUp' : 'chevronDown'}
          size="sm"
          className="hidden text-foreground-muted xl:block"
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full z-(--z-dropdown) mt-1 w-60 overflow-hidden rounded-xl border border-border bg-surface shadow-xl"
            role="menu"
          >
            <div className="border-b border-border px-4 py-3">
              <p className="truncate text-sm font-extrabold text-foreground">{session.name}</p>
              <p className="truncate text-xs text-foreground-muted">{session.email}</p>
            </div>
            <div className="p-1.5">
              <Link to="/account" role="menuitem" className={itemCls} onClick={() => setOpen(false)}>
                <AppIcon name="user" size="md" className="text-primary" />
                My Account
              </Link>
              <Link
                to="/account/orders"
                role="menuitem"
                className={itemCls}
                onClick={() => setOpen(false)}
              >
                <AppIcon name="package" size="md" className="text-primary" />
                My Orders
              </Link>
              {session.role === 'ADMIN' && (
                <Link
                  to="/admin/dashboard"
                  role="menuitem"
                  className={cn(itemCls, 'font-extrabold text-foreground')}
                  onClick={() => setOpen(false)}
                >
                  <AppIcon name="dashboard" size="md" className="text-primary" />
                  Admin Dashboard
                </Link>
              )}
              <div className="my-1.5 border-t border-border" />
              <button
                type="button"
                role="menuitem"
                className={itemCls}
                onClick={() => {
                  setOpen(false)
                  logout()
                  navigate('/')
                }}
              >
                <AppIcon name="exit" size="md" />
                Sign out
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function MobileCategoryDrawer() {
  const { activeCategories } = useCatalog()
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        className="flex h-full items-center gap-2 px-3 text-sm font-bold text-foreground lg:hidden"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <AppIcon name="menuHamburger1" size="md" />
        Categories
      </button>
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-(--z-overlay) bg-overlay lg:hidden"
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.25, ease: [0.32, 0.72, 0, 1] }}
              className="fixed inset-y-0 left-0 z-(--z-modal) w-72 max-w-[85vw] overflow-y-auto border-r border-border bg-background p-5 lg:hidden"
              role="dialog"
              aria-modal="true"
              aria-label="Categories"
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-extrabold">Categories</h2>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close categories"
                  className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-surface-sunken"
                >
                  <AppIcon name="close" size="lg" />
                </button>
              </div>
              <ul className="space-y-0.5">
                <li>
                  <Link
                    to="/products"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-extrabold text-foreground hover:bg-surface-sunken"
                  >
                    <AppIcon name="grid" size="md" className="text-primary" /> All Products
                  </Link>
                </li>
                {activeCategories.map((c) => (
                  <li key={c.slug}>
                    <Link
                      to={`/category/${c.slug}`}
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-foreground-secondary hover:bg-surface-sunken hover:text-foreground"
                    >
                      <AppIcon name={c.icon} size="md" className="text-primary" /> {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}

export function SiteHeader({ onOpenCart }: { onOpenCart: () => void }) {
  const wishlistCount = useWishlistStore((s) => s.items.length)
  const settings = useSettingsStore()
  const session = useAuthStore((s) => s.session)
  return (
    <header className="sticky top-0 z-(--z-sticky)">
      {/* Announcement bar */}
      {settings.announcementVisible && settings.announcement && (
        <div className="bg-primary text-primary-foreground">
          <p className="container-page flex h-9 items-center justify-center gap-2 text-xs font-bold sm:text-sm">
            <AppIcon name="truckDelivery1" size="sm" />
            {settings.announcement}
          </p>
        </div>
      )}

      <div className="border-b border-border bg-background/95 backdrop-blur-md">
        <div className="container-page flex min-h-16 flex-wrap items-center gap-x-3 gap-y-2 py-2 md:h-16 md:flex-nowrap md:gap-5 md:py-0">
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2 text-lg font-extrabold tracking-tight"
            aria-label="E-Commerce home"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <AppIcon name="shoppingBasket" size="md" label="Store" />
            </span>
            <span className="hidden sm:inline">
              E-Commerce<span className="text-primary">...</span>
            </span>
          </Link>

          {/* Delivery location (demo) */}
          <button
            type="button"
            className="hidden items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-semibold text-foreground-secondary transition-colors hover:bg-surface-sunken xl:flex"
            title="Delivery location"
          >
            <AppIcon name="mapPin5" size="md" className="text-primary" />
            <span className="flex flex-col items-start leading-tight">
              <span className="text-[10px] font-bold uppercase text-foreground-muted">Deliver to</span>
              <span className="text-xs font-bold text-foreground">Mumbai 400001</span>
            </span>
          </button>

          <SearchBar />

          <div className="flex shrink-0 items-center gap-1">
            <AccountMenu />
            {session?.role === 'ADMIN' && (
              <Link
                to="/admin/dashboard"
                className="flex h-11 w-11 items-center justify-center rounded-md text-foreground-secondary transition-colors hover:bg-surface-sunken hover:text-foreground"
                aria-label="Admin dashboard"
                title="Admin dashboard"
              >
                <AppIcon name="dashboard" size="lg" />
              </Link>
            )}
            <ThemeSwitcher />
            <Link
              to="/wishlist"
              className="relative flex h-11 w-11 items-center justify-center rounded-md text-foreground-secondary transition-colors hover:bg-surface-sunken hover:text-foreground"
              aria-label={`Wishlist, ${wishlistCount} items`}
            >
              <AppIcon name="heart" size="lg" />
              {wishlistCount > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-extrabold text-accent-foreground">
                  {wishlistCount > 99 ? '99+' : wishlistCount}
                </span>
              )}
            </Link>
            <CartButton onOpen={onOpenCart} />
          </div>
        </div>
      </div>

      <nav aria-label="Store navigation" className="border-t border-border bg-surface">
        <div className="container-page flex h-11 items-center gap-1">
          <CategoriesMenu />
          <MobileCategoryDrawer />
          <div className="hidden flex-1 items-center gap-0.5 overflow-x-auto no-scrollbar lg:flex">
            <NavLink
              to="/products"
              className={({ isActive }) =>
                cn(
                  'whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-semibold transition-colors',
                  isActive
                    ? 'bg-primary-subtle text-foreground'
                    : 'text-foreground-secondary hover:bg-surface-sunken hover:text-foreground',
                )
              }
            >
              All Products
            </NavLink>
            <NavLink
              to="/support"
              className={({ isActive }) =>
                cn(
                  'whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-semibold transition-colors',
                  isActive
                    ? 'bg-primary-subtle text-foreground'
                    : 'text-foreground-secondary hover:bg-surface-sunken hover:text-foreground',
                )
              }
            >
              Support
            </NavLink>
          </div>
          <Link
            to="/products?sort=discount"
            className="ml-auto flex items-center gap-1.5 whitespace-nowrap rounded-md bg-discount-subtle px-3 py-1.5 text-sm font-bold text-discount"
          >
            <AppIcon name="badgeDecagramPercent" size="sm" />
            Deals
          </Link>
        </div>
      </nav>
    </header>
  )
}
