import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Lock, LogIn, User, UserPlus } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { extractApiError } from '../services/api'
import { BrandLogo, Button, Card, NotificationBanner, ThemeToggle } from '../components/ui'

export default function Login() {
  const { isAuthenticated, isAuthLoading, login, register, authNotice, clearAuthNotice } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = location.state?.from?.pathname || '/'

  const [mode, setMode] = useState(location.pathname === '/register' ? 'register' : 'login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (isAuthLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-app)] text-sm text-gray-600 dark:text-slate-400">
        Checking your session...
      </div>
    )
  }

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    clearAuthNotice()
    setSubmitting(true)
    try {
      if (mode === 'register') {
        await register(username.trim(), password)
      } else {
        await login(username.trim(), password)
      }
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(extractApiError(err, 'Unable to sign in right now. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-app)] text-[var(--text-primary)]">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 transition-colors hover:text-gray-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
        <ThemeToggle />
      </header>

      <div className="flex flex-1 items-center justify-center px-4 pb-16 pt-4">
        <Card padding="p-7 sm:p-8" className="w-full max-w-md shadow-lg">
          <div className="mb-6">
            <BrandLogo size="lg" />
            <h1 className="mt-5 text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
              {mode === 'register' ? 'Create your account' : 'Welcome back'}
            </h1>
            <p className="mt-1 text-sm text-gray-600 dark:text-slate-400">
              {mode === 'register'
                ? 'Start building your personalized career roadmap.'
                : 'Sign in to continue your career preparation.'}
            </p>
          </div>

          <div
            className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1 dark:bg-slate-800/80"
            role="tablist"
            aria-label="Account mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login')
                setError('')
              }}
              className={[
                'flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors',
                mode === 'login'
                  ? 'bg-white text-gray-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-gray-500 hover:text-gray-900 dark:text-slate-400 dark:hover:text-white',
              ].join(' ')}
            >
              <LogIn className="h-3.5 w-3.5" />
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => {
                setMode('register')
                setError('')
              }}
              className={[
                'flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors',
                mode === 'register'
                  ? 'bg-white text-gray-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-gray-500 hover:text-gray-900 dark:text-slate-400 dark:hover:text-white',
              ].join(' ')}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Create Account
            </button>
          </div>

          {(error || authNotice) && (
            <NotificationBanner tone="error" className="mb-4">
              {error || authNotice}
            </NotificationBanner>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="auth-username"
                className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-slate-300"
              >
                Username
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 dark:text-slate-500" />
                <input
                  id="auth-username"
                  type="text"
                  required
                  minLength={3}
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-gray-100 dark:placeholder:text-slate-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-slate-300"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 dark:text-slate-500" />
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
                  className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-gray-100 dark:placeholder:text-slate-500"
                />
              </div>
            </div>

            <Button type="submit" disabled={submitting} className="w-full py-2.5">
              {submitting
                ? mode === 'register'
                  ? 'Creating account...'
                  : 'Signing in...'
                : mode === 'register'
                  ? 'Create Account'
                  : 'Sign In'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  )
}
