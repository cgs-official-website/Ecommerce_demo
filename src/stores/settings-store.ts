import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { StoreSettings } from '@/types/admin'

/**
 * Store settings — consumed by the storefront (announcement bar, delivery
 * fees, payment methods) and edited from /admin/settings.
 */

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: 'E-Commerce',
  supportEmail: 'care@ecommerce.example',
  announcement: 'Free delivery on orders above ₹499 · Use code WELCOME10 for 10% off your first order',
  announcementVisible: true,
  standardDeliveryFee: 49,
  freeDeliveryAbove: 499,
  expressDeliveryFee: 99,
  enabledPayments: ['upi', 'card', 'cod'],
  lowStockThreshold: 10,
}

interface SettingsState extends StoreSettings {
  update: (patch: Partial<StoreSettings>) => void
  reset: () => void
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      update: (patch) => set(patch),
      reset: () => set({ ...DEFAULT_SETTINGS }),
    }),
    {
      name: 'ecom.settings',
      version: 1,
      partialize: (s) => {
        const { update, reset, ...rest } = s
        void update
        void reset
        return rest
      },
    },
  ),
)
