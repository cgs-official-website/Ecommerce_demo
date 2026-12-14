import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { AppIcon } from '@/components/common/AppIcon'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/stores/auth-store'
import { cn } from '@/lib/utils'

/**
 * Unified sign-in for customers AND administrators.
 * The account role is detected automatically from the credential registry —
 * there are no role selectors, separate admin logins, or public admin signup.
 */
export function LoginPage() {
  const login = useAuthStore((s) => s.login)
  const register = useAuthStore((s) => s.register)
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from

  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)

  const redirectFor = (role: 'ADMIN' | 'CUSTOMER') =>
    role === 'ADMIN' ? '/admin/dashboard' : from && from.startsWith('/') ? from : '/'

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (mode === 'register' && name.trim().length < 2) errs.name = 'Enter your name'
    if (!/^\S+@\S+\.\S+$/.test(email)) errs.email = 'Enter a valid email address'
    if (mode !== 'forgot' && password.length < 6)
      errs.password = 'Password must be at least 6 characters'
    if (mode === 'register' && phone && !/^[6-9]\d{9}$/.test(phone))
      errs.phone = 'Enter a valid 10-digit mobile number'
    setErrors(errs)
    if (Object.keys(errs).length) return

    setSubmitting(true)
    // Simulated latency for realistic UX.
    setTimeout(() => {
      setSubmitting(false)
      if (mode === 'forgot') {
        toast.success('Password reset link sent (simulated) — check your inbox.')
        setMode('login')
        return
      }
      if (mode === 'register') {
        const res = register({ name, email, phone: phone || undefined, password })
        if (!res.ok) {
          setErrors({ email: res.error ?? 'Registration failed' })
          return
        }
        toast.success('Account created — welcome!')
        navigate('/', { replace: true })
        return
      }
      const res = login(email, password, remember)
      if (!res.ok) {
        setErrors({ form: res.error ?? 'Sign in failed' })
        return
      }
      toast.success(res.role === 'ADMIN' ? 'Welcome, administrator' : 'Welcome back!')
      navigate(redirectFor(res.role!), { replace: true })
    }, 350)
  }

  return (
    <div className="container-page flex max-w-md flex-col py-14">
      <div className="rounded-2xl border border-border bg-surface p-8 shadow-sm">
        <div className="mb-6 text-center">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <AppIcon name="user" size="xl" />
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight">
            {mode === 'login' ? 'Sign in' : mode === 'register' ? 'Create account' : 'Reset password'}
          </h1>
          <p className="mt-1 text-sm text-foreground-secondary">
            {mode === 'login'
              ? 'Access your orders, wishlist and account.'
              : mode === 'register'
                ? 'Join for faster checkout and order tracking.'
                : 'We\'ll email you a reset link (simulated).'}
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4" noValidate>
          {mode === 'register' && (
            <Field label="Full name" error={errors.name}>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="field-input"
                placeholder="Your name"
                autoComplete="name"
              />
            </Field>
          )}

          <Field label="Email address" error={errors.email}>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="field-input"
              placeholder="you@example.com"
              autoComplete="email"
            />
          </Field>

          {mode === 'forgot' ? null : (
            <Field label="Password" error={errors.password}>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="field-input pr-11"
                  placeholder="••••••••"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-foreground-muted hover:bg-surface-sunken hover:text-foreground"
                >
                  <span className="relative">
                    <AppIcon name="eye" size="md" className={showPassword ? '' : 'opacity-60'} />
                    {showPassword && (
                      <span className="absolute left-1/2 top-1/2 h-0.5 w-[18px] -translate-x-1/2 -translate-y-1/2 rotate-45 rounded bg-current" aria-hidden="true" />
                    )}
                  </span>
                </button>
              </div>
            </Field>
          )}

          {mode === 'register' && (
            <Field label="Mobile (optional)" error={errors.phone}>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                inputMode="numeric"
                className="field-input"
                placeholder="98765 43210"
                autoComplete="tel"
              />
            </Field>
          )}

          {mode === 'login' && (
            <div className="flex items-center justify-between">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-foreground-secondary">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 accent-[var(--primary)]"
                />
                Remember me
              </label>
              <button
                type="button"
                onClick={() => setMode('forgot')}
                className="text-sm font-semibold text-primary hover:underline"
              >
                Forgot password?
              </button>
            </div>
          )}

          {errors.form && (
            <p className="rounded-lg bg-error-subtle px-3 py-2 text-sm font-semibold text-error" role="alert">
              {errors.form}
            </p>
          )}

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? (
              <>
                <AppIcon name="spinnerArrow" size="sm" className="animate-spin" /> Please wait…
              </>
            ) : mode === 'login' ? (
              'Sign in'
            ) : mode === 'register' ? (
              'Create account'
            ) : (
              'Send reset link'
            )}
          </Button>

          <p className="rounded-lg bg-surface-sunken px-3 py-2 text-center text-xs text-foreground-muted">
            Simulated authentication — credentials are verified locally and never stored.
          </p>
        </form>

        <p className="mt-5 text-center text-sm text-foreground-secondary">
          {mode === 'login' ? (
            <>
              New here?{' '}
              <button
                type="button"
                onClick={() => setMode('register')}
                className="font-bold text-primary hover:underline"
              >
                Create an account
              </button>
            </>
          ) : mode === 'register' ? (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => setMode('login')}
                className="font-bold text-primary hover:underline"
              >
                Sign in
              </button>
            </>
          ) : (
            <>
              Remembered it?{' '}
              <button
                type="button"
                onClick={() => setMode('login')}
                className="font-bold text-primary hover:underline"
              >
                Back to sign in
              </button>
            </>
          )}
        </p>
      </div>

      <p className="mt-4 text-center text-sm text-foreground-secondary">
        Just browsing?{' '}
        <Link to="/products" className={cn('font-bold text-primary hover:underline')}>
          Continue shopping
        </Link>
      </p>
    </div>
  )
}

function Field({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-bold">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs font-semibold text-error">{error}</span>}
    </label>
  )
}
