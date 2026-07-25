import { describe, it, expect } from 'vitest'
import { extractJson } from '../claude'
import { buildDescribeUserText, normalizeDescribeOutput, type DescribeHotelInput } from '../describe'

describe('extractJson', () => {
  it('parses a bare JSON object', () => {
    expect(extractJson('{"a":1}')).toEqual({ a: 1 })
  })

  it('strips a ```json code fence', () => {
    const raw = '```json\n{"summary":"hi","highlights":[]}\n```'
    expect(extractJson(raw)).toEqual({ summary: 'hi', highlights: [] })
  })

  it('ignores prose surrounding the object', () => {
    const raw = 'Sure! Here is the copy:\n{"summary":"a","tagline":"b","highlights":["c"]}\nHope that helps.'
    expect(extractJson(raw)).toEqual({ summary: 'a', tagline: 'b', highlights: ['c'] })
  })

  it('throws on non-JSON', () => {
    expect(() => extractJson('no json here')).toThrow()
  })
})

describe('buildDescribeUserText', () => {
  const base: DescribeHotelInput = { name: 'Sea Breeze Inn' }

  it('always includes the name', () => {
    expect(buildDescribeUserText(base)).toContain('Name: Sea Breeze Inn')
  })

  it('maps a Google price_level to a human phrase, not a raw number', () => {
    const text = buildDescribeUserText({ ...base, priceLevel: 4 })
    expect(text).toContain('Price level: luxury / high-end')
    expect(text).not.toContain('Price level: 4')
  })

  it('omits rating when it is zero/absent', () => {
    expect(buildDescribeUserText({ ...base, rating: 0 })).not.toContain('Google rating')
  })

  it('includes rating and review count when present', () => {
    const text = buildDescribeUserText({ ...base, rating: 4.6, totalRatings: 210 })
    expect(text).toContain('Google rating: 4.6 from 210 reviews')
  })

  it('caps reviews at 5 and instructs not to quote them', () => {
    const reviews = Array.from({ length: 8 }, (_, i) => ({ rating: 5, text: `review ${i}` }))
    const text = buildDescribeUserText({ ...base, reviews })
    expect(text).toContain('do not quote')
    expect(text).toContain('review 0')
    expect(text).toContain('review 4')
    expect(text).not.toContain('review 5')
  })

  it('drops empty review text', () => {
    const text = buildDescribeUserText({ ...base, reviews: [{ rating: 5, text: '   ' }] })
    expect(text).not.toContain('guest reviews')
  })
})

describe('normalizeDescribeOutput', () => {
  it('trims and clamps summary to 400 chars', () => {
    const long = 'x'.repeat(500)
    const out = normalizeDescribeOutput({ summary: `  ${long}  `, tagline: '', highlights: [] })
    expect(out.summary.length).toBe(400)
  })

  it('keeps at most 5 highlights, drops blanks, and clamps each', () => {
    const out = normalizeDescribeOutput({
      summary: 's',
      tagline: 't',
      highlights: ['a', '', '  b  ', 'y'.repeat(200), 'c', 'd', 'e', 'f'],
    })
    expect(out.highlights.length).toBe(5)
    expect(out.highlights).not.toContain('')
    expect(out.highlights[1]).toBe('b')
    expect(out.highlights.every(h => h.length <= 80)).toBe(true)
  })

  it('tolerates a non-array highlights value', () => {
    const out = normalizeDescribeOutput({ summary: 's', tagline: 't', highlights: undefined as any })
    expect(out.highlights).toEqual([])
  })
})
