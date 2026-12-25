export interface OsrmStreetRoute {
  coordinates: [number, number][]
  distanceMeters: number
  isRealStreetRoute: boolean
}

function estimateLinearMeters(points: [number, number][]): number {
  let total = 0
  const earthRadius = 6371000
  for (let i = 1; i < points.length; i++) {
    const [lng1, lat1] = points[i - 1]
    const [lng2, lat2] = points[i]
    const dLat = ((lat2 - lat1) * Math.PI) / 180
    const dLng = ((lng2 - lng1) * Math.PI) / 180
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLng / 2) ** 2
    total += 2 * earthRadius * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  }
  return Math.round(total * 10) / 10
}

export async function snapWaypointsToStreets(
  waypoints: [number, number][],
  fallbackDistanceMeters?: number,
): Promise<OsrmStreetRoute> {
  const estimated = fallbackDistanceMeters ?? estimateLinearMeters(waypoints)
  const fallback: OsrmStreetRoute = {
    coordinates: waypoints,
    distanceMeters: estimated,
    isRealStreetRoute: false,
  }

  if (waypoints.length < 2) {
    return fallback
  }

  try {
    const controller = new AbortController()
    const timeoutId = window.setTimeout(() => controller.abort(), 4500)
    const coordPath = waypoints.map(([lng, lat]) => `${lng},${lat}`).join(';')
    const url = `https://router.project-osrm.org/route/v1/foot/${coordPath}?overview=full&geometries=geojson`
    const response = await fetch(url, { signal: controller.signal })
    window.clearTimeout(timeoutId)

    if (!response.ok) {
      return fallback
    }

    const data = (await response.json()) as {
      routes?: Array<{
        distance?: number
        geometry?: { coordinates?: [number, number][] }
      }>
    }

    const route = data.routes?.[0]
    const coords = route?.geometry?.coordinates
    if (!coords || coords.length < 2) {
      return fallback
    }

    return {
      coordinates: coords,
      distanceMeters: Math.round((route.distance ?? estimated) * 10) / 10,
      isRealStreetRoute: true,
    }
  } catch {
    return fallback
  }
}

export async function calculateStreetDropRoute(
  originLat: number,
  originLng: number,
  targetLat: number,
  targetLng: number,
  fallbackDistanceMeters: number,
): Promise<OsrmStreetRoute> {
  return snapWaypointsToStreets(
    [
      [originLng, originLat],
      [targetLng, targetLat],
    ],
    fallbackDistanceMeters,
  )
}
