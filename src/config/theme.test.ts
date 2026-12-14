import { describe, expect, it } from 'vitest'
import { getSystemTheme, isThemePreference, resolveTheme } from '@/config/theme'

describe('theme config', () => {
  it('validates preferences', () => {
    expect(isThemePreference('light')).toBe(true)
    expect(isThemePreference('dark')).toBe(true)
    expect(isThemePreference('system')).toBe(true)
    expect(isThemePreference('auto')).toBe(false)
    expect(isThemePreference(null)).toBe(false)
  })

  it('resolves explicit preferences without touching matchMedia', () => {
    expect(resolveTheme('light')).toBe('light')
    expect(resolveTheme('dark')).toBe('dark')
  })

  it('resolves system preference via matchMedia', () => {
    // jsdom has no matchMedia → defaults to light
    expect(getSystemTheme()).toBe('light')
    expect(resolveTheme('system')).toBe('light')
  })
})
