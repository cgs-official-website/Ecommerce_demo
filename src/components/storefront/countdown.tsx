import { cn } from '@/lib/utils'
import { useCountdown } from '@/hooks/use-countdown'

/** End-of-day countdown for flash deals (demo). */
export function Countdown({ target, className }: { target: Date; className?: string }) {
  const { hours, minutes, seconds, ended } = useCountdown(target)
  const pad = (n: number) => String(n).padStart(2, '0')
  if (ended) return null
  const cells: Array<[string, number]> = [
    ['Hours', hours],
    ['Mins', minutes],
    ['Secs', seconds],
  ]
  return (
    <div className={cn('flex items-center gap-2', className)} aria-label="Deal ends in">
      {cells.map(([label, value], i) => (
        <div key={label} className="flex items-center gap-2">
          <div className="flex flex-col items-center">
            <span className="flex h-11 w-12 items-center justify-center rounded-lg bg-foreground text-background text-lg font-extrabold tabular-nums">
              {pad(value)}
            </span>
            <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-foreground-muted">
              {label}
            </span>
          </div>
          {i < cells.length - 1 && (
            <span className="pb-4 text-xl font-extrabold text-foreground-muted" aria-hidden="true">
              :
            </span>
          )}
        </div>
      ))}
    </div>
  )
}
