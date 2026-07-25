import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import type { Hotel, Photo, Review, RoomAvailability } from '@/lib/types'
import GuestBookingPage from '../page'

// The published booking page must surface everything gathered during onboarding —
// not just the hero cover + rooms, but the property description (Story step), the
// Google rating/reviews, and the full photo gallery beyond the cover.

vi.mock('next/navigation', () => ({
  useParams: () => ({ subdomain: 'bloom-hub' }),
}))

function photo(over: Partial<Photo>): Photo {
  return { id: 'p', source: 'upload', order: 0, hidden: false, isCover: false, url: '', ...over }
}

function review(over: Partial<Review>): Review {
  return { author: 'Guest', rating: 5, text: 'Lovely stay', relativeTime: 'a week ago', ...over }
}

function hotelStub(over: Partial<Hotel> = {}): Hotel {
  return {
    id: 'h1', name: 'Bloom Hub', address: 'Guindy, Chennai',
    rating: 4.8, totalRatings: 4235,
    description: 'A calm boutique stay in the heart of Guindy.',
    photos: [
      photo({ id: 'cover', url: 'https://img/cover.jpg', isCover: true, order: 0 }),
      photo({ id: 'g1', url: 'https://img/g1.jpg', order: 1 }),
      photo({ id: 'g2', url: 'https://img/g2.jpg', order: 2 }),
    ],
    photoReferences: [],
    reviews: [review({ author: 'Asha', text: 'Spotless rooms and warm staff.' })],
    types: [], lat: 0, lng: 0, addedAt: '', mapsUrl: '', subdomain: 'bloom-hub',
    roomTypes: [], viewOptions: [], mealOptions: [], themeId: 'classic-red', published: true,
    ...over,
  } as unknown as Hotel
}

function mockFetch(hotel: Hotel, availability: RoomAvailability[] = []) {
  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ hotel, availability, published: hotel.published }),
  }) as unknown as typeof fetch
}

describe('GuestBookingPage — onboarding data surfaced', () => {
  beforeEach(() => vi.clearAllMocks())
  afterEach(() => vi.restoreAllMocks())

  it('renders the property description', async () => {
    mockFetch(hotelStub())
    render(<GuestBookingPage />)
    expect(await screen.findByText(/A calm boutique stay in the heart of Guindy/)).toBeInTheDocument()
  })

  it('renders the Google rating and review count', async () => {
    mockFetch(hotelStub())
    render(<GuestBookingPage />)
    expect(await screen.findByText('4.8')).toBeInTheDocument()
    expect(screen.getByText(/4,235 reviews/)).toBeInTheDocument()
  })

  it('renders a photo gallery of non-cover photos', async () => {
    mockFetch(hotelStub())
    render(<GuestBookingPage />)
    await screen.findByText('Photos')
    // Cover drives the hero; the two remaining visible photos form the gallery.
    const gallery = screen.getAllByAltText('Bloom Hub').map(img => img.getAttribute('src'))
    expect(gallery).toContain('https://img/g1.jpg')
    expect(gallery).toContain('https://img/g2.jpg')
  })

  it('renders imported guest reviews', async () => {
    mockFetch(hotelStub())
    render(<GuestBookingPage />)
    expect(await screen.findByText('Guest reviews')).toBeInTheDocument()
    expect(screen.getByText('Asha')).toBeInTheDocument()
    expect(screen.getByText('Spotless rooms and warm staff.')).toBeInTheDocument()
  })

  it('omits empty sections gracefully', async () => {
    mockFetch(hotelStub({ description: '', reviews: [], rating: 0, photos: [
      photo({ id: 'cover', url: 'https://img/cover.jpg', isCover: true, order: 0 }),
    ] }))
    render(<GuestBookingPage />)
    await screen.findByText('Select dates')
    expect(screen.queryByText('Photos')).not.toBeInTheDocument()
    expect(screen.queryByText('Guest reviews')).not.toBeInTheDocument()
  })
})
