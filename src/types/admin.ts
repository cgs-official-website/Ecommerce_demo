import type { Order, OrderStatusEvent, PaymentStatus } from './cart'

/* ------------------------------------------------------------------ */
/* Accounts & roles                                                    */
/* ------------------------------------------------------------------ */

export type AccountRole = 'ADMIN' | 'CUSTOMER'

/** Non-sensitive account profile — passwords are never persisted. */
export interface Account {
  id: string
  name: string
  email: string
  role: AccountRole
  phone?: string
  /** ISO timestamp of registration/profile creation. */
  createdAt: string
  /** Disabled accounts cannot log in or act. */
  active: boolean
}

/** Persisted session slice — no credentials. */
export interface SessionUser {
  id: string
  name: string
  email: string
  role: AccountRole
}

/* ------------------------------------------------------------------ */
/* Brands                                                              */
/* ------------------------------------------------------------------ */

export interface Brand {
  name: string
  slug: string
  logo?: string
  featured: boolean
  active: boolean
}

/* ------------------------------------------------------------------ */
/* Coupons                                                             */
/* ------------------------------------------------------------------ */

export type CouponDiscountType = 'percent' | 'fixed'

export interface Coupon {
  id: string
  code: string
  description: string
  type: CouponDiscountType
  /** Percent (1-100) or flat INR amount. */
  value: number
  minOrderAmount: number
  /** Max discount cap for percent coupons (INR). */
  maxDiscount?: number
  startsAt: string
  expiresAt: string
  usageLimit?: number
  usedCount: number
  active: boolean
}

export interface CouponValidation {
  ok: boolean
  error?: string
  discount: number
  freeShipping: boolean
}

/* ------------------------------------------------------------------ */
/* Orders (extended)                                                   */
/* ------------------------------------------------------------------ */

export interface AdminOrder extends Order {
  paymentStatus: PaymentStatus
  statusHistory: OrderStatusEvent[]
  /** True for pre-seeded demonstration orders. */
  isSeed?: boolean
}

/* ------------------------------------------------------------------ */
/* Support tickets                                                     */
/* ------------------------------------------------------------------ */

export type TicketCategory =
  | 'order'
  | 'product'
  | 'payment'
  | 'delivery'
  | 'returns'
  | 'general'

export type TicketStatus = 'open' | 'in-progress' | 'awaiting-customer' | 'resolved' | 'closed'
export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent'

export interface TicketMessage {
  id: string
  author: 'customer' | 'support' | 'system'
  authorName: string
  text: string
  at: string
}

export interface SupportTicket {
  id: string
  customerId?: string
  customerName: string
  customerEmail: string
  subject: string
  category: TicketCategory
  priority: TicketPriority
  relatedOrderId?: string
  status: TicketStatus
  createdAt: string
  updatedAt: string
  messages: TicketMessage[]
}

/* ------------------------------------------------------------------ */
/* Reviews                                                             */
/* ------------------------------------------------------------------ */

export type ReviewStatus = 'pending' | 'approved' | 'hidden'

export interface ProductReview {
  id: string
  productId: string
  customerId?: string
  customerName: string
  rating: number
  title?: string
  text: string
  status: ReviewStatus
  createdAt: string
}

/* ------------------------------------------------------------------ */
/* Store settings                                                      */
/* ------------------------------------------------------------------ */

export type PaymentMethodId = 'upi' | 'card' | 'cod'

export interface StoreSettings {
  storeName: string
  supportEmail: string
  announcement: string
  announcementVisible: boolean
  standardDeliveryFee: number
  freeDeliveryAbove: number
  expressDeliveryFee: number
  enabledPayments: PaymentMethodId[]
  lowStockThreshold: number
}

/* ------------------------------------------------------------------ */
/* Misc                                                                */
/* ------------------------------------------------------------------ */

export type { Order }
