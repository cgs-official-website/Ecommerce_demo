import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { ProductFilters, SortKey } from '@/services/products'
import type { CategorySlug } from '@/types/product'

export interface ListingState extends ProductFilters {
  sort: SortKey
}

/** Syncs product-listing filters/sort with URL search params. */
export function useListingParams(): [ListingState, (patch: Partial<ListingState>) => void] {
  const [params, setParams] = useSearchParams()

  const state = useMemo<ListingState>(() => {
    const brands = params.get('brand')?.split(',').filter(Boolean) ?? []
    const badges = params.get('badge')?.split(',').filter(Boolean) ?? []
    const category = (params.get('category') as CategorySlug | null) ?? undefined
    return {
      query: params.get('q') ?? undefined,
      category,
      brands: brands.length ? brands : undefined,
      badges: badges.length ? (badges as ProductFilters['badges']) : undefined,
      minPrice: params.get('min') ? Number(params.get('min')) : undefined,
      maxPrice: params.get('max') ? Number(params.get('max')) : undefined,
      minRating: params.get('rating') ? Number(params.get('rating')) : undefined,
      inStockOnly: params.get('stock') === '1' ? true : undefined,
      sort: (params.get('sort') as SortKey) ?? 'featured',
    }
  }, [params])

  const update = (patch: Partial<ListingState>) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      const set = (key: string, value: string | null) => {
        if (value == null || value === '') next.delete(key)
        else next.set(key, value)
      }
      if ('query' in patch) set('q', patch.query ?? null)
      if ('category' in patch) set('category', patch.category ?? null)
      if ('brands' in patch) set('brand', patch.brands?.join(',') ?? null)
      if ('badges' in patch) set('badge', patch.badges?.join(',') ?? null)
      if ('minPrice' in patch) set('min', patch.minPrice != null ? String(patch.minPrice) : null)
      if ('maxPrice' in patch) set('max', patch.maxPrice != null ? String(patch.maxPrice) : null)
      if ('minRating' in patch) set('rating', patch.minRating != null ? String(patch.minRating) : null)
      if ('inStockOnly' in patch) set('stock', patch.inStockOnly ? '1' : null)
      if ('sort' in patch) set('sort', patch.sort && patch.sort !== 'featured' ? patch.sort : null)
      return next
    })
  }

  return [state, update]
}
