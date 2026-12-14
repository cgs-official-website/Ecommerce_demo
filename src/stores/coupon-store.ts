import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Coupon, CouponValidation } from '@/types/admin'

/**
 * Shared coupon store — admin CRUD and checkout validation read the same data.
 * Seeded with the demo codes referenced across the storefront.
 */

interface CouponState {
  coupons: Coupon[]
  addCoupon: (c: Omit<Coupon, 'id' | 'usedCount'>) => Coupon
  updateCoupon: (id: string, patch: Partial<Coupon>) => void
  deleteCoupon: (id: string) => boolean
  toggleCoupon: (id: string) => void
  /** Validates a code against subtotal — pure check, does not consume usage. */
  validateCoupon: (code: string, subtotal: number) => CouponValidation
  /** Records one usage after a successful order. */
  recordUsage: (code: string) => void
}

function seedCoupons(): Coupon[] {
  const now = Date.now()
  const day = 24 * 3600 * 1000
  return [
    {
      id: 'cpn-welcome10',
      code: 'WELCOME10',
      description: '10% off your first order',
      type: 'percent',
      value: 10,
      minOrderAmount: 0,
      maxDiscount: 500,
      startsAt: new Date(now - 30 * day).toISOString(),
      expiresAt: new Date(now + 300 * day).toISOString(),
      usageLimit: 1000,
      usedCount: 0,
      active: true,
    },
    {
      id: 'cpn-freeship',
      code: 'FREESHIP',
      description: 'Free standard delivery',
      type: 'fixed',
      value: 0,
      minOrderAmount: 0,
      startsAt: new Date(now - 30 * day).toISOString(),
      expiresAt: new Date(now + 300 * day).toISOString(),
      usageLimit: 500,
      usedCount: 0,
      active: true,
    },
  ]
}

export const useCouponStore = create<CouponState>()(
  persist(
    (set, get) => ({
      coupons: seedCoupons(),

      addCoupon: (c) => {
        const coupon: Coupon = {
          ...c,
          id: `cpn-${Date.now().toString(36)}`,
          usedCount: 0,
        }
        set((s) => ({ coupons: [coupon, ...s.coupons] }))
        return coupon
      },

      updateCoupon: (id, patch) =>
        set((s) => ({ coupons: s.coupons.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),

      deleteCoupon: (id) => {
        const c = get().coupons.find((x) => x.id === id)
        if (!c || c.usedCount > 0) return false
        set((s) => ({ coupons: s.coupons.filter((x) => x.id !== id) }))
        return true
      },

      toggleCoupon: (id) =>
        set((s) => ({
          coupons: s.coupons.map((c) => (c.id === id ? { ...c, active: !c.active } : c)),
        })),

      validateCoupon: (code, subtotal) => {
        const coupon = get().coupons.find((c) => c.code.toUpperCase() === code.trim().toUpperCase())
        const fail = (error: string): CouponValidation => ({ ok: false, error, discount: 0, freeShipping: false })
        if (!coupon) return fail('Invalid coupon code')
        if (!coupon.active) return fail('This coupon is no longer active')
        const now = Date.now()
        if (now < new Date(coupon.startsAt).getTime()) return fail('This coupon is not active yet')
        if (now > new Date(coupon.expiresAt).getTime()) return fail('This coupon has expired')
        if (coupon.usageLimit != null && coupon.usedCount >= coupon.usageLimit)
          return fail('Coupon usage limit reached')
        if (subtotal < coupon.minOrderAmount)
          return fail(`Minimum order ₹${coupon.minOrderAmount.toLocaleString('en-IN')} required`)

        const isFreeShip = coupon.type === 'fixed' && coupon.value === 0
        let discount: number
        if (coupon.type === 'percent') {
          discount = Math.round((subtotal * coupon.value) / 100)
          if (coupon.maxDiscount != null) discount = Math.min(discount, coupon.maxDiscount)
        } else {
          discount = Math.min(coupon.value, subtotal)
        }
        return { ok: true, discount: Math.min(discount, subtotal), freeShipping: isFreeShip }
      },

      recordUsage: (code) =>
        set((s) => ({
          coupons: s.coupons.map((c) =>
            c.code.toUpperCase() === code.trim().toUpperCase() ? { ...c, usedCount: c.usedCount + 1 } : c,
          ),
        })),
    }),
    {
      name: 'ecom.coupons',
      version: 1,
      partialize: (s) => ({ coupons: s.coupons }),
      // Drop expired seeds only if storage was empty — persisted coupons always win.
      merge: (persisted, current) => ({
        ...current,
        coupons: (persisted as CouponState | undefined)?.coupons ?? current.coupons,
      }),
    },
  ),
)
