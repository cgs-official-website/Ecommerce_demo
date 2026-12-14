import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { AppIcon, type IconName } from '@/components/common/AppIcon'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { AppIcon as Icon } from '@/components/common/AppIcon'
import { useCatalogStore } from '@/stores/catalog-store'
import { ICON_NAMES } from '@/components/common/icon-names'
import { slugify } from '@/lib/utils'
import type { Category } from '@/types/product'
import type { Brand } from '@/types/admin'
import { AdminPageHeader, AdminTable, Td, AdminEmptyState, ConfirmDialog, AdminField, StatusBadge } from '@/components/admin/ui'
import { cn } from '@/lib/utils'

/* ============================== CATEGORIES ============================== */

function CategoriesPanel() {
  const categories = useCatalogStore((s) => s.categories)
  const products = useCatalogStore((s) => s.products)
  const addCategory = useCatalogStore((s) => s.addCategory)
  const updateCategory = useCatalogStore((s) => s.updateCategory)
  const deleteCategory = useCatalogStore((s) => s.deleteCategory)

  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<Category | 'new' | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<Category | null>(null)

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    return categories
      .filter((c) => !query || c.name.toLowerCase().includes(query) || c.slug.includes(query))
      .sort((a, b) => a.order - b.order)
  }, [categories, q])

  const countFor = (slug: string) => products.filter((p) => p.category === slug).length

  const blank: Omit<Category, 'order'> = {
    slug: '', name: '', image: '/images/fallback.svg', tagline: '', icon: 'grid', active: true,
  }
  const [draft, setDraft] = useState<Omit<Category, 'order'>>(blank)

  const startEdit = (c: Category | 'new') => {
    setEditing(c)
    setDraft(c === 'new' ? blank : { ...c })
  }

  const save = () => {
    const name = draft.name.trim()
    if (name.length < 2) { toast.error('Category name is required'); return }
    const slug = draft.slug.trim() || slugify(name)
    if (categories.some((c) => c.slug === slug && c.slug !== (editing === 'new' ? '' : (editing as Category)?.slug))) {
      toast.error('That slug is already in use'); return
    }
    if (editing === 'new') {
      addCategory({ ...draft, name, slug, tagline: draft.tagline.trim() || name })
      toast.success(`Category “${name}” created`)
    } else if (editing) {
      updateCategory((editing as Category).slug, { ...draft, name, slug, tagline: draft.tagline.trim() || name })
      toast.success('Category updated')
    }
    setEditing(null)
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <AppIcon name="search" size="sm" className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search categories…"
            className="field-input pl-9" aria-label="Search categories" />
        </div>
        <Button size="sm" className="ml-auto" onClick={() => startEdit('new')}>
          <AppIcon name="plus" size="sm" /> Add category
        </Button>
      </div>

      {filtered.length === 0 ? (
        <AdminEmptyState icon="grid" title="No categories" text="Create your first category." />
      ) : (
        <AdminTable head={['Category', 'Slug', 'Icon', 'Products', 'Order', 'Status', 'Actions']} minWidth={720}>
          {filtered.map((c) => (
            <tr key={c.slug} className={cn(!c.active && 'opacity-60')}>
              <Td>
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-subtle text-primary">
                    <Icon name={c.icon} size="md" />
                  </span>
                  <div>
                    <p className="font-bold">{c.name}</p>
                    <p className="max-w-48 truncate text-xs text-foreground-muted">{c.tagline}</p>
                  </div>
                </div>
              </Td>
              <Td className="text-xs text-foreground-secondary">{c.slug}</Td>
              <Td className="text-xs text-foreground-secondary">{c.icon}</Td>
              <Td><Badge variant="outline">{countFor(c.slug)}</Badge></Td>
              <Td className="tabular-nums">{c.order}</Td>
              <Td><StatusBadge status={c.active ? 'active' : 'archived'} /></Td>
              <Td>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => startEdit(c)}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-foreground-secondary hover:bg-surface-sunken"
                    aria-label={`Edit ${c.name}`} title="Edit">
                    <AppIcon name="pencil" size="sm" />
                  </button>
                  <button type="button"
                    onClick={() => { updateCategory(c.slug, { active: !c.active }); toast.info(c.active ? 'Category deactivated' : 'Category activated') }}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-foreground-secondary hover:bg-surface-sunken"
                    aria-label={c.active ? `Deactivate ${c.name}` : `Activate ${c.name}`}
                    title={c.active ? 'Deactivate' : 'Activate'}>
                    <AppIcon name={c.active ? 'lock' : 'checkmarkCircle'} size="sm" />
                  </button>
                  <button type="button" onClick={() => setConfirmDelete(c)}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-error hover:bg-error-subtle"
                    aria-label={`Delete ${c.name}`} title="Delete">
                    <AppIcon name="trash3" size="sm" />
                  </button>
                </div>
              </Td>
            </tr>
          ))}
        </AdminTable>
      )}

      {/* Editor drawer */}
      {editing && (
        <div className="fixed inset-0 z-(--z-modal) flex justify-end bg-overlay" onClick={() => setEditing(null)}>
          <div className="h-full w-full max-w-md overflow-y-auto border-l border-border bg-background p-6"
            onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Category editor">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold">{editing === 'new' ? 'New category' : 'Edit category'}</h2>
              <button type="button" onClick={() => setEditing(null)} aria-label="Close"
                className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-surface-sunken">
                <AppIcon name="close" size="lg" />
              </button>
            </div>
            <div className="mt-5 space-y-4">
              <AdminField label="Name">
                <input className="field-input" value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. Electronics" />
              </AdminField>
              <AdminField label="Slug" hint="Auto-generated from name if blank">
                <input className="field-input" value={draft.slug}
                  onChange={(e) => setDraft({ ...draft, slug: e.target.value })} placeholder="electronics" />
              </AdminField>
              <AdminField label="Tagline">
                <input className="field-input" value={draft.tagline}
                  onChange={(e) => setDraft({ ...draft, tagline: e.target.value })} placeholder="Short descriptor" />
              </AdminField>
              <AdminField label="Icon">
                <select className="field-input" value={draft.icon}
                  onChange={(e) => setDraft({ ...draft, icon: e.target.value as IconName })}>
                  {ICON_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </AdminField>
              <AdminField label="Image path">
                <input className="field-input" value={draft.image}
                  onChange={(e) => setDraft({ ...draft, image: e.target.value })} placeholder="/images/categories/…" />
              </AdminField>
              <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border p-3 text-sm font-semibold">
                <input type="checkbox" checked={draft.active} className="h-4 w-4 accent-[var(--primary)]"
                  onChange={(e) => setDraft({ ...draft, active: e.target.checked })} />
                Active — visible in store navigation
              </label>
              <div className="flex gap-2 pt-2">
                <Button className="flex-1" onClick={save}>{editing === 'new' ? 'Create' : 'Save changes'}</Button>
                <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        title="Delete category?"
        message={
          confirmDelete && countFor(confirmDelete.slug) > 0
            ? `“${confirmDelete.name}” still has ${countFor(confirmDelete.slug)} product(s). Reassign them first — categories with products cannot be deleted.`
            : `“${confirmDelete?.name}” will be removed. This cannot be undone.`
        }
        confirmLabel="Delete category"
        destructive
        onConfirm={() => {
          if (confirmDelete && deleteCategory(confirmDelete.slug)) toast.success('Category deleted')
          else if (confirmDelete) toast.error('Category has products — reassign them first')
        }}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  )
}

/* ============================== BRANDS ============================== */

function BrandsPanel() {
  const brands = useCatalogStore((s) => s.brands)
  const products = useCatalogStore((s) => s.products)
  const addBrand = useCatalogStore((s) => s.addBrand)
  const updateBrand = useCatalogStore((s) => s.updateBrand)
  const deleteBrand = useCatalogStore((s) => s.deleteBrand)

  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<Brand | 'new' | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<Brand | null>(null)
  const [draft, setDraft] = useState({ name: '', featured: false, active: true })

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    return brands.filter((b) => !query || b.name.toLowerCase().includes(query))
  }, [brands, q])

  const countFor = (name: string) => products.filter((p) => p.brand === name).length

  const startEdit = (b: Brand | 'new') => {
    setEditing(b)
    setDraft(b === 'new' ? { name: '', featured: false, active: true } : { name: b.name, featured: b.featured, active: b.active })
  }

  const save = () => {
    const name = draft.name.trim()
    if (name.length < 2) { toast.error('Brand name is required'); return }
    if (editing === 'new') {
      if (brands.some((b) => b.name.toLowerCase() === name.toLowerCase())) { toast.error('Brand already exists'); return }
      addBrand({ name, featured: draft.featured, active: draft.active })
      toast.success(`Brand “${name}” created`)
    } else if (editing) {
      updateBrand((editing as Brand).slug, { name, featured: draft.featured, active: draft.active })
      toast.success('Brand updated')
    }
    setEditing(null)
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <AppIcon name="search" size="sm" className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search brands…"
            className="field-input pl-9" aria-label="Search brands" />
        </div>
        <Button size="sm" className="ml-auto" onClick={() => startEdit('new')}>
          <AppIcon name="plus" size="sm" /> Add brand
        </Button>
      </div>

      {filtered.length === 0 ? (
        <AdminEmptyState icon="tag" title="No brands" text="Create your first brand." />
      ) : (
        <AdminTable head={['Brand', 'Slug', 'Products', 'Featured', 'Status', 'Actions']} minWidth={640}>
          {filtered.map((b) => (
            <tr key={b.slug} className={cn(!b.active && 'opacity-60')}>
              <Td>
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/15 font-extrabold text-accent-foreground">
                  {b.name.slice(0, 1)}
                </span>
                <span className="ml-3 font-bold">{b.name}</span>
              </Td>
              <Td className="text-xs text-foreground-secondary">{b.slug}</Td>
              <Td><Badge variant="outline">{countFor(b.name)}</Badge></Td>
              <Td>{b.featured ? <Badge variant="primary">Featured</Badge> : <span className="text-xs text-foreground-muted">—</span>}</Td>
              <Td><StatusBadge status={b.active ? 'active' : 'archived'} /></Td>
              <Td>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => startEdit(b)}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-foreground-secondary hover:bg-surface-sunken"
                    aria-label={`Edit ${b.name}`} title="Edit">
                    <AppIcon name="pencil" size="sm" />
                  </button>
                  <button type="button"
                    onClick={() => { updateBrand(b.slug, { active: !b.active }); toast.info(b.active ? 'Brand deactivated' : 'Brand activated') }}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-foreground-secondary hover:bg-surface-sunken"
                    aria-label={b.active ? `Deactivate ${b.name}` : `Activate ${b.name}`}
                    title={b.active ? 'Deactivate' : 'Activate'}>
                    <AppIcon name={b.active ? 'lock' : 'checkmarkCircle'} size="sm" />
                  </button>
                  <button type="button" onClick={() => setConfirmDelete(b)}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-error hover:bg-error-subtle"
                    aria-label={`Delete ${b.name}`} title="Delete">
                    <AppIcon name="trash3" size="sm" />
                  </button>
                </div>
              </Td>
            </tr>
          ))}
        </AdminTable>
      )}

      {editing && (
        <div className="fixed inset-0 z-(--z-modal) flex items-center justify-center bg-overlay p-4" onClick={() => setEditing(null)}>
          <div className="w-full max-w-sm rounded-xl border border-border bg-surface p-6 shadow-xl" onClick={(e) => e.stopPropagation()}
            role="dialog" aria-modal="true" aria-label="Brand editor">
            <h2 className="text-lg font-extrabold">{editing === 'new' ? 'New brand' : 'Edit brand'}</h2>
            <div className="mt-4 space-y-4">
              <AdminField label="Name">
                <input className="field-input" value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. SoundCore" />
              </AdminField>
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border p-3 text-sm font-semibold">
                Featured on homepage
                <input type="checkbox" checked={draft.featured} className="h-4 w-4 accent-[var(--primary)]"
                  onChange={(e) => setDraft({ ...draft, featured: e.target.checked })} />
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border p-3 text-sm font-semibold">
                Active
                <input type="checkbox" checked={draft.active} className="h-4 w-4 accent-[var(--primary)]"
                  onChange={(e) => setDraft({ ...draft, active: e.target.checked })} />
              </label>
              <div className="flex gap-2 pt-1">
                <Button className="flex-1" onClick={save}>{editing === 'new' ? 'Create' : 'Save'}</Button>
                <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        title="Delete brand?"
        message={
          confirmDelete && countFor(confirmDelete.name) > 0
            ? `“${confirmDelete.name}” has ${countFor(confirmDelete.name)} product(s). Reassign them first.`
            : `“${confirmDelete?.name}” will be removed.`
        }
        confirmLabel="Delete brand"
        destructive
        onConfirm={() => {
          if (confirmDelete && deleteBrand(confirmDelete.slug)) toast.success('Brand deleted')
          else if (confirmDelete) toast.error('Brand has products — reassign them first')
        }}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  )
}

/* ============================== PAGE ============================== */

export function AdminCatalogPage() {
  const [tab, setTab] = useState<'categories' | 'brands'>('categories')
  return (
    <div>
      <AdminPageHeader title="Catalogue structure" subtitle="Manage categories and brands shared with the storefront" />
      <div className="mb-5 flex gap-1 rounded-lg bg-surface-sunken p-1 w-fit">
        {(['categories', 'brands'] as const).map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)}
            className={cn(
              'rounded-md px-4 py-2 text-sm font-bold capitalize transition-colors',
              tab === t ? 'bg-surface text-foreground shadow-xs' : 'text-foreground-muted hover:text-foreground',
            )}>
            {t}
          </button>
        ))}
      </div>
      {tab === 'categories' ? <CategoriesPanel /> : <BrandsPanel />}
    </div>
  )
}
