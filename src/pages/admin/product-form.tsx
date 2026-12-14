import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { AppIcon } from '@/components/common/AppIcon'
import { Button } from '@/components/ui/button'
import { ProductImage } from '@/components/storefront/product-image'
import { discountPercent, type Product, type ProductBadge, type ProductSpec, type ProductVariant } from '@/types/product'
import { useCatalogStore } from '@/stores/catalog-store'
import { AdminPageHeader, AdminField } from '@/components/admin/ui'
import { cn, slugify } from '@/lib/utils'

const BADGES: ProductBadge[] = ['bestseller', 'new', 'deal', 'featured', 'trending']

interface SpecRow { label: string; value: string }
interface VariantRow { label: string; options: string }

interface FormState {
  name: string
  sku: string
  slug: string
  slugTouched: boolean
  category: string
  brand: string
  shortDescription: string
  description: string
  price: string
  mrp: string
  stock: string
  image: string
  badges: ProductBadge[]
  status: 'active' | 'archived'
  specs: SpecRow[]
  variants: VariantRow[]
}

function toForm(p?: Product): FormState {
  return {
    name: p?.name ?? '',
    sku: p?.sku ?? '',
    slug: p?.slug ?? '',
    slugTouched: !!p,
    category: p?.category ?? '',
    brand: p?.brand ?? '',
    shortDescription: p?.shortDescription ?? '',
    description: p?.description ?? '',
    price: p ? String(p.price) : '',
    mrp: p ? String(p.mrp) : '',
    stock: p ? String(p.stock) : '0',
    image: p?.image ?? '',
    badges: p?.badges ?? [],
    status: p?.status ?? 'active',
    specs: p?.specs?.length ? p.specs.map((s) => ({ label: s.label, value: s.value })) : [{ label: '', value: '' }],
    variants: p?.variants?.length
      ? p.variants.map((v) => ({ label: v.label, options: v.options.join(', ') }))
      : [],
  }
}

export function ProductFormPage() {
  const { id } = useParams()
  const isEdit = !!id
  const products = useCatalogStore((s) => s.products)
  const categories = useCatalogStore((s) => s.categories)
  const brands = useCatalogStore((s) => s.brands)
  const addProduct = useCatalogStore((s) => s.addProduct)
  const updateProduct = useCatalogStore((s) => s.updateProduct)
  const navigate = useNavigate()

  const existing = isEdit ? products.find((p) => p.id === id) : undefined
  const [form, setForm] = useState<FormState>(() => toForm(existing))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saved, setSaved] = useState(false)

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }))

  const price = Number(form.price)
  const mrp = Number(form.mrp)
  const discount = useMemo(
    () => (mrp > 0 && price > 0 ? discountPercent({ price, mrp }) : 0),
    [price, mrp],
  )

  const imageOptions = useMemo(() => {
    const imgs = new Set(products.map((p) => p.image))
    imgs.add('/images/fallback.svg')
    return [...imgs]
  }, [products])

  const validate = (): boolean => {
    const e: Record<string, string> = {}
    if (form.name.trim().length < 3) e.name = 'Product name is required (min 3 characters)'
    if (!form.category) e.category = 'Select a category'
    if (!form.brand.trim()) e.brand = 'Brand is required'
    if (!/^\d+(\.\d{1,2})?$/.test(form.price) || Number(form.price) < 0)
      e.price = 'Enter a valid selling price'
    if (!/^\d+(\.\d{1,2})?$/.test(form.mrp) || Number(form.mrp) < 0)
      e.mrp = 'Enter a valid MRP'
    else if (Number(form.mrp) > 0 && Number(form.price) > 0 && Number(form.mrp) < Number(form.price))
      e.mrp = 'MRP cannot be less than the selling price'
    if (!/^\d+$/.test(form.stock)) e.stock = 'Stock must be a whole number'
    else if (Number(form.stock) < 0) e.stock = 'Stock cannot be negative'
    if (form.sku.trim()) {
      const dup = products.find((p) => p.sku === form.sku.trim() && p.id !== id)
      if (dup) e.sku = `SKU already used by “${dup.name}”`
    }
    const slug = form.slugTouched ? form.slug : slugify(form.name)
    if (!slug) e.slug = 'Slug is required'
    else {
      const dup = products.find((p) => p.slug === slug && p.id !== id)
      if (dup) e.slug = `Slug already used by “${dup.name}”`
    }
    if (form.variants.some((v) => v.label.trim() && !v.options.trim()))
      e.variants = 'Every variant needs at least one option'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const save = () => {
    if (!validate()) {
      toast.error('Please fix the highlighted fields')
      return
    }
    const slug = form.slugTouched && form.slug.trim() ? slugify(form.slug) : slugify(form.name)
    const variants: ProductVariant[] = form.variants
      .filter((v) => v.label.trim())
      .map((v) => ({
        label: v.label.trim(),
        options: v.options.split(',').map((o) => o.trim()).filter(Boolean),
      }))
      .filter((v) => v.options.length > 0)
    const specs: ProductSpec[] = form.specs
      .filter((s) => s.label.trim() && s.value.trim())
      .map((s) => ({ label: s.label.trim(), value: s.value.trim() }))

    const payload = {
      name: form.name.trim(),
      sku: form.sku.trim() || undefined,
      slug,
      category: form.category,
      brand: form.brand.trim(),
      shortDescription: form.shortDescription.trim() || undefined,
      description: form.description.trim(),
      price: Number(form.price),
      mrp: Number(form.mrp),
      stock: Number(form.stock),
      image: form.image || '/images/fallback.svg',
      badges: form.badges,
      status: form.status,
      specs,
      variants: variants.length ? variants : undefined,
      tags: form.name.toLowerCase().split(/\s+/).filter((w) => w.length > 3).slice(0, 6),
    }

    if (isEdit && existing) {
      updateProduct(existing.id, payload)
      toast.success('Product updated')
      navigate('/admin/products')
    } else {
      const product: Product = {
        ...payload,
        id: `prod-${Date.now().toString(36)}`,
        rating: 0,
        reviewCount: 0,
        delivery: { pincodeServiceable: true, etaDays: [3, 6] as [number, number], freeDeliveryAbove: 499 },
        createdAt: new Date().toISOString().slice(0, 10),
      }
      addProduct(product)
      toast.success('Product created')
      navigate('/admin/products')
    }
    setSaved(true)
  }

  const activeCategories = categories.filter((c) => c.active)

  return (
    <div className="mx-auto max-w-4xl">
      <AdminPageHeader
        title={isEdit ? 'Edit product' : 'New product'}
        subtitle={isEdit ? existing?.name : 'Add a product to the shared catalogue'}
        actions={
          <Link to="/admin/products">
            <Button variant="secondary" size="sm"><AppIcon name="arrowLeft" size="sm" /> Back to products</Button>
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-6">
          {/* Basics */}
          <section className="rounded-xl border border-border bg-surface p-6 shadow-xs">
            <h2 className="font-extrabold">Basic information</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <AdminField label="Product name" error={errors.name} className="sm:col-span-2">
                <input className="field-input" value={form.name}
                  onChange={(e) => {
                    const name = e.target.value
                    setForm((f) => ({
                      ...f,
                      name,
                      slug: f.slugTouched ? f.slug : slugify(name),
                    }))
                  }}
                  placeholder="e.g. Aurora Pro Wireless Headphones" />
              </AdminField>
              <AdminField label="SKU" error={errors.sku} hint="Unique stock-keeping unit">
                <input className="field-input" value={form.sku}
                  onChange={(e) => set('sku', e.target.value.toUpperCase())}
                  placeholder="AUD-HP-001" />
              </AdminField>
              <AdminField label="Slug" error={errors.slug} hint="URL-friendly identifier">
                <input className="field-input" value={form.slug}
                  onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value, slugTouched: true }))}
                  placeholder="aurora-pro-headphones" />
              </AdminField>
              <AdminField label="Category" error={errors.category}>
                <select className="field-input" value={form.category}
                  onChange={(e) => set('category', e.target.value)}>
                  <option value="">Select category…</option>
                  {activeCategories.map((c) => (
                    <option key={c.slug} value={c.slug}>{c.name}</option>
                  ))}
                </select>
              </AdminField>
              <AdminField label="Brand" error={errors.brand}>
                <input className="field-input" value={form.brand}
                  onChange={(e) => set('brand', e.target.value)}
                  placeholder="e.g. SoundCore" list="brand-options" />
                <datalist id="brand-options">
                  {brands.filter((b) => b.active).map((b) => <option key={b.slug} value={b.name} />)}
                </datalist>
              </AdminField>
              <AdminField label="Short description" className="sm:col-span-2">
                <input className="field-input" value={form.shortDescription}
                  onChange={(e) => set('shortDescription', e.target.value)}
                  placeholder="One-line summary shown on cards" />
              </AdminField>
              <AdminField label="Detailed description" className="sm:col-span-2">
                <textarea className="field-input min-h-28 py-3" value={form.description}
                  onChange={(e) => set('description', e.target.value)}
                  placeholder="Full product description…" />
              </AdminField>
            </div>
          </section>

          {/* Pricing & stock */}
          <section className="rounded-xl border border-border bg-surface p-6 shadow-xs">
            <h2 className="font-extrabold">Pricing & inventory</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <AdminField label="Selling price (₹)" error={errors.price}>
                <input className="field-input tabular-nums" inputMode="decimal" value={form.price}
                  onChange={(e) => set('price', e.target.value)} placeholder="2499" />
              </AdminField>
              <AdminField label="MRP (₹)" error={errors.mrp}>
                <input className="field-input tabular-nums" inputMode="decimal" value={form.mrp}
                  onChange={(e) => set('mrp', e.target.value)} placeholder="3999" />
              </AdminField>
              <AdminField label="Stock quantity" error={errors.stock}>
                <input className="field-input tabular-nums" inputMode="numeric" value={form.stock}
                  onChange={(e) => set('stock', e.target.value)} placeholder="0" />
              </AdminField>
            </div>
            {discount > 0 && (
              <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-success-subtle px-3 py-1.5 text-sm font-bold text-success">
                <AppIcon name="badgeDecagramPercent" size="sm" /> {discount}% discount will be shown
              </p>
            )}
          </section>

          {/* Variants */}
          <section className="rounded-xl border border-border bg-surface p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold">Variants</h2>
              <Button variant="secondary" size="sm"
                onClick={() => set('variants', [...form.variants, { label: '', options: '' }])}>
                <AppIcon name="plus" size="sm" /> Add variant
              </Button>
            </div>
            {errors.variants && <p className="mt-2 text-xs font-semibold text-error">{errors.variants}</p>}
            {form.variants.length === 0 && (
              <p className="mt-3 text-sm text-foreground-muted">No variants — product has a single option.</p>
            )}
            <div className="mt-4 space-y-3">
              {form.variants.map((v, i) => (
                <div key={i} className="grid gap-2 sm:grid-cols-[160px_1fr_auto]">
                  <input className="field-input" placeholder="Label (e.g. Colour)" value={v.label}
                    onChange={(e) => set('variants', form.variants.map((x, j) => j === i ? { ...x, label: e.target.value } : x))} />
                  <input className="field-input" placeholder="Options, comma separated" value={v.options}
                    onChange={(e) => set('variants', form.variants.map((x, j) => j === i ? { ...x, options: e.target.value } : x))} />
                  <Button variant="ghost" size="sm" aria-label="Remove variant"
                    onClick={() => set('variants', form.variants.filter((_, j) => j !== i))}>
                    <AppIcon name="trash3" size="sm" />
                  </Button>
                </div>
              ))}
            </div>
          </section>

          {/* Specs */}
          <section className="rounded-xl border border-border bg-surface p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold">Specifications</h2>
              <Button variant="secondary" size="sm"
                onClick={() => set('specs', [...form.specs, { label: '', value: '' }])}>
                <AppIcon name="plus" size="sm" /> Add spec
              </Button>
            </div>
            <div className="mt-4 space-y-2">
              {form.specs.map((s, i) => (
                <div key={i} className="grid gap-2 sm:grid-cols-[200px_1fr_auto]">
                  <input className="field-input" placeholder="Label (e.g. Battery)" value={s.label}
                    onChange={(e) => set('specs', form.specs.map((x, j) => j === i ? { ...x, label: e.target.value } : x))} />
                  <input className="field-input" placeholder="Value" value={s.value}
                    onChange={(e) => set('specs', form.specs.map((x, j) => j === i ? { ...x, value: e.target.value } : x))} />
                  <Button variant="ghost" size="sm" aria-label="Remove spec"
                    onClick={() => set('specs', form.specs.filter((_, j) => j !== i))}>
                    <AppIcon name="trash3" size="sm" />
                  </Button>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <section className="rounded-xl border border-border bg-surface p-5 shadow-xs">
            <h2 className="font-extrabold">Product image</h2>
            <div className="mt-3 aspect-square overflow-hidden rounded-lg border border-border bg-surface-sunken">
              <ProductImage src={form.image || '/images/fallback.svg'} alt="Product preview" className="h-full w-full" />
            </div>
            <select className="field-input mt-3" value={form.image}
              onChange={(e) => set('image', e.target.value)} aria-label="Choose product image">
              {imageOptions.map((src) => (
                <option key={src} value={src}>{src.split('/').pop()}</option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-foreground-muted">Pick a bundled demo image or paste a path.</p>
          </section>

          <section className="rounded-xl border border-border bg-surface p-5 shadow-xs">
            <h2 className="font-extrabold">Badges</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {BADGES.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() =>
                    set('badges', form.badges.includes(b) ? form.badges.filter((x) => x !== b) : [...form.badges, b])
                  }
                  className={cn(
                    'rounded-full border px-3 py-1 text-xs font-bold capitalize transition-colors',
                    form.badges.includes(b)
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border text-foreground-secondary hover:border-foreground-muted',
                  )}
                  aria-pressed={form.badges.includes(b)}
                >
                  {b}
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-border bg-surface p-5 shadow-xs">
            <h2 className="font-extrabold">Status</h2>
            <div className="mt-3 space-y-2">
              {(['active', 'archived'] as const).map((s) => (
                <label key={s} className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border p-3 text-sm font-semibold has-checked:border-primary has-checked:bg-primary-subtle">
                  <input type="radio" name="status" checked={form.status === s} onChange={() => set('status', s)}
                    className="accent-[var(--primary)]" />
                  {s === 'active' ? 'Active — visible in store' : 'Archived — hidden from store'}
                </label>
              ))}
            </div>
          </section>

          <div className="flex gap-2">
            <Button className="flex-1" onClick={save} disabled={saved}>
              {isEdit ? 'Save changes' : 'Create product'}
            </Button>
            <Link to="/admin/products">
              <Button variant="secondary">Cancel</Button>
            </Link>
          </div>
          {saved && <p className="text-center text-xs text-foreground-muted">Saved — redirecting…</p>}
        </div>
      </div>
    </div>
  )
}
