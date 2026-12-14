import { useSyncExternalStore } from 'react'
import { getSystemTheme, type ResolvedTheme } from '@/config/theme'
import { subscribeSystemTheme } from '@/lib/system-theme'
import { useThemeStore } from '@/stores/theme-store'

/** Returns the currently resolved theme ('light' | 'dark'). */
export function useResolvedTheme(): ResolvedTheme {
  const preference = useThemeStore((s) => s.preference)
  const system = useSyncExternalStore(
    subscribeSystemTheme,
    () => getSystemTheme(),
    () => 'light' as ResolvedTheme,
  )
  return preference === 'system' ? system : preference
}
