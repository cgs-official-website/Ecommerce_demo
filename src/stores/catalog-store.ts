import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { PRODUCTS, CATEGORIES, BRANDS } from '@/mocks/products'
import type { Brand } from '@/types/admin'
import type { Category, Product } from '@/types/product'
import { slugify } from '@/lib/utils'


/**
 * Shared catalogue store — the single source of truth for products,
 * categories and brands for BOTH the storefront and the admin panel.
 * Seeded once from the mock dataset, then persisted (versioned).
 */

interface CatalogState {
  products: Product[]
  categories: Category[]
  brands: Brand[]

  addProduct: (p: Product) => void
  updateProduct: (id: string, patch: Partial<Product>) => void
  archiveProduct: (id: string) => void
  restoreProduct: (id: string) => void
  deleteProduct: (id: string) => void
  duplicateProduct: (id: string) => Product | undefined

  addCategory: (c: Omit<Category, 'order'>) => void
  updateCategory: (slug: string, patch: Partial<Category>) => void
  deleteCategory: (slug: string) => boolean
  reorderCategory: (slug: string, order: number) => void

  addBrand: (b: Omit<Brand, 'slug'> & { name: string }) => void
  updateBrand: (slug: string, patch: Partial<Brand>) => void
  deleteBrand: (slug: string) => boolean
}

function seedCategories(): Category[] {
  return CATEGORIES.map((c, i) => ({ ...c, order: i + 1, active: true }))
}

function seedBrands(): Brand[] {
  return BRANDS.map((name) => ({
    name,
    slug: slugify(name),
    featured: false,
    active: true,
  }))
}

export const useCatalogStore = create<CatalogState>()(
  persist(
    (set, get) => ({
      products: PRODUCTS,
      categories: seedCategories(),
      brands: seedBrands(),

      addProduct: (p) => set((s) => ({ products: [p, ...s.products] })),
      updateProduct: (id, patch) =>
        set((s) => ({
          products: s.products.map((p) => (p.id === id ? { ...p, ...patch } : p)),
        })),
      archiveProduct: (id) =>
        set((s) => ({
          products: s.products.map((p) => (p.id === id ? { ...p, status: 'archived' as const } : p)),
        })),
      restoreProduct: (id) =>
        set((s) => ({
          products: s.products.map((p) => (p.id === id ? { ...p, status: 'active' as const } : p)),
        })),
      deleteProduct: (id) =>
        set((s) => ({ products: s.products.filter((p) => p.id !== id) })),
      duplicateProduct: (id) => {
        const src = get().products.find((p) => p.id === id)
        if (!src) return undefined
        const copy: Product = {
          ...src,
          id: `${src.id}-copy-${Date.now().toString(36)}`,
          slug: `${src.slug}-copy`,
          sku: src.sku ? `${src.sku}-COPY` : undefined,
          name: `${src.name} (Copy)`,
          status: 'active',
          badges: src.badges?.filter((b) => b !== 'bestseller'),
          createdAt: new Date().toISOString().slice(0, 10),
        }
        set((s) => ({ products: [copy, ...s.products] }))
        return copy
      },

      addCategory: (c) =>
        set((s) => ({
          categories: [
            ...s.categories,
            { ...c, order: Math.max(0, ...s.categories.map((x) => x.order)) + 1 },
          ],
        })),
      updateCategory: (slug, patch) =>
        set((s) => ({
          categories: s.categories.map((c) => (c.slug === slug ? { ...c, ...patch } : c)),
        })),
      deleteCategory: (slug) => {
        if (get().products.some((p) => p.category === slug)) return false
        set((s) => ({ categories: s.categories.filter((c) => c.slug !== slug) }))
        return true
      },
      reorderCategory: (slug, order) =>
        set((s) => ({
          categories: s.categories.map((c) => (c.slug === slug ? { ...c, order } : c)),
        })),

      addBrand: (b) =>
        set((s) => ({
          brands: [
            ...s.brands,
            { ...b, slug: slugify(b.name), active: b.active ?? true, featured: b.featured ?? false },
          ],
        })),
      updateBrand: (slug, patch) =>
        set((s) => {
          const brand = s.brands.find((b) => b.slug === slug)
          const oldName = brand?.name
          const newName = patch.name?.trim()
          // Renaming a brand cascades to product.brand so storefront filtering
          // (slug-based) and admin product counts stay consistent.
          const renamed =
            oldName && newName && newName !== oldName
              ? s.products.map((p) => (p.brand === oldName ? { ...p, brand: newName } : p))
              : s.products
          return {
            brands: s.brands.map((b) => (b.slug === slug ? { ...b, ...patch } : b)),
            products: renamed,
          }
        }),
      deleteBrand: (slug) => {
        const name = get().brands.find((b) => b.slug === slug)?.name
        if (name && get().products.some((p) => p.brand === name)) return false
        set((s) => ({ brands: s.brands.filter((b) => b.slug !== slug) }))
        return true
      },
    }),
    {
      name: 'ecom.catalog',
      version: 2,
      partialize: (s) => ({ products: s.products, categories: s.categories, brands: s.brands }),
    },
  ),
)

/* ------------------------------------------------------------------ */
/* Selectors / derived helpers                                         */
/* ------------------------------------------------------------------ */

/** Storefront-visible products (excludes archived). */
export function visibleProducts(products: Product[]): Product[] {
  return products.filter((p) => (p.status ?? 'active') === 'active')
}

export function activeCategories(categories: Category[]): Category[] {
  return categories.filter((c) => c.active).sort((a, b) => a.order - b.order)
}

export function categoryName(categories: Category[], slug: string): string {
  return categories.find((c) => c.slug === slug)?.name ?? slug
}
