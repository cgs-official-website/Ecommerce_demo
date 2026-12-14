import { useEffect, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/stores/auth-store'
import type { AccountRole } from '@/types/admin'

/**
 * Client-side route guards — SIMULATION ONLY.
 * These improve UX; they are not a security boundary. Production authorization
 * must be enforced by the backend on every request.
 */

function useSession() {
  const session = useAuthStore((s) => s.session)
  const validateSession = useAuthStore((s) => s.validateSession)
  // Heal corrupted/disabled persisted sessions once per mount.
  useEffect(() => validateSession(), [validateSession])
  return session
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const session = useSession()
  const location = useLocation()
  if (!session) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }
  return <>{children}</>
}

export function RequireRole({
  role,
  children,
  fallback = '/',
}: {
  role: AccountRole
  children: ReactNode
  fallback?: string
}) {
  const session = useSession()
  const location = useLocation()
  if (!session) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }
  if (session.role !== role) {
    return <Navigate to={fallback} replace />
  }
  return <>{children}</>
}

export const AdminRoute = ({ children }: { children: ReactNode }) => (
  <RequireRole role="ADMIN" fallback="/account">{children}</RequireRole>
)

export const CustomerRoute = ({ children }: { children: ReactNode }) => (
  <RequireRole role="CUSTOMER" fallback="/">{children}</RequireRole>
)
