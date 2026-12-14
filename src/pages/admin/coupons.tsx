import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { AppIcon } from '@/components/common/AppIcon'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatINR } from '@/lib/currency'
import { useCouponStore } from '@/stores/coupon-store'
import type { Coupon, CouponDiscountType } from '@/types/admin'
import { AdminPageHeader, AdminTable, Td, AdminEmptyState, ConfirmDialog, AdminField, StatusBadge } from '@/components/admin/ui'
import { cn } from '@/lib/utils'

interface Draft {
  code: string
  description: string
  type: CouponDiscountType
  value: string
  minOrderAmount: string
  maxDiscount: string
  startsAt: string
  expiresAt: string
  usageLimit: string
  active: boolean
}

const blank = (): Draft => ({
  code: '', description: '', type: 'percent', value: '', minOrderAmount: '0',
  maxDiscount: '', startsAt: new Date().toISOString().slice(0, 10),
  expiresAt: new Date(Date.now() + 90 * 864e5).toISOString().slice(0, 10),
  usageLimit: '', active: true,
})

const toDraft = (c: Coupon): Draft => ({
  code: c.code, description: c.description, type: c.type, value: String(c.value),
  minOrderAmount: String(c.minOrderAmount), maxDiscount: c.maxDiscount != null ? String(c.maxDiscount) : '',
  startsAt: c.startsAt.slice(0, 10), expiresAt: c.expiresAt.slice(0, 10),
  usageLimit: c.usageLimit != null ? String(c.usageLimit) : '', active: c.active,
})

export function AdminCouponsPage() {
  const coupons = useCouponStore((s) => s.coupons)
  const addCoupon = useCouponStore((s) => s.addCoupon)
  const updateCoupon = useCouponStore((s) => s.updateCoupon)
  const deleteCoupon = useCouponStore((s) => s.deleteCoupon)
  const toggleCoupon = useCouponStore((s) => s.toggleCoupon)

  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<Coupon | 'new' | null>(null)
  const [draft, setDraft] = useState<Draft>(blank())
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [confirmDelete, setConfirmDelete] = useState<Coupon | null>(null)

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    return coupons.filter((c) => !query || c.code.toLowerCase().includes(query) || c.description.toLowerCase().includes(query))
  }, [coupons, q])

  const startEdit = (c: Coupon | 'new') => {
    setEditing(c)
    setDraft(c === 'new' ? blank() : toDraft(c))
    setErrors({})
  }

  const save = () => {
    const e: Record<string, string> = {}
    const code = draft.code.trim().toUpperCase()
    if (!/^[A-Z0-9_-]{3,20}$/.test(code)) e.code = '3–20 chars: letters, numbers, - or _'
    else if (coupons.some((c) => c.code.toUpperCase() === code && c.id !== (editing === 'new' ? '' : (editing as Coupon)?.id)))
      e.code = 'Code already exists'
    const value = Number(draft.value)
    if (!/^\d+(\.\d+)?$/.test(draft.value) || value <= 0) e.value = 'Enter a positive value'
    else if (draft.type === 'percent' && value > 100) e.value = 'Percent cannot exceed 100'
    if (draft.type === 'fixed' && value === 0) e.value = 'Use percent type or a positive amount for fixed discounts'
    const minOrder = Number(draft.minOrderAmount || 0)
    if (!/^\d+$/.test(draft.minOrderAmount || '0')) e.minOrderAmount = 'Whole rupees only'
    if (!draft.expiresAt || !draft.startsAt) e.expiresAt = 'Start and expiry dates required'
    else if (draft.expiresAt < draft.startsAt) e.expiresAt = 'Expiry must be after start date'
    const usage = draft.usageLimit.trim() ? Number(draft.usageLimit) : undefined
    if (draft.usageLimit.trim() && (!/^\d+$/.test(draft.usageLimit) || Number(draft.usageLimit) < 1))
      e.usageLimit = 'Positive whole number or blank'

    setErrors(e)
    if (Object.keys(e).length) return

    const payload = {
      code,
      description: draft.description.trim() || code,
      type: draft.type,
      value,
      minOrderAmount: minOrder,
      maxDiscount: draft.type === 'percent' && draft.maxDiscount.trim() ? Number(draft.maxDiscount) : undefined,
      startsAt: new Date(draft.startsAt).toISOString(),
      expiresAt: new Date(draft.expiresAt + 'T23:59:59').toISOString(),
      usageLimit: usage,
      active: draft.active,
    }

    if (editing === 'new') {
      addCoupon(payload)
      toast.success(`Coupon ${code} created`)
    } else if (editing) {
      updateCoupon((editing as Coupon).id, payload)
      toast.success('Coupon updated')
    }
    setEditing(null)
  }

  const describe = (c: Coupon) =>
    c.type === 'percent'
      ? `${c.value}% off${c.maxDiscount ? ` (max ${formatINR(c.maxDiscount)})` : ''}`
      : c.value === 0 ? 'Free delivery' : `${formatINR(c.value)} off`

  return (
    <div>
      <AdminPageHeader
        title="Coupons"
        subtitle="Discount codes applied at cart & checkout"
        actions={<Button size="sm" onClick={() => startEdit('new')}><AppIcon name="plus" size="sm" /> New coupon</Button>}
      />

      <div className="mb-4">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <AppIcon name="search" size="sm" className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search coupons…"
            className="field-input pl-9" aria-label="Search coupons" />
        </div>
      </div>

      {filtered.length === 0 ? (
        <AdminEmptyState icon="badgeDecagramPercent" title="No coupons" text="Create a coupon to offer discounts." />
      ) : (
        <AdminTable head={['Code', 'Discount', 'Min order', 'Validity', 'Usage', 'Status', 'Actions']} minWidth={780}>
          {filtered.map((c) => (
            <tr key={c.id} className={cn(!c.active && 'opacity-60')}>
              <Td>
                <p className="font-extrabold tracking-wide">{c.code}</p>
                <p className="max-w-44 truncate text-xs text-foreground-muted">{c.description}</p>
              </Td>
              <Td><Badge variant="discount">{describe(c)}</Badge></Td>
              <Td className="tabular-nums">{c.minOrderAmount > 0 ? formatINR(c.minOrderAmount) : '—'}</Td>
              <Td className="whitespace-nowrap text-xs text-foreground-secondary">
                {new Date(c.startsAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} →{' '}
                {new Date(c.expiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </Td>
              <Td className="tabular-nums">
                {c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ''}
              </Td>
              <Td><StatusBadge status={c.active ? 'active' : 'archived'} /></Td>
              <Td>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => startEdit(c)}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-foreground-secondary hover:bg-surface-sunken"
                    aria-label={`Edit ${c.code}`} title="Edit">
                    <AppIcon name="pencil" size="sm" />
                  </button>
                  <button type="button" onClick={() => { toggleCoupon(c.id); toast.info(c.active ? 'Coupon deactivated' : 'Coupon activated') }}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-foreground-secondary hover:bg-surface-sunken"
                    aria-label={c.active ? `Deactivate ${c.code}` : `Activate ${c.code}`}
                    title={c.active ? 'Deactivate' : 'Activate'}>
                    <AppIcon name={c.active ? 'lock' : 'checkmarkCircle'} size="sm" />
                  </button>
                  <button type="button" onClick={() => setConfirmDelete(c)}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-error hover:bg-error-subtle"
                    aria-label={`Delete ${c.code}`} title="Delete">
                    <AppIcon name="trash3" size="sm" />
                  </button>
                </div>
              </Td>
            </tr>
          ))}
        </AdminTable>
      )}

      {/* Editor modal */}
      {editing && (
        <div className="fixed inset-0 z-(--z-modal) flex items-center justify-center bg-overlay p-4" onClick={() => setEditing(null)}>
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-border bg-surface p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Coupon editor">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold">{editing === 'new' ? 'New coupon' : `Edit ${draft.code}`}</h2>
              <button type="button" onClick={() => setEditing(null)} aria-label="Close"
                className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-surface-sunken">
                <AppIcon name="close" size="lg" />
              </button>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <AdminField label="Code" error={errors.code} className="sm:col-span-2">
                <input className="field-input font-bold uppercase" value={draft.code}
                  onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })}
                  placeholder="DIWALI20" maxLength={20} />
              </AdminField>
              <AdminField label="Description" className="sm:col-span-2">
                <input className="field-input" value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  placeholder="Festive discount" />
              </AdminField>
              <AdminField label="Discount type">
                <select className="field-input" value={draft.type}
                  onChange={(e) => setDraft({ ...draft, type: e.target.value as CouponDiscountType })}>
                  <option value="percent">Percentage (%)</option>
                  <option value="fixed">Fixed amount (₹)</option>
                </select>
              </AdminField>
              <AdminField label={draft.type === 'percent' ? 'Percent off' : 'Amount off (₹)'} error={errors.value}>
                <input className="field-input tabular-nums" inputMode="decimal" value={draft.value}
                  onChange={(e) => setDraft({ ...draft, value: e.target.value })}
                  placeholder={draft.type === 'percent' ? '10' : '100'} />
              </AdminField>
              <AdminField label="Min order (₹)">
                <input className="field-input tabular-nums" inputMode="numeric" value={draft.minOrderAmount}
                  onChange={(e) => setDraft({ ...draft, minOrderAmount: e.target.value })} placeholder="0" />
              </AdminField>
              {draft.type === 'percent' && (
                <AdminField label="Max discount (₹, optional)">
                  <input className="field-input tabular-nums" inputMode="numeric" value={draft.maxDiscount}
                    onChange={(e) => setDraft({ ...draft, maxDiscount: e.target.value })} placeholder="No cap" />
                </AdminField>
              )}
              <AdminField label="Starts" error={errors.expiresAt}>
                <input type="date" className="field-input" value={draft.startsAt}
                  onChange={(e) => setDraft({ ...draft, startsAt: e.target.value })} />
              </AdminField>
              <AdminField label="Expires">
                <input type="date" className="field-input" value={draft.expiresAt}
                  onChange={(e) => setDraft({ ...draft, expiresAt: e.target.value })} />
              </AdminField>
              <AdminField label="Usage limit (optional)" error={errors.usageLimit}>
                <input className="field-input tabular-nums" inputMode="numeric" value={draft.usageLimit}
                  onChange={(e) => setDraft({ ...draft, usageLimit: e.target.value })} placeholder="Unlimited" />
              </AdminField>
              <label className="flex cursor-pointer items-center gap-2.5 self-end rounded-lg border border-border p-3 text-sm font-semibold">
                <input type="checkbox" checked={draft.active} className="h-4 w-4 accent-[var(--primary)]"
                  onChange={(e) => setDraft({ ...draft, active: e.target.checked })} />
                Active
              </label>
            </div>
            <div className="mt-5 flex gap-2">
              <Button className="flex-1" onClick={save}>{editing === 'new' ? 'Create coupon' : 'Save changes'}</Button>
              <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        title="Delete coupon?"
        message={
          confirmDelete && confirmDelete.usedCount > 0
            ? `“${confirmDelete.code}” has been used ${confirmDelete.usedCount} time(s) and cannot be deleted.`
            : `“${confirmDelete?.code}” will be permanently removed.`
        }
        confirmLabel="Delete coupon"
        destructive
        onConfirm={() => {
          if (confirmDelete && deleteCoupon(confirmDelete.id)) toast.success('Coupon deleted')
          else if (confirmDelete) toast.error('Coupon has usage history — deactivate it instead')
        }}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  )
}
