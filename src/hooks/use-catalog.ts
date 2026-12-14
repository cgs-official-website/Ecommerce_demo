import { useMemo } from 'react'
import { useCatalogStore, visibleProducts, activeCategories } from '@/stores/catalog-store'
import type { Brand } from '@/types/admin'
import type { Category, Product } from '@/types/product'

/**
 * React hook over the shared catalogue store — the single source of truth
 * for products, categories and brands across storefront and admin.
 */
export function useCatalog() {
  const products = useCatalogStore((s) => s.products)
  const categories = useCatalogStore((s) => s.categories)
  const brands = useCatalogStore((s) => s.brands)

  return useMemo(() => {
    const visible = visibleProducts(products)
    const activeCats = activeCategories(categories)
    const activeBrands = brands
      .filter((b) => b.active)
      .sort((a, b) => Number(b.featured) - Number(a.featured) || a.name.localeCompare(b.name))
    return { products, visible, categories, activeCategories: activeCats, brands, activeBrands }
  }, [products, categories, brands])
}

/** Non-hook helpers for one-off lookups (tests, services). */
export function catalogProducts(): Product[] {
  return useCatalogStore.getState().products
}
export function catalogCategories(): Category[] {
  return useCatalogStore.getState().categories
}
export function catalogBrands(): Brand[] {
  return useCatalogStore.getState().brands
}
