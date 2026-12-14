export interface CartItemVariant {
  label: string
  value: string
}

export interface CartItem {
  productId: string
  slug: string
  name: string
  brand: string
  price: number
  compareAtPrice?: number
  image: string
  qty: number
  maxQty: number
  variant?: CartItemVariant
}

export type OrderItem = CartItem

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'packed'
  | 'shipped'
  | 'out-for-delivery'
  | 'delivered'
  | 'cancelled'

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded'

export interface OrderStatusEvent {
  status: OrderStatus
  at: string
  note?: string
}

export interface Order {
  id: string
  createdAt: string
  status: OrderStatus
  /** Stable account id — 'guest' for unauthenticated demo checkouts. */
  customerId?: string
  paymentStatus?: PaymentStatus
  statusHistory?: OrderStatusEvent[]
  items: OrderItem[]
  subtotal: number
  discount: number
  deliveryFee: number
  total: number
  couponCode?: string
  paymentMethod: 'upi' | 'card' | 'cod'
  address: ShippingAddress
  contact: { name: string; phone: string; email: string }
  /** True for pre-seeded demonstration orders. */
  isSeed?: boolean
}

export interface ShippingAddress {
  fullName: string
  phone: string
  line1: string
  line2?: string
  city: string
  state: string
  pincode: string
}
