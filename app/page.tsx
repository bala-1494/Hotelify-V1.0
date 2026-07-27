'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/AuthProvider'
import { landingPath } from '@/lib/permissions'

// Public marketing landing page — served at the site root
// (https://hotelify-v1-0.vercel.app). Logged-out visitors see the pitch and
// are sent to /login via the CTAs. Already-signed-in users are forwarded to
// their app landing so the post-login flow (/login -> / -> dashboard) still
// lands them inside the product rather than back on the marketing page.
const LOGIN_URL = 'https://hotelify-v1-0.vercel.app/login'

export default function MarketingPage() {
  const { user, role, hotelId, loading, membershipLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (loading || membershipLoading) return
    if (!user) return
    // Mirror the app router: owners who haven't created a hotel go to
    // onboarding; everyone else lands by role.
    router.replace(hotelId ? landingPath(role) : '/onboarding')
  }, [user, role, hotelId, loading, membershipLoading, router])

  return (
    <div className="min-h-screen bg-white text-gray-900">
      {/* ── Nav ─────────────────────────────────────────────── */}
      <header className="sticky top-0 z-30 border-b border-gray-100 bg-white/80 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary">
              <span className="text-lg font-bold text-white">H</span>
            </div>
            <span className="text-xl font-bold tracking-tight text-primary">hotelify</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#how" className="hidden text-sm font-medium text-gray-500 hover:text-gray-900 sm:block">
              How it works
            </a>
            <a href="#features" className="hidden text-sm font-medium text-gray-500 hover:text-gray-900 sm:block">
              Features
            </a>
            <a
              href={LOGIN_URL}
              className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-dark"
            >
              Log in
            </a>
          </div>
        </nav>
      </header>

      {/* ── Hero ────────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -top-32 right-0 h-96 w-96 rounded-full bg-primary-pale blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-6 pb-20 pt-20 text-center sm:pt-28">
          <span className="inline-flex items-center gap-2 rounded-full bg-primary-pale px-4 py-1.5 text-sm font-medium text-primary">
            <span className="h-2 w-2 rounded-full bg-primary" />
            AI-powered hotel management
          </span>
          <h1 className="mx-auto mt-8 max-w-4xl text-5xl font-bold leading-[1.1] tracking-tight sm:text-6xl">
            Get any hotel online in{' '}
            <span className="text-primary">minutes</span>, not months.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-gray-500">
            Import any property straight from Google Maps and Hotelify builds a complete marketing
            page — photos, reviews, rooms, and location. Then manage every booking from one simple
            dashboard.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a
              href={LOGIN_URL}
              className="w-full rounded-full bg-primary px-8 py-4 text-base font-semibold text-white shadow-lg shadow-primary/20 transition-colors hover:bg-primary-dark sm:w-auto"
            >
              Get started free
            </a>
            <a
              href="#how"
              className="w-full rounded-full border-2 border-gray-200 px-8 py-4 text-base font-semibold text-gray-700 transition-colors hover:border-gray-300 hover:bg-gray-50 sm:w-auto"
            >
              See how it works
            </a>
          </div>
          <p className="mt-5 text-sm text-gray-400">No setup fees · Live in under 5 minutes</p>
        </div>
      </section>

      {/* ── How it works ────────────────────────────────────── */}
      <section id="how" className="border-t border-gray-100 bg-gray-50/60 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-4xl font-bold tracking-tight">Three steps to live</h2>
            <p className="mt-4 text-lg text-gray-500">
              From a Google Maps link to a bookable page and a working front desk.
            </p>
          </div>
          <div className="mt-16 grid gap-8 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <div key={step.title} className="relative rounded-2xl border border-gray-100 bg-white p-8">
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-primary-pale text-lg font-bold text-primary">
                  {i + 1}
                </div>
                <h3 className="text-xl font-semibold">{step.title}</h3>
                <p className="mt-3 leading-relaxed text-gray-500">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ────────────────────────────────────────── */}
      <section id="features" className="py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-4xl font-bold tracking-tight">Everything your property needs</h2>
            <p className="mt-4 text-lg text-gray-500">
              A marketing site and an operations back office — in a single tool.
            </p>
          </div>
          <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="rounded-2xl border border-gray-100 bg-white p-7 transition-shadow hover:shadow-md"
              >
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-primary-pale text-primary">
                  {f.icon}
                </div>
                <h3 className="text-lg font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-500">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ───────────────────────────────────────── */}
      <section className="px-6 pb-24">
        <div className="mx-auto max-w-5xl overflow-hidden rounded-3xl bg-primary px-8 py-16 text-center">
          <h2 className="mx-auto max-w-2xl text-4xl font-bold leading-tight text-white">
            Bring your hotel online today
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-red-100">
            Import from Google Maps, publish your page, and start taking bookings — all before your
            next check-in.
          </p>
          <a
            href={LOGIN_URL}
            className="mt-8 inline-block rounded-full bg-white px-8 py-4 text-base font-semibold text-primary shadow-lg transition-transform hover:scale-[1.02]"
          >
            Get started free
          </a>
        </div>
      </section>

      {/* ── Footer ──────────────────────────────────────────── */}
      <footer className="border-t border-gray-100 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 sm:flex-row">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <span className="text-sm font-bold text-white">H</span>
            </div>
            <span className="font-bold tracking-tight text-primary">hotelify</span>
          </div>
          <p className="text-sm text-gray-400">© {new Date().getFullYear()} Hotelify. All rights reserved.</p>
          <a href={LOGIN_URL} className="text-sm font-medium text-gray-500 hover:text-gray-900">
            Log in
          </a>
        </div>
      </footer>
    </div>
  )
}

const STEPS = [
  {
    title: 'Import from Google Maps',
    body: 'Paste a Maps link or search for your property. Hotelify pulls in your photos, reviews, address, and map automatically.',
  },
  {
    title: 'Customize & publish',
    body: 'Pick a theme, arrange your best photos, tell your story, and set up room types. Preview it live and publish in one click.',
  },
  {
    title: 'Manage every booking',
    body: 'Take requests from your page, accept or reject them, add manual bookings, and keep your team and rooms in sync.',
  },
]

const FEATURES = [
  {
    title: 'Instant marketing page',
    body: 'A polished, mobile-ready site generated from your Google listing — no designer or developer required.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M3 9h18M8 4v5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: 'Real-time availability',
    body: 'Guests see live availability by date and room type. Confirmed bookings hold inventory automatically.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M3 10h18M8 3v4M16 3v4" strokeLinecap="round" />
        <path d="M9 15l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    title: 'Booking inbox',
    body: 'Every request in one place. Accept, reject with a reason, or add a manual booking — with capacity checked for you.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" stroke="currentColor" strokeWidth="2">
        <path d="M4 5h16v14H4z" />
        <path d="M4 9h5l2 3h2l2-3h5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    title: 'Team roles',
    body: 'Invite owners, managers, front desk, and housekeeping by email. Everyone sees exactly what their role needs.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" stroke="currentColor" strokeWidth="2">
        <circle cx="9" cy="8" r="3" />
        <path d="M3 20a6 6 0 0 1 12 0" strokeLinecap="round" />
        <path d="M16 6a3 3 0 0 1 0 6M18 20a6 6 0 0 0-3-5.2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: 'Room & housekeeping board',
    body: 'Track rooms from dirty to cleaning to ready, so the front desk always knows what can be sold.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" stroke="currentColor" strokeWidth="2">
        <path d="M3 21V7l9-4 9 4v14" strokeLinejoin="round" />
        <path d="M3 21h18M9 21v-5h6v5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    title: 'Your photos, your story',
    body: 'Reorder and hide photos, set a cover, upload your own, and write the story that makes guests book.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <circle cx="8.5" cy="10" r="1.5" />
        <path d="M21 16l-5-5-9 8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
]
