import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { applyFilters } from '@/services/products'
import { slugify } from '@/lib/utils'
import { FilterPanel, SortSelect } from '@/components/storefront/filter-panel'
import { useListingParams } from '@/hooks/use-listing-params'
import { useCatalog } from '@/hooks/use-catalog'
import { ProductCard } from '@/components/storefront/product-card'
import { QuickViewModal } from '@/components/storefront/quick-view'
import { AppIcon } from '@/components/common/AppIcon'
import { Button } from '@/components/ui/button'
import type { Product } from '@/types/product'
import { cn } from '@/lib/utils'

function ListingShell({
  title,
  subtitle,
  base,
  query,
}: {
  title: string
  subtitle?: string
  base?: Product[]
  query?: string
}) {
  const [state, update] = useListingParams()
  const [filterOpen, setFilterOpen] = useState(false)
  const [quickView, setQuickView] = useState<Product | null>(null)
  const { visible, activeCategories, brands: brandEntities } = useCatalog()

  const products = useMemo(() => {
    const filters = {
      ...state,
      query: query ?? state.query,
      category: base || query ? undefined : state.category,
    }
    return applyFilters(base ?? visible, filters)
  }, [state, base, query, visible])

  const activeFilterCount =
    (state.brands?.length ?? 0) +
    (state.minRating ? 1 : 0) +
    (state.inStockOnly ? 1 : 0) +
    (state.minPrice != null || state.maxPrice != null ? 1 : 0)

  // Resolve brand slugs to display names via the shared catalogue/brand data.
  const brandNames = useMemo(() => {
    if (!state.brands?.length) return [] as string[]
    return state.brands.map((slug) => {
      const entity = brandEntities.find((b) => b.slug === slug || slugify(b.name) === slug)
      if (entity) return entity.name
      const p = visible.find((x) => slugify(x.brand) === slug)
      return p?.brand ?? slug
    })
  }, [state.brands, brandEntities, visible])

  const removeBrand = (slug: string) => {
    const next = (state.brands ?? []).filter((b) => b !== slug)
    update({ brands: next.length ? next : undefined })
  }

  // On the unfiltered catalogue, a brand-only selection becomes the page title.
  const displayTitle =
    brandNames.length > 0 && !state.category && !base && !query
      ? brandNames.join(' & ')
      : title

  return (
    <div className="container-page py-8">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-foreground-muted">
        <ol className="flex items-center gap-1.5">
          <li>
            <Link to="/" className="hover:text-primary">Home</Link>
          </li>
          <li aria-hidden="true"><AppIcon name="chevronRight" size={12} /></li>
          <li className="font-semibold text-foreground">{displayTitle}</li>
        </ol>
      </nav>

      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{displayTitle}</h1>
          {subtitle && <p className="mt-1 text-sm text-foreground-secondary">{subtitle}</p>}
        </div>
        <p className="text-sm font-semibold text-foreground-secondary" aria-live="polite">
          {products.length.toLocaleString('en-IN')} {products.length === 1 ? 'product' : 'products'}
        </p>
      </div>

      {/* Active brand filters — individually removable */}
      {state.brands && state.brands.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2" aria-label="Active brand filters">
          {state.brands.map((slug, i) => (
            <button
              key={slug}
              type="button"
              onClick={() => removeBrand(slug)}
              className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-sm font-semibold text-primary transition-colors hover:bg-primary/20"
              aria-label={`Remove brand filter ${brandNames[i] ?? slug}`}
            >
              {brandNames[i] ?? slug}
              <AppIcon name="close" size={12} />
            </button>
          ))}
        </div>
      )}

      {/* Category chips on all-products */}
      {!base && !query && (
        <div className="mb-6 flex gap-2 overflow-x-auto pb-1 no-scrollbar" role="list">
          <Link
            to="/products"
            className={cn(
              'shrink-0 rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors',
              !state.category
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-surface text-foreground-secondary hover:border-foreground-muted',
            )}
          >
            All
          </Link>
          {activeCategories.map((c) => (
            <Link
              key={c.slug}
              to={`/category/${c.slug}`}
              className="shrink-0 rounded-full border border-border bg-surface px-4 py-1.5 text-sm font-semibold text-foreground-secondary transition-colors hover:border-foreground-muted"
            >
              {c.name}
            </Link>
          ))}
        </div>
      )}

      <div className="flex gap-8">
        {/* Desktop filters */}
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-36 rounded-xl border border-border bg-surface p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-extrabold">
                <AppIcon name="slidersHorizontalSquare2" size="md" />
                Filters
              </h2>
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-extrabold text-primary-foreground">
                  {activeFilterCount}
                </span>
              )}
            </div>
            <FilterPanel state={state} update={update} />
          </div>
        </aside>

        {/* Results */}
        <div className="min-w-0 flex-1">
          <div className="mb-4 flex items-center justify-between gap-3">
            <Button
              variant="secondary"
              size="sm"
              className="lg:hidden"
              onClick={() => setFilterOpen(true)}
            >
              <AppIcon name="slidersHorizontalSquare2" size="sm" />
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </Button>
            <SortSelect value={state.sort} onChange={(sort) => update({ sort })} />
          </div>

          {products.length === 0 ? (
            <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-border-strong py-20 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-surface-sunken">
                <AppIcon name="search" size="xl" className="text-foreground-muted" />
              </span>
              <div>
                <p className="text-lg font-extrabold">No products found</p>
                <p className="mt-1 text-sm text-foreground-secondary">
                  Try a different search term or clear your filters.
                </p>
              </div>
              <Button
                variant="secondary"
                onClick={() =>
                  update({
                    query: undefined,
                    brands: undefined,
                    minPrice: undefined,
                    maxPrice: undefined,
                    minRating: undefined,
                    inStockOnly: undefined,
                  })
                }
              >
                Clear filters
              </Button>
            </div>
          ) : (
            <motion.ul
              layout
              className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4"
            >
              {products.map((p) => (
                <motion.li
                  key={p.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  <ProductCard product={p} onQuickView={setQuickView} />
                </motion.li>
              ))}
            </motion.ul>
          )}
        </div>
      </div>

      {/* Mobile filter drawer */}
      <AnimatePresence>
        {filterOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-(--z-overlay) bg-overlay lg:hidden"
              onClick={() => setFilterOpen(false)}
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}
              className="fixed inset-y-0 left-0 z-(--z-modal) w-80 max-w-[85vw] overflow-y-auto border-r border-border bg-background p-5 lg:hidden"
              role="dialog"
              aria-modal="true"
              aria-label="Filters"
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-extrabold">Filters</h2>
                <button
                  type="button"
                  onClick={() => setFilterOpen(false)}
                  aria-label="Close filters"
                  className="flex h-10 w-10 items-center justify-center rounded-md hover:bg-surface-sunken"
                >
                  <AppIcon name="close" size="lg" />
                </button>
              </div>
              <FilterPanel state={state} update={update} />
              <Button className="mt-6 w-full" onClick={() => setFilterOpen(false)}>
                Show {products.length} results
              </Button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <QuickViewModal product={quickView} onClose={() => setQuickView(null)} />
    </div>
  )
}

/** Used by /products, /category/:slug and /search routes. */
export function ProductsPage() {
  const { slug } = useParams()
  const { visible, categories } = useCatalog()
  const category = slug ? categories.find((c) => c.slug === slug) : undefined

  if (slug && !category) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-2xl font-extrabold">Category not found</h1>
        <Link to="/products" className="mt-4 inline-block text-primary font-semibold hover:underline">
          Browse all products
        </Link>
      </div>
    )
  }

  if (category) {
    const base = visible.filter((p) => p.category === category.slug)
    return (
      <ListingShell
        title={category.name}
        subtitle={category.tagline}
        base={base}
      />
    )
  }

  return <ListingShell title="All Products" subtitle="Browse our complete catalogue" />
}

/** /search?q=... results page. */
export function SearchPage() {
  const [state] = useListingParams()
  const query = state.query ?? ''
  return (
    <ListingShell
      title={query ? `Results for “${query}”` : 'Search'}
      subtitle={query ? undefined : 'Type a query in the search bar above'}
      query={query}
    />
  )
}
