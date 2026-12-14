import { useMemo } from 'react'
import { cn } from '@/lib/utils'
import { AppIcon } from '@/components/common/AppIcon'
import { getFilterOptions, type SortKey } from '@/services/products'
import { useCatalog } from '@/hooks/use-catalog'
import { slugify } from '@/lib/utils'
import type { ListingState } from '@/hooks/use-listing-params'

const SORT_OPTIONS: Array<{ value: SortKey; label: string }> = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top Rated' },
  { value: 'discount', label: 'Biggest Discount' },
  { value: 'newest', label: 'Newest First' },
]

export function SortSelect({ value, onChange }: { value: SortKey; onChange: (s: SortKey) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm font-semibold text-foreground-secondary">
      <span className="hidden sm:inline">Sort by</span>
      <span className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value as SortKey)}
          className="h-10 appearance-none rounded-md border border-border-strong bg-surface pl-3 pr-9 text-sm font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Sort products"
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <AppIcon
          name="chevronDown"
          size="sm"
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-foreground-muted"
        />
      </span>
    </label>
  )
}

interface FilterPanelProps {
  state: ListingState
  update: (patch: Partial<ListingState>) => void
  className?: string
}

export function FilterPanel({ state, update, className }: FilterPanelProps) {
  const { visible } = useCatalog()
  const options = useMemo(() => getFilterOptions(visible), [visible])

  // Brand filter values are stable slugs; display names come from the catalogue.
  const toggleBrand = (brand: string) => {
    const slug = slugify(brand)
    const cur = state.brands ?? []
    update({ brands: cur.includes(slug) ? cur.filter((b) => b !== slug) : [...cur, slug] })
  }

  const priceBounds = options.priceRange
  const min = state.minPrice ?? priceBounds.min
  const max = state.maxPrice ?? priceBounds.max

  return (
    <div className={cn('space-y-6', className)}>
      {/* Price */}
      <fieldset>
        <legend className="text-sm font-extrabold text-foreground">Price</legend>
        <div className="mt-3 space-y-3">
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={priceBounds.min}
              max={priceBounds.max}
              value={min}
              onChange={(e) => update({ minPrice: Number(e.target.value) || undefined })}
              aria-label="Minimum price"
              className="h-10 w-full rounded-md border border-border-strong bg-surface px-3 text-sm tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <span className="text-foreground-muted">–</span>
            <input
              type="number"
              min={priceBounds.min}
              max={priceBounds.max}
              value={max}
              onChange={(e) => update({ maxPrice: Number(e.target.value) || undefined })}
              aria-label="Maximum price"
              className="h-10 w-full rounded-md border border-border-strong bg-surface px-3 text-sm tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          <input
            type="range"
            min={priceBounds.min}
            max={priceBounds.max}
            value={max}
            onChange={(e) => update({ maxPrice: Number(e.target.value) })}
            aria-label="Maximum price slider"
            className="w-full accent-[var(--primary)]"
          />
          <p className="text-xs text-foreground-muted">
            Up to ₹{max.toLocaleString('en-IN')}
          </p>
        </div>
      </fieldset>

      {/* Rating */}
      <fieldset>
        <legend className="text-sm font-extrabold text-foreground">Rating</legend>
        <div className="mt-3 space-y-1">
          {[4, 3, 2, 1].map((r) => (
            <label
              key={r}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-surface-sunken"
            >
              <input
                type="radio"
                name="rating"
                checked={state.minRating === r}
                onChange={() => update({ minRating: state.minRating === r ? undefined : r })}
                className="accent-[var(--primary)]"
              />
              <span className="flex items-center gap-1 text-warning">
                {Array.from({ length: 5 }).map((_, i) => (
                  <AppIcon
                    key={i}
                    name={i < r ? 'starFill' : 'starEmpty'}
                    size={12}
                  />
                ))}
              </span>
              <span className="text-foreground-secondary">& above</span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* Availability */}
      <fieldset>
        <legend className="text-sm font-extrabold text-foreground">Availability</legend>
        <label className="mt-2 flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-surface-sunken">
          <input
            type="checkbox"
            checked={state.inStockOnly ?? false}
            onChange={(e) => update({ inStockOnly: e.target.checked || undefined })}
            className="accent-[var(--primary)]"
          />
          In stock only
        </label>
      </fieldset>

      {/* Brands */}
      <fieldset>
        <legend className="text-sm font-extrabold text-foreground">Brands</legend>
        <div className="mt-2 max-h-56 space-y-0.5 overflow-y-auto pr-1">
          {options.brands.map((b) => {
            const slug = slugify(b)
            return (
            <label
              key={b}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-surface-sunken"
            >
              <input
                type="checkbox"
                checked={state.brands?.includes(slug) ?? false}
                onChange={() => toggleBrand(b)}
                className="accent-[var(--primary)]"
              />
              <span className="truncate text-foreground-secondary">{b}</span>
            </label>
            )
          })}
        </div>
      </fieldset>

      {(state.brands?.length || state.minPrice != null || state.maxPrice != null || state.minRating || state.inStockOnly) && (
        <button
          type="button"
          onClick={() =>
            update({
              brands: undefined,
              minPrice: undefined,
              maxPrice: undefined,
              minRating: undefined,
              inStockOnly: undefined,
            })
          }
          className="flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
        >
          <AppIcon name="close" size="sm" />
          Clear all filters
        </button>
      )}
    </div>
  )
}
