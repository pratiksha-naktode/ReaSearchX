import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  User,
} from 'lucide-react'
import ResearchOrb from './ResearchOrb'
import { loginUser, registerUser } from '../lib/api'

export default function AuthScreen({ onAuthenticated, initialMessage = '', theme, onToggleTheme, health }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(initialMessage)

  const isRegister = mode === 'register'

  const switchMode = (nextMode) => {
    setMode(nextMode)
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const cleanEmail = email.trim()
    if (isRegister && name.trim().length < 2) {
      setError('Please enter your name (at least 2 characters).')
      return
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    setLoading(true)
    try {
      const data = isRegister
        ? await registerUser({ name: name.trim(), email: cleanEmail, password })
        : await loginUser({ email: cleanEmail, password })
      onAuthenticated(data.token, data.user)
    } catch (err) {
      setError(err?.message || 'Authentication failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="min-h-screen w-screen flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-hidden bg-dot-grid"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      <div className="aurora-backdrop fixed inset-0 pointer-events-none" aria-hidden="true" />

      {/* Top right theme & backend status */}
      <div className="fixed top-4 right-4 z-20 flex items-center gap-2">
        <div
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-[11.5px] font-medium glass-panel"
          style={{
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          <span
            className="w-2 h-2 rounded-full"
            style={{
              background: health?.checking
                ? 'var(--accent-amber)'
                : health?.online
                  ? 'var(--accent-emerald)'
                  : 'var(--accent-rose)',
            }}
          />
          {health?.checking ? 'Checking API...' : health?.online ? 'API Online' : 'API Offline'}
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          className="p-2 rounded-full border glass-panel transition-colors hover:brightness-110 cursor-pointer"
          style={{
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      {/* Main auth card */}
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-[420px] rounded-3xl border p-6 sm:p-8"
        style={{
          background: 'var(--bg-composer)',
          borderColor: 'var(--border-strong)',
          boxShadow: 'var(--shadow-floating)',
          backdropFilter: 'blur(22px) saturate(150%)',
        }}
      >
        {/* Brand header */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="mb-3">
            <ResearchOrb size="md" active={health?.online} />
          </div>
          <h1 className="text-[22px] font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Research<span className="text-gradient-brand">X</span>
          </h1>
          <p className="text-[13px] mt-1" style={{ color: 'var(--text-secondary)' }}>
            {isRegister
              ? 'Create your workspace for autonomous web research'
              : 'Sign in to access your AI research studio'}
          </p>
        </div>

        {/* Mode toggle tabs */}
        <div
          className="grid grid-cols-2 p-1 rounded-2xl border mb-5"
          style={{
            background: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          {[
            { id: 'login', label: 'Sign In' },
            { id: 'register', label: 'Create Account' },
          ].map((tab) => {
            const active = mode === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchMode(tab.id)}
                className="relative py-2 rounded-xl text-[13px] font-semibold transition-colors cursor-pointer"
                style={{ color: active ? '#fff' : 'var(--text-muted)' }}
              >
                {active && (
                  <motion.span
                    layoutId="auth-mode-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl"
                    style={{ background: 'linear-gradient(135deg, #4f46e5, #0891b2)' }}
                  />
                )}
                <span className="relative">{tab.label}</span>
              </button>
            )
          })}
        </div>

        {/* Error banner */}
        <AnimatePresence initial={false}>
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0, marginBottom: 0 }}
              animate={{ opacity: 1, height: 'auto', marginBottom: 16 }}
              exit={{ opacity: 0, height: 0, marginBottom: 0 }}
              className="overflow-hidden"
            >
              <div
                className="flex items-start gap-2.5 p-3 rounded-xl border text-[12.5px]"
                style={{
                  background: 'rgba(244, 63, 94, 0.09)',
                  borderColor: 'rgba(244, 63, 94, 0.3)',
                  color: 'var(--text-primary)',
                }}
              >
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
          <AnimatePresence initial={false}>
            {isRegister && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <label className="block text-[12px] font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Full Name
                </label>
                <div
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border transition-colors focus-within:border-indigo-500/60"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <User className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ada Lovelace"
                    autoComplete="name"
                    className="w-full bg-transparent text-[13.5px] outline-none placeholder:opacity-50"
                    style={{ color: 'var(--text-primary)' }}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div>
            <label className="block text-[12px] font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Email Address
            </label>
            <div
              className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border transition-colors focus-within:border-indigo-500/60"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <Mail className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="w-full bg-transparent text-[13.5px] outline-none placeholder:opacity-50"
                style={{ color: 'var(--text-primary)' }}
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Password
            </label>
            <div
              className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border transition-colors focus-within:border-indigo-500/60"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <Lock className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isRegister ? 'At least 6 characters' : 'Enter your password'}
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                className="w-full bg-transparent text-[13.5px] outline-none placeholder:opacity-50"
                style={{ color: 'var(--text-primary)' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="p-0.5 hover:opacity-80 cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <motion.button
            whileTap={{ scale: 0.985 }}
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-2.5 px-4 rounded-xl text-[13.5px] font-semibold text-white flex items-center justify-center gap-2 cursor-pointer transition-all hover:brightness-110 disabled:opacity-60 disabled:cursor-not-allowed"
            style={{
              background: 'linear-gradient(135deg, #4f46e5 0%, #2563eb 55%, #0891b2 100%)',
              boxShadow: '0 10px 24px -8px rgba(79,70,229,0.75)',
            }}
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {isRegister ? 'Creating account...' : 'Signing in...'}
              </>
            ) : (
              <>
                {isRegister ? 'Create Account' : 'Sign In'}
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </motion.button>
        </form>

        {/* Security footer badge */}
        <div
          className="mt-5 pt-4 border-t flex items-center justify-center gap-1.5 text-[11px]"
          style={{
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-muted)',
          }}
        >
          <ShieldCheck className="w-3.5 h-3.5" style={{ color: 'var(--accent-emerald)' }} />
          <span>Protected with JWT Bearer Auth &amp; bcrypt password hashing</span>
        </div>
      </motion.div>
    </div>
  )
}
