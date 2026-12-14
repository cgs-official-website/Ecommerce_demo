const listeners = new Set<() => void>()

/**
 * Subscribes to OS-level `prefers-color-scheme` changes.
 * Returns an unsubscribe function. Safe to call during SSR/tests.
 */
export function subscribeSystemTheme(listener: () => void) {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {}
  }
  const mql = window.matchMedia('(prefers-color-scheme: dark)')
  const onChange = () => {
    listeners.forEach((l) => l())
    listener()
  }
  mql.addEventListener('change', onChange)
  return () => mql.removeEventListener('change', onChange)
}
