import { THEME_OPTIONS, type ThemePreference } from '@/config/theme'
import { useThemeStore } from '@/stores/theme-store'
import { cn } from '@/lib/utils'
import { AppIcon, type IconName } from './AppIcon'

const THEME_ICONS: Record<ThemePreference, IconName> = {
  light: 'sun',
  dark: 'moonHalfRight5',
  system: 'monitor',
}

/** Three-option theme switcher: Light / Dark / System. */
export function ThemeSwitcher({ className }: { className?: string }) {
  const preference = useThemeStore((s) => s.preference)
  const setPreference = useThemeStore((s) => s.setPreference)

  return (
    <div
      role="radiogroup"
      aria-label="Theme preference"
      className={cn(
        'inline-flex items-center rounded-lg border border-border bg-surface p-1',
        className,
      )}
    >
      {THEME_OPTIONS.map((option) => {
        const active = preference === option.value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={`${option.label} theme`}
            title={option.label}
            onClick={() => setPreference(option.value)}
            className={cn(
              'flex h-8 w-9 items-center justify-center rounded-md transition-colors duration-200 sm:h-9 sm:w-11',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              active
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-foreground-muted hover:bg-surface-sunken hover:text-foreground',
            )}
          >
            <AppIcon name={THEME_ICONS[option.value]} size="sm" />
          </button>
        )
      })}
    </div>
  )
}
