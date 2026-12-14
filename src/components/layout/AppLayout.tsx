import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AppIcon } from '@/components/common/AppIcon'
import { SiteHeader } from './site-header'
import { CartDrawer } from './cart-drawer'
import { Footer } from './footer'
import { MobileBottomNav } from './mobile-bottom-nav'
import { useResolvedTheme } from '@/hooks/use-resolved-theme'

function BackToTop() {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 600)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  if (!visible) return null
  return (
    <button
      type="button"
      aria-label="Back to top"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className="fixed bottom-20 right-4 z-(--z-dropdown) flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-foreground shadow-lg transition-colors hover:bg-surface-sunken lg:bottom-6"
    >
      <AppIcon name="arrowUp" size="lg" />
    </button>
  )
}

export function AppLayout() {
  const [cartOpen, setCartOpen] = useState(false)
  const { pathname } = useLocation()
  const resolved = useResolvedTheme()

  // Close drawer on route change (state adjustment during render).
  const [prevPath, setPrevPath] = useState(pathname)
  if (prevPath !== pathname) {
    setPrevPath(pathname)
    setCartOpen(false)
  }

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <SiteHeader onOpenCart={() => setCartOpen(true)} />
      <main className="flex-1 pb-16 lg:pb-0">
        <Outlet />
      </main>
      <Footer />
      <MobileBottomNav onOpenCart={() => setCartOpen(true)} />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
      <BackToTop />
      <Toaster
        position="bottom-right"
        theme={resolved === 'dark' ? 'dark' : 'light'}
        toastOptions={{
          style: {
            fontFamily: 'var(--font-sans)',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border)',
            background: 'var(--surface-elevated)',
            color: 'var(--fg)',
          },
        }}
      />
    </div>
  )
}
