import { useState } from 'react'
import { toast } from 'sonner'
import { AppIcon } from '@/components/common/AppIcon'
import { Button } from '@/components/ui/button'
import { useSettingsStore } from '@/stores/settings-store'
import type { StoreSettings, PaymentMethodId } from '@/types/admin'
import { AdminPageHeader, AdminField } from '@/components/admin/ui'

const PAYMENT_METHODS: { id: PaymentMethodId; label: string; icon: 'mobile' | 'creditCards' | 'wallet' }[] = [
  { id: 'upi', label: 'UPI', icon: 'mobile' },
  { id: 'card', label: 'Card', icon: 'creditCards' },
  { id: 'cod', label: 'Cash on delivery', icon: 'wallet' },
]

const money = (n: number) => String(n)

export function AdminSettingsPage() {
  const settings = useSettingsStore()
  const [draft, setDraft] = useState<StoreSettings>({
    storeName: settings.storeName,
    supportEmail: settings.supportEmail,
    announcement: settings.announcement,
    announcementVisible: settings.announcementVisible,
    standardDeliveryFee: settings.standardDeliveryFee,
    freeDeliveryAbove: settings.freeDeliveryAbove,
    expressDeliveryFee: settings.expressDeliveryFee,
    enabledPayments: [...settings.enabledPayments],
    lowStockThreshold: settings.lowStockThreshold,
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const set = <K extends keyof StoreSettings>(key: K, value: StoreSettings[K]) =>
    setDraft((d) => ({ ...d, [key]: value }))

  const save = () => {
    const e: Record<string, string> = {}
    if (!draft.storeName.trim()) e.storeName = 'Store name required'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.supportEmail.trim())) e.supportEmail = 'Valid email required'
    if (!/^\d+(\.\d{1,2})?$/.test(money(draft.standardDeliveryFee)) || draft.standardDeliveryFee < 0) e.standardDeliveryFee = 'Non-negative amount'
    if (draft.freeDeliveryAbove < 0) e.freeDeliveryAbove = 'Non-negative amount'
    if (draft.expressDeliveryFee < 0) e.expressDeliveryFee = 'Non-negative amount'
    if (!Number.isInteger(draft.lowStockThreshold) || draft.lowStockThreshold < 0) e.lowStockThreshold = 'Whole number'
    if (draft.enabledPayments.length === 0) e.enabledPayments = 'Enable at least one payment method'
    setErrors(e)
    if (Object.keys(e).length) return
    settings.update(draft)
    toast.success('Store settings saved')
  }

  return (
    <div className="max-w-3xl">
      <AdminPageHeader title="Store settings" subtitle="Changes apply to the customer storefront immediately" />

      <div className="space-y-6">
        <section className="rounded-xl border border-border bg-surface p-5 shadow-xs">
          <h2 className="font-extrabold">Store identity</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 [&>*]:min-w-0">
            <AdminField label="Store name" error={errors.storeName}>
              <input className="field-input" value={draft.storeName} onChange={(e) => set('storeName', e.target.value)} />
            </AdminField>
            <AdminField label="Support email" error={errors.supportEmail}>
              <input className="field-input" type="email" value={draft.supportEmail} onChange={(e) => set('supportEmail', e.target.value)} />
            </AdminField>
          </div>
        </section>

        <section className="rounded-xl border border-border bg-surface p-5 shadow-xs">
          <h2 className="font-extrabold">Announcement bar</h2>
          <div className="mt-4 space-y-4">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold">
              <input type="checkbox" className="h-4 w-4 accent-[var(--primary)]" checked={draft.announcementVisible}
                onChange={(e) => set('announcementVisible', e.target.checked)} />
              Show announcement bar
            </label>
            {draft.announcementVisible && (
              <AdminField label="Message" hint="140 characters max">
                <input className="field-input" value={draft.announcement} maxLength={140}
                  onChange={(e) => set('announcement', e.target.value)} />
              </AdminField>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-border bg-surface p-5 shadow-xs">
          <h2 className="font-extrabold">Delivery & inventory</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3 [&>*]:min-w-0">
            <AdminField label="Standard delivery fee (₹)" error={errors.standardDeliveryFee}>
              <input className="field-input tabular-nums" inputMode="decimal" value={draft.standardDeliveryFee}
                onChange={(e) => set('standardDeliveryFee', Number(e.target.value) || 0)} />
            </AdminField>
            <AdminField label="Express delivery fee (₹)" error={errors.expressDeliveryFee}>
              <input className="field-input tabular-nums" inputMode="decimal" value={draft.expressDeliveryFee}
                onChange={(e) => set('expressDeliveryFee', Number(e.target.value) || 0)} />
            </AdminField>
            <AdminField label="Free delivery above (₹)" error={errors.freeDeliveryAbove}>
              <input className="field-input tabular-nums" inputMode="numeric" value={draft.freeDeliveryAbove}
                onChange={(e) => set('freeDeliveryAbove', Number(e.target.value) || 0)} />
            </AdminField>
            <AdminField label="Low-stock threshold" error={errors.lowStockThreshold}>
              <input className="field-input tabular-nums" inputMode="numeric" value={draft.lowStockThreshold}
                onChange={(e) => set('lowStockThreshold', Number(e.target.value) || 0)} />
            </AdminField>
          </div>
        </section>

        <section className="rounded-xl border border-border bg-surface p-5 shadow-xs">
          <h2 className="font-extrabold">Payment methods</h2>
          <p className="mt-1 text-sm text-foreground-secondary">Simulated only — no real payments are processed.</p>
          {errors.enabledPayments && <p className="mt-2 text-xs font-bold text-error">{errors.enabledPayments}</p>}
          <div className="mt-4 grid gap-2 sm:grid-cols-3 [&>*]:min-w-0">
            {PAYMENT_METHODS.map((m) => {
              const on = draft.enabledPayments.includes(m.id)
              return (
                <button key={m.id} type="button" onClick={() =>
                  set('enabledPayments', on ? draft.enabledPayments.filter((x) => x !== m.id) : [...draft.enabledPayments, m.id])}
                  className={`flex items-center gap-3 rounded-lg border p-3 text-left transition-colors ${
                    on ? 'border-primary bg-primary-subtle' : 'border-border hover:border-foreground-muted'
                  }`}>
                  <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${on ? 'bg-primary text-primary-foreground' : 'bg-surface-sunken text-foreground-secondary'}`}>
                    <AppIcon name={m.icon} size="md" />
                  </span>
                  <span className="text-sm font-bold">{m.label}</span>
                </button>
              )
            })}
          </div>
        </section>

        <div className="flex flex-wrap gap-2">
          <Button onClick={save}><AppIcon name="save" size="sm" /> Save settings</Button>
          <Button variant="secondary" onClick={() => settings.reset()}>
            Reset to defaults
          </Button>
        </div>
      </div>
    </div>
  )
}
