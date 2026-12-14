import { useEffect } from 'react'
import { resolveTheme, type ResolvedTheme } from '@/config/theme'
import { subscribeSystemTheme } from '@/lib/system-theme'
import { useThemeStore } from '@/stores/theme-store'

/**
 * Applies the resolved theme to <html class="dark"> and keeps it in sync
 * with the stored preference and live system preference changes.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const preference = useThemeStore((s) => s.preference)

  useEffect(() => {
    const root = document.documentElement
    const apply = (resolved: ResolvedTheme) => {
      root.classList.toggle('dark', resolved === 'dark')
      root.style.colorScheme = resolved
    }

    apply(resolveTheme(preference))

    if (preference !== 'system') {
      return
    }

    return subscribeSystemTheme(() => apply(resolveTheme('system')))
  }, [preference])

  return <>{children}</>
}
