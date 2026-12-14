import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { THEME_STORAGE_KEY, isThemePreference, type ThemePreference } from '@/config/theme'

interface ThemeState {
  /** User-selected preference: 'light' | 'dark' | 'system' */
  preference: ThemePreference
  setPreference: (preference: ThemePreference) => void
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      preference: 'system',
      setPreference: (preference) => set({ preference }),
    }),
    {
      name: THEME_STORAGE_KEY,
      partialize: (state) => ({ preference: state.preference }),
      merge: (persisted, current) => {
        const p = persisted as Partial<ThemeState> | undefined
        return {
          ...current,
          preference: isThemePreference(p?.preference) ? p.preference : current.preference,
        }
      },
    },
  ),
)
