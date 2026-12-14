import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { CartItem } from '@/types/cart'

interface CartState {
  items: CartItem[]
  couponCode: string | null
  addItem: (item: Omit<CartItem, 'qty'> & { qty?: number }) => void
  removeItem: (key: string) => void
  updateQty: (key: string, qty: number) => void
  clear: () => void
  setCoupon: (code: string | null) => void
}

/** Stable key for a cart line (product + variant). */
export function cartItemKey(item: Pick<CartItem, 'productId' | 'variant'>): string {
  return `${item.productId}::${item.variant ? `${item.variant.label}=${item.variant.value}` : ''}`
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      couponCode: null,
      addItem: (item) =>
        set((state) => {
          const key = cartItemKey(item)
          const existing = state.items.find((i) => cartItemKey(i) === key)
          if (existing) {
            return {
              items: state.items.map((i) =>
                cartItemKey(i) === key
                  ? { ...i, qty: Math.min(i.qty + (item.qty ?? 1), i.maxQty) }
                  : i,
              ),
            }
          }
          return {
            items: [
              ...state.items,
              { ...item, qty: Math.min(item.qty ?? 1, item.maxQty) },
            ],
          }
        }),
      removeItem: (key) => set((state) => ({ items: state.items.filter((i) => cartItemKey(i) !== key) })),
      updateQty: (key, qty) =>
        set((state) => ({
          items: state.items
            .map((i) => (cartItemKey(i) === key ? { ...i, qty: Math.max(0, Math.min(qty, i.maxQty)) } : i))
            .filter((i) => i.qty > 0),
        })),
      clear: () => set({ items: [], couponCode: null }),
      setCoupon: (code) => set({ couponCode: code }),
    }),
    { name: 'ecom.cart', partialize: (s) => ({ items: s.items, couponCode: s.couponCode }) },
  ),
)

export function cartTotals(items: CartItem[]) {
  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0)
  const mrp = items.reduce((sum, i) => sum + (i.compareAtPrice ?? i.price) * i.qty, 0)
  return {
    subtotal,
    mrp,
    savings: Math.max(0, mrp - subtotal),
    count: items.reduce((sum, i) => sum + i.qty, 0),
  }
}
