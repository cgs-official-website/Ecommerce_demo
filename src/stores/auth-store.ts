import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Account, AccountRole, SessionUser } from '@/types/admin'

/**
 * SIMULATED AUTH — frontend demo only.
 *
 * Credential verification happens against an in-memory registry that is NEVER
 * persisted. Only non-sensitive profile/session data is stored in localStorage.
 * Registered accounts survive as profiles but their passwords are session-only,
 * so they must re-register after a full reload. This is NOT production auth —
 * a real backend must own credentials, sessions and authorization.
 */

interface Credential {
  password: string
  accountId: string
}

const credentials = new Map<string, Credential>()
const registry = new Map<string, Account>()

/** When true ("remember me" off), the session is written to sessionStorage. */
let ephemeralSession = false

/** Storage that honours the remember-me flag: sessionStorage when unchecked. */
const authStorage = {
  getItem: (name: string) => {
    try {
      return window.localStorage.getItem(name) ?? window.sessionStorage.getItem(name)
    } catch {
      return null
    }
  },
  setItem: (name: string, value: string) => {
    try {
      const store = ephemeralSession ? window.sessionStorage : window.localStorage
      store.setItem(name, value)
      if (ephemeralSession) window.localStorage.removeItem(name)
    } catch {
      /* storage unavailable */
    }
  },
  removeItem: (name: string) => {
    try {
      window.localStorage.removeItem(name)
      window.sessionStorage.removeItem(name)
    } catch {
      /* storage unavailable */
    }
  },
}

function seedAccount(account: Account, password: string) {
  registry.set(account.id, account)
  credentials.set(account.email.toLowerCase(), { password, accountId: account.id })
}

const now = new Date().toISOString()

seedAccount(
  {
    id: 'acc-admin',
    name: 'Store Administrator',
    email: 'admin@ecommerce.demo',
    role: 'ADMIN',
    createdAt: now,
    active: true,
  },
  'Admin123',
)
seedAccount(
  {
    id: 'acc-demo',
    name: 'Demo Customer',
    email: 'user@ecommerce.demo',
    role: 'CUSTOMER',
    phone: '98765 43210',
    createdAt: now,
    active: true,
  },
  'User123',
)
// A second seeded customer so admin customer views have data.
seedAccount(
  {
    id: 'acc-customer-2',
    name: 'Aarav Sharma',
    email: 'aarav@example.com',
    role: 'CUSTOMER',
    createdAt: now,
    active: true,
  },
  'User123',
)

export interface LoginResult {
  ok: boolean
  error?: string
  role?: AccountRole
}

interface AuthState {
  /** Non-sensitive account profiles (admin customer directory + session lookup). */
  accounts: Account[]
  session: SessionUser | null
  login: (email: string, password: string, rememberMe?: boolean) => LoginResult
  logout: () => void
  register: (input: { name: string; email: string; phone?: string; password: string }) => LoginResult
  updateProfile: (id: string, patch: Partial<Pick<Account, 'name' | 'email' | 'phone'>>) => void
  setAccountActive: (id: string, active: boolean) => void
  /** Re-validates the persisted session against current account state. */
  validateSession: () => void
}

function toSession(a: Account): SessionUser {
  return { id: a.id, name: a.name, email: a.email, role: a.role }
}

interface PersistedAuth {
  accounts: Account[]
  session: SessionUser | null
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accounts: [...registry.values()],
      session: null,

      login: (email, password, rememberMe = true) => {
        const cred = credentials.get(email.trim().toLowerCase())
        if (!cred || cred.password !== password) {
          return { ok: false, error: 'Invalid email or password.' }
        }
        const account = registry.get(cred.accountId)
        if (!account || !account.active) {
          return { ok: false, error: 'This account has been deactivated.' }
        }
        // Remember-me off → session lives in sessionStorage only.
        ephemeralSession = !rememberMe
        if (ephemeralSession) {
          try {
            window.localStorage.removeItem('ecom.auth')
          } catch {
            /* storage unavailable */
          }
        }
        set({ session: toSession(account) })
        return { ok: true, role: account.role }
      },

      logout: () => set({ session: null }),

      register: ({ name, email, phone, password }) => {
        const key = email.trim().toLowerCase()
        if (credentials.has(key) || get().accounts.some((a) => a.email.toLowerCase() === key)) {
          return { ok: false, error: 'An account with this email already exists.' }
        }
        const account: Account = {
          id: `acc-${Date.now().toString(36)}`,
          name: name.trim(),
          email: email.trim(),
          role: 'CUSTOMER', // registration can never create admins
          phone: phone || undefined,
          createdAt: new Date().toISOString(),
          active: true,
        }
        registry.set(account.id, account)
        credentials.set(key, { password, accountId: account.id })
        set((s) => ({ accounts: [...s.accounts, account], session: toSession(account) }))
        return { ok: true, role: 'CUSTOMER' }
      },

      updateProfile: (id, patch) =>
        set((s) => ({
          accounts: s.accounts.map((a) => (a.id === id ? { ...a, ...patch } : a)),
          session:
            s.session?.id === id
              ? { ...s.session, name: patch.name ?? s.session.name, email: patch.email ?? s.session.email }
              : s.session,
        })),

      setAccountActive: (id, active) => {
        const current = registry.get(id)
        if (current) registry.set(id, { ...current, active })
        set((s) => ({
          accounts: s.accounts.map((a) => (a.id === id ? { ...a, active } : a)),
          // Deactivating the current account ends its session.
          session: s.session?.id === id && !active ? null : s.session,
        }))
      },

      validateSession: () => {
        const { session } = get()
        if (!session) return
        const account = registry.get(session.id) ?? get().accounts.find((a) => a.id === session.id)
        if (!account || !account.active) set({ session: null })
      },
    }),
    {
      name: 'ecom.auth',
      version: 2,
      storage: createJSONStorage(() => authStorage),
      partialize: (s): PersistedAuth => ({ accounts: s.accounts, session: s.session }),
      // Merge persisted profiles into the runtime registry (passwords stay in-memory only).
      merge: (persisted, current) => {
        const p = persisted as Partial<AuthState> | undefined
        if (p?.accounts) {
          for (const a of p.accounts) {
            // Persisted profile wins over the seed (e.g. deactivated flag).
            registry.set(a.id, { ...registry.get(a.id), ...a })
          }
        }
        return { ...current, accounts: p?.accounts ?? current.accounts, session: p?.session ?? null }
      },
    },
  ),
)

export function getAccountById(id: string | undefined): Account | undefined {
  if (!id) return undefined
  return registry.get(id) ?? useAuthStore.getState().accounts.find((a) => a.id === id)
}

export function getAccountByEmail(email: string): Account | undefined {
  const key = email.trim().toLowerCase()
  return useAuthStore.getState().accounts.find((a) => a.email.toLowerCase() === key)
}
