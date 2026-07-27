'use client'

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react'
import type { Role } from '@/lib/permissions'

interface User {
  email: string
  name: string
}

// Shared default password every account signs in with. Any email works as long
// as it's paired with this password — a brand-new email has no membership yet,
// so the root router sends it to /onboarding to start a fresh account. Swap this
// for a real NextAuth session / credential provider (per-user passwords) later.
const DEFAULT_PASSWORD = 'saldin@123'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Friendly display name derived from the email local-part (e.g.
// "jane.doe@acme.com" -> "Jane Doe"), used until real profiles exist.
function nameFromEmail(email: string): string {
  const local = email.split('@')[0]
  const words = local
    .split(/[._\-+]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
  return words.join(' ') || local
}

interface AuthContextType {
  user: User | null
  // The hotel this user is a member of (owns/manages), if any, and their role
  // for it. Populated from the memberships table via /api/me. null until the
  // owner has completed onboarding (created their hotel).
  hotelId: string | null
  role: Role | null
  // Validate email/password against the demo credentials. Returns null on
  // success or an error message on failure.
  signIn: (email: string, password: string) => string | null
  signOut: () => void
  // Re-fetch membership after onboarding creates the hotel.
  refreshMembership: () => Promise<void>
  loading: boolean
  membershipLoading: boolean
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  hotelId: null,
  role: null,
  signIn: () => null,
  signOut: () => {},
  refreshMembership: async () => {},
  loading: true,
  membershipLoading: false,
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [hotelId, setHotelId] = useState<string | null>(null)
  const [role, setRole] = useState<Role | null>(null)
  const [loading, setLoading] = useState(true)
  const [membershipLoading, setMembershipLoading] = useState(false)

  const loadMembership = useCallback(async (email: string) => {
    setMembershipLoading(true)
    try {
      const res = await fetch(`/api/me?email=${encodeURIComponent(email)}`)
      if (res.ok) {
        const data = await res.json()
        setHotelId(data.hotelId ?? null)
        setRole(data.role ?? null)
      } else {
        setHotelId(null)
        setRole(null)
      }
    } catch {
      setHotelId(null)
      setRole(null)
    } finally {
      setMembershipLoading(false)
    }
  }, [])

  useEffect(() => {
    const stored = localStorage.getItem('hotelify_user')
    if (stored) {
      const u: User = JSON.parse(stored)
      setUser(u)
      loadMembership(u.email)
    }
    setLoading(false)
  }, [loadMembership])

  const signIn = (email: string, password: string): string | null => {
    const normalizedEmail = email.trim().toLowerCase()
    if (!EMAIL_RE.test(normalizedEmail)) {
      return 'Enter a valid email address'
    }
    // Any email is accepted — accounts are created on first sign-in — as long as
    // it uses the shared default password.
    if (password !== DEFAULT_PASSWORD) {
      return 'Incorrect password'
    }
    const authedUser: User = { email: normalizedEmail, name: nameFromEmail(normalizedEmail) }
    setUser(authedUser)
    localStorage.setItem('hotelify_user', JSON.stringify(authedUser))
    loadMembership(authedUser.email)
    return null
  }

  const signOut = () => {
    setUser(null)
    setHotelId(null)
    setRole(null)
    localStorage.removeItem('hotelify_user')
  }

  const refreshMembership = useCallback(async () => {
    if (user) await loadMembership(user.email)
  }, [user, loadMembership])

  return (
    <AuthContext.Provider
      value={{ user, hotelId, role, signIn, signOut, refreshMembership, loading, membershipLoading }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
