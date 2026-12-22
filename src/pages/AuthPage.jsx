import { useState } from 'react'
import { BookOpen, Loader2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import Button from '../components/ui/Button'

function AuthPage() {
  const { signIn, signUp } = useAuth()

  const [mode, setMode] = useState('signin') // 'signin' or 'signup'
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const isSignUp = mode === 'signup'

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setNotice('')

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.')
      return
    }

    setSubmitting(true)

    try {
      if (isSignUp) {
        const { data, error: signUpError } = await signUp({
          email: email.trim(),
          password,
          displayName,
        })

        if (signUpError) {
          setError(signUpError.message)
        } else if (!data.session) {
          setNotice(
            'Account created! Please check your email inbox to confirm your account, then sign in.'
          )
          setMode('signin')
          setPassword('')
        }
      } else {
        const { error: signInError } = await signIn({
          email: email.trim(),
          password,
        })

        if (signInError) {
          setError(signInError.message)
        }
      }
    } finally {
      setSubmitting(false)
    }
  }

  function switchMode(nextMode) {
    setMode(nextMode)
    setError('')
    setNotice('')
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 shadow-xs">
        {/* Brand Header */}
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <BookOpen className="h-5 w-5" />
          </div>
          <p className="font-jp text-xs font-medium tracking-wider text-accent">
            日本語ノート
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-ink">
            Nihongo Notebook
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {isSignUp
              ? 'Create your personal Japanese study account.'
              : 'Sign in to open your personal Japanese notebook.'}
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="mt-6 grid grid-cols-2 rounded-lg bg-paper p-1 border border-line">
          <button
            type="button"
            onClick={() => switchMode('signin')}
            className={`cursor-pointer rounded-md py-1.5 text-sm font-medium transition-colors ${
              !isSignUp
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => switchMode('signup')}
            className={`cursor-pointer rounded-md py-1.5 text-sm font-medium transition-colors ${
              isSignUp
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Error or Success Notice */}
        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}
        {notice && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-700">
            {notice}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {isSignUp && (
            <div>
              <label
                htmlFor="displayName"
                className="mb-1 block text-xs font-medium text-ink"
              >
                Display Name
              </label>
              <input
                id="displayName"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Aarav"
                className="w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-accent focus:bg-surface"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="email"
              className="mb-1 block text-xs font-medium text-ink"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-accent focus:bg-surface"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1 block text-xs font-medium text-ink"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-accent focus:bg-surface"
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            disabled={submitting}
            className="w-full"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isSignUp ? 'Create Account' : 'Sign In'}
          </Button>
        </form>
      </div>
    </div>
  )
}

export default AuthPage