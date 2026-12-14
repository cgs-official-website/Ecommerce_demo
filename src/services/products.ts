import type {
  CategorySlug,
  Product,
  ProductBadge,
} from '@/types/product'
import { PRODUCTS, CATEGORY_MAP } from '@/mocks/products'
import { slugify } from '@/lib/utils'

export type SortKey =
  | 'featured'
  | 'price-asc'
  | 'price-desc'
  | 'rating'
  | 'discount'
  | 'newest'

export interface ProductFilters {
  category?: CategorySlug
  query?: string
  brands?: string[]
  minPrice?: number
  maxPrice?: number
  minRating?: number
  inStockOnly?: boolean
  badges?: ProductBadge[]
  sort?: SortKey
}

export interface FilterOptions {
  brands: string[]
  priceRange: { min: number; max: number }
  categories: Array<{ slug: CategorySlug; name: string; count: number }>
}

export function getFilterOptions(base: Product[] = PRODUCTS): FilterOptions {
  const brands = [...new Set(base.map((p) => p.brand))].sort()
  const min = Math.min(...base.map((p) => p.price))
  const max = Math.max(...base.map((p) => p.price))
  const counts = new Map<CategorySlug, number>()
  for (const p of base) counts.set(p.category, (counts.get(p.category) ?? 0) + 1)
  const categories = [...counts.entries()]
    .map(([slug, count]) => ({ slug, name: CATEGORY_MAP.get(slug)?.name ?? slug, count }))
    .sort((a, b) => b.count - a.count)
  return { brands, priceRange: { min, max }, categories }
}

export function applyFilters(base: Product[] = PRODUCTS, filters: ProductFilters): Product[] {
  let out = base

  if (filters.category) out = out.filter((p) => p.category === filters.category)

  if (filters.query?.trim()) {
    const q = filters.query.trim().toLowerCase()
    out = out.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.replace('-', ' ').includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q)),
    )
  }

  // Brands are matched by stable slug so URL params, admin slugs and display
  // names all resolve to the same products — never fall back to category data.
  if (filters.brands?.length) {
    const wanted = new Set(filters.brands.map((b) => slugify(b)))
    out = out.filter((p) => wanted.has(slugify(p.brand)))
  }
  if (filters.minPrice != null) out = out.filter((p) => p.price >= filters.minPrice!)
  if (filters.maxPrice != null) out = out.filter((p) => p.price <= filters.maxPrice!)
  if (filters.minRating) out = out.filter((p) => p.rating >= filters.minRating!)
  if (filters.inStockOnly) out = out.filter((p) => p.stock > 0)
  if (filters.badges?.length)
    out = out.filter((p) => filters.badges!.some((b) => p.badges?.includes(b)))

  return sortProducts(out, filters.sort ?? 'featured')
}

export function sortProducts(products: Product[], sort: SortKey): Product[] {
  const arr = [...products]
  switch (sort) {
    case 'price-asc':
      return arr.sort((a, b) => a.price - b.price)
    case 'price-desc':
      return arr.sort((a, b) => b.price - a.price)
    case 'rating':
      return arr.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount)
    case 'discount':
      return arr.sort(
        (a, b) => b.mrp / b.price - a.mrp / a.price || b.reviewCount - a.reviewCount,
      )
    case 'newest':
      return arr.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    default:
      return arr.sort((a, b) => b.reviewCount - a.reviewCount)
  }
}

export { PRODUCTS }
export type { Product }
