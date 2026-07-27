import { NextRequest, NextResponse } from 'next/server'

const API_KEY = process.env.GOOGLE_MAPS_API_KEY

export async function GET(req: NextRequest) {
  const ref = req.nextUrl.searchParams.get('ref')
  const maxWidth = req.nextUrl.searchParams.get('maxwidth') || '1200'

  if (!ref) return new NextResponse(null, { status: 400 })
  if (!API_KEY) {
    // Missing server config is the usual cause of blank hotel photos in a
    // deployed environment — make it visible instead of a silent 404.
    console.error('[api/photo] GOOGLE_MAPS_API_KEY is not set')
    return new NextResponse('Google Maps API key not configured', { status: 500 })
  }

  const googleUrl =
    `https://maps.googleapis.com/maps/api/place/photo` +
    `?maxwidth=${encodeURIComponent(maxWidth)}` +
    `&photoreference=${encodeURIComponent(ref)}` +
    `&key=${API_KEY}`

  let photoRes: Response
  try {
    photoRes = await fetch(googleUrl, { redirect: 'follow' })
  } catch (err) {
    console.error('[api/photo] fetch to Google Places Photo failed', err)
    return new NextResponse(null, { status: 502 })
  }

  if (!photoRes.ok) {
    // Google returns non-image errors (e.g. request denied / over quota) as a
    // small text body — log it so the real cause is diagnosable from the server.
    const detail = await photoRes.text().catch(() => '')
    console.error(`[api/photo] Google responded ${photoRes.status}: ${detail.slice(0, 300)}`)
    return new NextResponse(null, { status: 502 })
  }

  const buffer = await photoRes.arrayBuffer()

  return new NextResponse(buffer, {
    headers: {
      'Content-Type': photoRes.headers.get('content-type') || 'image/jpeg',
      'Cache-Control': 'public, max-age=86400',
    },
  })
}
