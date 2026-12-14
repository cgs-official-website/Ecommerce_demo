import type { IconName } from '@/components/common/icon-registry'

/** Core catalogue types shared by mocks, services and UI features. */

/** Category slugs are strings — admin-created categories use generated slugs. */
export type CategorySlug = string

export type ProductBadge = 'bestseller' | 'new' | 'deal' | 'featured' | 'trending'

export interface Category {
  slug: CategorySlug
  name: string
  image: string
  tagline: string
  icon: IconName
  /** Display order in navigation (lower first). */
  order: number
  active: boolean
}

export interface ProductVariant {
  label: string
  options: string[]
}

export interface ProductSpec {
  label: string
  value: string
}

export interface Product {
  id: string
  slug: string
  /** Stock keeping unit — unique, admin-managed. */
  sku?: string
  name: string
  brand: string
  category: CategorySlug
  /** Admin lifecycle status — archived products stay for order history. */
  status?: 'active' | 'archived'
  /** Selling price in INR (rupees). */
  price: number
  /** MRP in INR — used for discount display. Must be > price when discounted. */
  mrp: number
  rating: number
  reviewCount: number
  image: string
  badges?: ProductBadge[]
  /** Mock stock — 0 means out of stock. */
  stock: number
  description: string
  shortDescription?: string
  variants?: ProductVariant[]
  specs: ProductSpec[]
  delivery: {
    pincodeServiceable: boolean
    etaDays: [number, number]
    freeDeliveryAbove?: number
  }
  tags: string[]
  isNew?: boolean
  createdAt: string
}

export function discountPercent(p: Pick<Product, 'price' | 'mrp'>): number {
  if (!p.mrp || p.mrp <= p.price) return 0
  return Math.round(((p.mrp - p.price) / p.mrp) * 100)
}
