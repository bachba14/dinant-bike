export async function geocodeAddress(address: string): Promise<{ lat: number; lng: number } | null> {
  const encoded = encodeURIComponent(address)
  const url = `https://nominatim.openstreetmap.org/search?q=${encoded}&format=json&limit=1`

  const res = await fetch(url, {
    headers: { 'User-Agent': 'DinantBike/1.0 (contact@dinantbike.be)' },
  })

  if (!res.ok) return null
  const data = await res.json()
  if (!data.length) return null

  return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) }
}

export async function getRouteDistance(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number }
): Promise<number | null> {
  const url = `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=false`

  const res = await fetch(url)
  if (!res.ok) return null

  const data = await res.json()
  if (data.code !== 'Ok' || !data.routes?.length) return null

  return data.routes[0].distance / 1000
}
