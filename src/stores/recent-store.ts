import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Product } from '@/types/product'

interface RecentState {
  items: Product[]
  push: (product: Product) => void
  clear: () => void
}

/** Recently viewed products (max 12), persisted locally. */
export const useRecentStore = create<RecentState>()(
  persist(
    (set) => ({
      items: [],
      push: (product) =>
        set((state) => ({
          items: [product, ...state.items.filter((p) => p.id !== product.id)].slice(0, 12),
        })),
      clear: () => set({ items: [] }),
    }),
    { name: 'ecom.recent' },
  ),
)
