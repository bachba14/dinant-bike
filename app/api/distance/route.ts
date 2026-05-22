import { NextRequest, NextResponse } from 'next/server'
import { geocodeAddress, getRouteDistance } from '@/lib/distance'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const to = searchParams.get('to')
  const slug = searchParams.get('slug') || 'dinant'

  const lat = searchParams.get('lat')
  const lon = searchParams.get('lon')

  if (!to && (!lat || !lon)) return NextResponse.json({ error: 'Missing address or coordinates' }, { status: 400 })

  const config = await prisma.config.findUnique({ where: { slug } })
  if (!config) return NextResponse.json({ error: 'Config not found' }, { status: 404 })

  const fromCoords = { lat: config.warehouseLat, lng: config.warehouseLng }

  // Use coordinates directly if provided (faster, no re-geocoding)
  let toCoords: { lat: number; lng: number } | null = null
  if (lat && lon) {
    toCoords = { lat: parseFloat(lat), lng: parseFloat(lon) }
  } else {
    toCoords = await geocodeAddress(to!)
  }

  if (!toCoords) {
    return NextResponse.json({ error: 'Address not found' }, { status: 422 })
  }

  const distanceKm = await getRouteDistance(fromCoords, toCoords)
  if (distanceKm === null) {
    return NextResponse.json({ error: 'Route not found' }, { status: 422 })
  }

  const cost = distanceKm * config.deliveryPricePerKm

  return NextResponse.json({ distanceKm: Math.round(distanceKm * 10) / 10, cost: Math.round(cost * 100) / 100 })
}
