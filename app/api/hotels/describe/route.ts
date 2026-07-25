import { NextResponse } from 'next/server'
import { generateDescription, type DescribeHotelInput } from '@/lib/ai/describe'

export const dynamic = 'force-dynamic'
// Allow up to ~30s for the model call (the platform default is often shorter).
export const maxDuration = 30

// POST /api/hotels/describe — Agent 1: generate marketing copy from imported
// Google Places data. Takes the hotel context (works during onboarding, before
// the hotel row exists) and returns { summary, tagline, highlights }. Every call
// is logged to agent_runs. This only produces DRAFT text an owner edits — it
// never writes to the DB itself (content-half write boundary).
export async function POST(req: Request) {
  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const name = typeof body?.name === 'string' ? body.name.trim() : ''
  if (!name) {
    return NextResponse.json({ error: 'A hotel name is required' }, { status: 400 })
  }

  // Whitelist + coerce the fields the agent uses — never trust the client shape.
  const hotel: DescribeHotelInput = {
    name,
    address: typeof body.address === 'string' ? body.address : undefined,
    rating: typeof body.rating === 'number' ? body.rating : undefined,
    totalRatings: typeof body.totalRatings === 'number' ? body.totalRatings : undefined,
    priceLevel: typeof body.priceLevel === 'number' ? body.priceLevel : undefined,
    types: Array.isArray(body.types) ? body.types.filter((t: unknown) => typeof t === 'string') : undefined,
    amenities: Array.isArray(body.amenities) ? body.amenities.filter((a: unknown) => typeof a === 'string') : undefined,
    editorialSummary: typeof body.editorialSummary === 'string' ? body.editorialSummary : undefined,
    reviews: Array.isArray(body.reviews)
      ? body.reviews
          .filter((r: any) => r && typeof r.text === 'string')
          .map((r: any) => ({ rating: Number(r.rating) || 0, text: String(r.text) }))
      : undefined,
  }

  const hotelId = typeof body.hotelId === 'string' ? body.hotelId : null

  try {
    const result = await generateDescription(hotel, hotelId)
    return NextResponse.json(result)
  } catch (e: any) {
    const message = e?.message ?? 'Failed to generate a description'
    // Missing key is a config problem, not a client error.
    const status = /not configured/i.test(message) ? 503 : 502
    return NextResponse.json({ error: message }, { status })
  }
}
