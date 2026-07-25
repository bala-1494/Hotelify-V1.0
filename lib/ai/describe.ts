import 'server-only'
import { generateJson } from './claude'

// ---------------------------------------------------------------------------
// Agent 1 — Property description generator.
//
// Turns the structured data we already imported from Google Places (name,
// rating, reviews, price level, type, amenities) into warm, factual marketing
// copy for the public page. Single-shot, no tools. The output flows into the
// onboarding "Your story" step as an editable draft, so an owner always reviews
// it before it's published (respecting the content-half write boundary — this
// only ever produces text destined for hotels.description).
// ---------------------------------------------------------------------------

// Lower model by request: fast + cheap, ample for grounded copywriting.
// Override with AI_DESCRIBE_MODEL if you want a different tier.
export const DESCRIBE_MODEL = process.env.AI_DESCRIBE_MODEL || 'claude-haiku-4-5'

export const DESCRIBE_AGENT = 'property_description'

// Fields the agent needs. A loose subset of Hotel so the client can send just
// what's relevant (all optional except name).
export interface DescribeHotelInput {
  name: string
  address?: string
  rating?: number
  totalRatings?: number
  priceLevel?: number
  types?: string[]
  editorialSummary?: string
  reviews?: { rating: number; text: string }[]
  amenities?: string[]
}

export interface DescribeOutput {
  summary: string       // 2–3 sentence property summary → hotels.description
  tagline: string       // one short line
  highlights: string[]  // 3–5 short bullets, each grounded in the input
}

export const DESCRIBE_SYSTEM = [
  'You are a hospitality copywriter for Hotelify, writing the public marketing',
  'page for a hotel. Write warm, inviting, but factual copy.',
  '',
  'Hard rules:',
  '- Use ONLY facts present in the provided data. Never invent amenities, room',
  '  counts, awards, prices, or locations that are not given.',
  '- If reviews are provided, let them inform tone and what guests value, but do',
  '  not quote them verbatim or attribute claims to specific reviewers.',
  '- Avoid clichés ("nestled", "oasis", "hidden gem", "home away from home").',
  '- The summary must be 2–3 sentences. The tagline must be one short line.',
  '- Provide 3–5 highlights, each a short phrase grounded in the data.',
  '',
  'Respond with ONLY a JSON object of exactly this shape, and nothing else:',
  '{"summary": string, "tagline": string, "highlights": string[]}',
].join('\n')

// Map a Google price_level (0–4) to a human phrase the model can use factually.
function priceLevelPhrase(level?: number): string | undefined {
  switch (level) {
    case 0: return 'free / no typical charge'
    case 1: return 'budget-friendly'
    case 2: return 'moderately priced'
    case 3: return 'upscale'
    case 4: return 'luxury / high-end'
    default: return undefined
  }
}

// Build the user-turn text from the structured input. Pure + exported so it can
// be unit-tested without hitting the API.
export function buildDescribeUserText(hotel: DescribeHotelInput): string {
  const lines: string[] = []
  lines.push(`Name: ${hotel.name}`)
  if (hotel.address) lines.push(`Address: ${hotel.address}`)
  if (typeof hotel.rating === 'number' && hotel.rating > 0) {
    const count = hotel.totalRatings ? ` from ${hotel.totalRatings} reviews` : ''
    lines.push(`Google rating: ${hotel.rating}${count}`)
  }
  const price = priceLevelPhrase(hotel.priceLevel)
  if (price) lines.push(`Price level: ${price}`)
  if (hotel.types?.length) lines.push(`Category: ${hotel.types.join(', ')}`)
  if (hotel.amenities?.length) lines.push(`Amenities: ${hotel.amenities.join(', ')}`)
  if (hotel.editorialSummary) lines.push(`Existing summary: ${hotel.editorialSummary}`)

  const reviews = (hotel.reviews ?? [])
    .filter(r => r.text && r.text.trim())
    .slice(0, 5)
  if (reviews.length) {
    lines.push('')
    lines.push('Recent guest reviews (for tone and themes only — do not quote):')
    for (const r of reviews) {
      const text = r.text.trim().replace(/\s+/g, ' ').slice(0, 300)
      lines.push(`- (${r.rating}★) ${text}`)
    }
  }

  lines.push('')
  lines.push('Write the marketing copy as JSON matching the schema.')
  return lines.join('\n')
}

// Normalize/clamp the raw model output into safe, bounded values. Pure +
// exported for testing. Defensive against a model that ignores length guidance.
export function normalizeDescribeOutput(raw: DescribeOutput): DescribeOutput {
  const summary = (raw.summary ?? '').trim().slice(0, 400)
  const tagline = (raw.tagline ?? '').trim().slice(0, 120)
  const highlights = (Array.isArray(raw.highlights) ? raw.highlights : [])
    .map(h => (h ?? '').trim())
    .filter(Boolean)
    .slice(0, 5)
    .map(h => h.slice(0, 80))
  return { summary, tagline, highlights }
}

// Generate a property description. Logs one row to agent_runs (via generateJson).
export async function generateDescription(
  hotel: DescribeHotelInput,
  hotelId?: string | null
): Promise<DescribeOutput> {
  const raw = await generateJson<DescribeOutput>({
    agent: DESCRIBE_AGENT,
    model: DESCRIBE_MODEL,
    system: DESCRIBE_SYSTEM,
    input: hotel,
    userText: buildDescribeUserText(hotel),
    hotelId: hotelId ?? null,
    maxTokens: 700,
  })
  return normalizeDescribeOutput(raw)
}
