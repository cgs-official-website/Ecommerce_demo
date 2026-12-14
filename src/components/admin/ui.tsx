import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { AppIcon, type IconName } from '@/components/common/AppIcon'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

/* ---------------- Page header ---------------- */

export function AdminPageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string
  subtitle?: string
  actions?: ReactNode
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-foreground-secondary">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

/* ---------------- KPI card ---------------- */

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'primary',
}: {
  label: string
  value: ReactNode
  hint?: string
  icon: IconName
  tone?: 'primary' | 'success' | 'warning' | 'error' | 'info'
}) {
  const tones: Record<string, string> = {
    primary: 'bg-primary-subtle text-primary',
    success: 'bg-success-subtle text-success',
    warning: 'bg-warning-subtle text-warning',
    error: 'bg-error-subtle text-error',
    info: 'bg-info-subtle text-info',
  }
  return (
    <div className="rounded-xl border border-border bg-surface p-4 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wide text-foreground-muted">{label}</p>
        <span className={cn('flex h-9 w-9 items-center justify-center rounded-lg', tones[tone])}>
          <AppIcon name={icon} size="md" />
        </span>
      </div>
      <p className="mt-2 text-2xl font-extrabold tabular-nums">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-foreground-secondary">{hint}</p>}
    </div>
  )
}

/* ---------------- Empty state ---------------- */

export function AdminEmptyState({
  icon = 'emptyFile',
  title,
  text,
  action,
}: {
  icon?: IconName
  title: string
  text?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border-strong py-14 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-surface-sunken">
        <AppIcon name={icon} size="xl" className="text-foreground-muted" />
      </span>
      <div>
        <p className="font-extrabold">{title}</p>
        {text && <p className="mt-1 text-sm text-foreground-secondary">{text}</p>}
      </div>
      {action}
    </div>
  )
}

/* ---------------- Status badge ---------------- */

const STATUS_TONES: Record<string, 'success' | 'warning' | 'error' | 'info' | 'primary' | 'outline'> = {
  delivered: 'success',
  paid: 'success',
  resolved: 'success',
  approved: 'success',
  active: 'success',
  shipped: 'info',
  'out-for-delivery': 'info',
  'in-progress': 'info',
  confirmed: 'primary',
  packed: 'primary',
  pending: 'warning',
  'awaiting-customer': 'warning',
  open: 'warning',
  failed: 'error',
  cancelled: 'error',
  refunded: 'error',
  hidden: 'outline',
  archived: 'outline',
  closed: 'outline',
  low: 'outline',
  medium: 'info',
  high: 'warning',
  urgent: 'error',
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge variant={STATUS_TONES[status] ?? 'outline'} className="capitalize">
      {status.replace(/-/g, ' ')}
    </Badge>
  )
}

/* ---------------- Confirm dialog ---------------- */

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  destructive,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  destructive?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-(--z-modal) flex items-center justify-center bg-overlay p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm rounded-xl border border-border bg-surface p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-lg font-extrabold">{title}</h3>
        <p className="mt-2 text-sm text-foreground-secondary">{message}</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            size="sm"
            variant={destructive ? 'destructive' : 'primary'}
            onClick={() => {
              onConfirm()
              onCancel()
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}

/* ---------------- Table helpers ---------------- */

export function AdminTable({
  head,
  children,
  minWidth = 640,
}: {
  head: string[]
  children: ReactNode
  minWidth?: number
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-surface shadow-xs">
      <table className="w-full text-sm" style={{ minWidth }}>
        <thead>
          <tr className="border-b border-border bg-surface-sunken/60 text-left">
            {head.map((h) => (
              <th
                key={h}
                className="whitespace-nowrap px-4 py-3 text-xs font-extrabold uppercase tracking-wide text-foreground-muted"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">{children}</tbody>
      </table>
    </div>
  )
}

export function Td({ children, className }: { children: ReactNode; className?: string }) {
  return <td className={cn('px-4 py-3 align-middle', className)}>{children}</td>
}

/* ---------------- Form field ---------------- */

export function AdminField({
  label,
  error,
  hint,
  children,
  className,
}: {
  label: string
  error?: string
  hint?: string
  children: ReactNode
  className?: string
}) {
  return (
    <label className={cn('block', className)}>
      <span className="mb-1.5 block text-sm font-bold">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-foreground-muted">{hint}</span>}
      {error && <span className="mt-1 block text-xs font-semibold text-error">{error}</span>}
    </label>
  )
}
