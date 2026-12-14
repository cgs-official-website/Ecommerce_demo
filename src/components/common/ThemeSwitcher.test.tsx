import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ThemeSwitcher } from '@/components/common/ThemeSwitcher'
import { useThemeStore } from '@/stores/theme-store'

describe('ThemeSwitcher', () => {
  it('renders three options with system selected by default', () => {
    render(<ThemeSwitcher />)
    expect(screen.getByRole('radio', { name: 'Light theme' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Dark theme' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'System theme' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
  })

  it('updates and persists the preference on click', () => {
    render(<ThemeSwitcher />)

    fireEvent.click(screen.getByRole('radio', { name: 'Dark theme' }))
    expect(useThemeStore.getState().preference).toBe('dark')
    expect(localStorage.getItem('ecom.theme')).toContain('dark')

    fireEvent.click(screen.getByRole('radio', { name: 'Light theme' }))
    expect(useThemeStore.getState().preference).toBe('light')
  })
})
