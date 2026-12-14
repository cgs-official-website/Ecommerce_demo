import { NavLink } from 'react-router-dom'
import { AppIcon, type IconName } from '@/components/common/AppIcon'
import { useCartStore, cartTotals } from '@/stores/cart-store'
import { cn } from '@/lib/utils'

interface Props {
  onOpenCart: () => void
}

const ITEMS: Array<{ to: string; label: string; icon: IconName; end?: boolean }> = [
  { to: '/', label: 'Home', icon: 'home', end: true },
  { to: '/products', label: 'Shop', icon: 'grid' },
  { to: '/wishlist', label: 'Wishlist', icon: 'heart' },
  { to: '/account', label: 'Account', icon: 'user' },
]

export function MobileBottomNav({ onOpenCart }: Props) {
  const items = useCartStore((s) => s.items)
  const { count } = cartTotals(items)

  return (
    <nav
      aria-label="Mobile"
      className="fixed inset-x-0 bottom-0 z-(--z-sticky) border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      <div className="grid grid-cols-5">
        {ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center gap-0.5 py-2 text-[10px] font-bold',
                isActive ? 'text-primary' : 'text-foreground-muted',
              )
            }
          >
            {({ isActive }) => (
              <>
                <AppIcon name={item.icon} size="lg" className={isActive ? 'text-primary' : ''} />
                {item.label}
              </>
            )}
          </NavLink>
        ))}
        <button
          type="button"
          onClick={onOpenCart}
          className="relative flex flex-col items-center gap-0.5 py-2 text-[10px] font-bold text-foreground-muted"
          aria-label={`Cart, ${count} items`}
        >
          <span className="relative">
            <AppIcon name="cart" size="lg" />
            {count > 0 && (
              <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-extrabold text-primary-foreground">
                {count > 99 ? '99+' : count}
              </span>
            )}
          </span>
          Cart
        </button>
      </div>
    </nav>
  )
}
