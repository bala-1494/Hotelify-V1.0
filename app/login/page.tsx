'use client'

import { useEffect, useState, FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/AuthProvider'

export default function LoginPage() {
  const { user, signIn, loading } = useAuth()
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    // Let the root router decide onboarding vs dashboard based on membership.
    if (!loading && user) router.push('/')
  }, [user, loading, router])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    const err = signIn(email, password)
    if (err) {
      setError(err)
      setSubmitting(false)
      return
    }
    setError(null)
    router.push('/')
  }

  if (loading) return null

  return (
    <div className="min-h-screen bg-white flex">
      {/* Left — branding panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-primary flex-col justify-between p-14">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center">
            <span className="text-primary font-bold text-xl">H</span>
          </div>
          <span className="text-white font-bold text-2xl tracking-tight">hotelify</span>
        </div>

        <div>
          <h1 className="text-5xl font-bold text-white leading-tight mb-6">
            Manage your hotel<br />with intelligence.
          </h1>
          <p className="text-red-200 text-lg leading-relaxed">
            Import any hotel from Google Maps. Get photos, reviews, location, and a complete marketing page — in seconds.
          </p>
        </div>

        <p className="text-red-300 text-sm">© 2025 Hotelify. All rights reserved.</p>
      </div>

      {/* Right — login panel */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="flex items-center gap-3 mb-12 lg:hidden">
            <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center">
              <span className="text-white font-bold text-xl">H</span>
            </div>
            <span className="text-primary font-bold text-2xl tracking-tight">hotelify</span>
          </div>

          <h2 className="text-3xl font-bold text-gray-900 mb-2">Sign in to Hotelify</h2>
          <p className="text-gray-400 mb-10">
            New here? Sign in with any email to create your account and start onboarding.
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setError(null)
                }}
                placeholder="admin@hotelify.com"
                className="w-full border-2 border-gray-200 rounded-xl py-3.5 px-4 text-gray-900 placeholder:text-gray-300 focus:border-primary focus:outline-none transition-colors"
                required
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  setError(null)
                }}
                placeholder="••••••••"
                className="w-full border-2 border-gray-200 rounded-xl py-3.5 px-4 text-gray-900 placeholder:text-gray-300 focus:border-primary focus:outline-none transition-colors"
                required
              />
            </div>

            {error && (
              <p role="alert" className="text-sm text-primary font-medium">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-primary text-white font-semibold rounded-xl py-4 px-6 hover:bg-primary/90 transition-colors disabled:opacity-60"
            >
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <div className="mt-8 p-4 bg-gray-50 rounded-xl">
            <p className="text-xs text-gray-400 text-center">
              <span className="font-medium text-gray-600">Any email</span> works — use the default
              password <span className="font-mono text-gray-600">saldin@123</span> to sign in.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
