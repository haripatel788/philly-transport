import type { PhillyPlace } from './phillyPlaces'

export type SeptaMode = 'WALK' | 'BUS' | 'TROLLEY' | 'MFL' | 'BSL' | 'REG_RAIL'

export type SeptaLeg = {
  mode: SeptaMode
  line?: string
  from: string
  to: string
  minutes: number
  notes?: string
}

export type SeptaItinerary = {
  totalMinutes: number
  departLabel: string
  arriveLabel: string
  legs: SeptaLeg[]
  disclaimer: string
}

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const R = 6371 // km
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const lat1 = toRad(a.lat)
  const lat2 = toRad(b.lat)

  const sinDLat = Math.sin(dLat / 2)
  const sinDLng = Math.sin(dLng / 2)
  const h =
    sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng

  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
}

function minutesToWalkKm(km: number, kph = 4.8) {
  return Math.max(1, Math.round((km / kph) * 60))
}

function minutesToRideKm(km: number, kph = 22) {
  return Math.max(2, Math.round((km / kph) * 60))
}

function fmtTime(d: Date) {
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

/**
 * Demo-only itinerary generator (not a real SEPTA planner).
 * It produces a plausible multi-modal story with conservative timing.
 */
export function buildMockSeptaItinerary(from: PhillyPlace, to: PhillyPlace, now = new Date()): SeptaItinerary {
  const km = haversineKm(from, to)
  const walk1 = minutesToWalkKm(Math.min(0.35, km * 0.15))
  const ride = minutesToRideKm(Math.max(0.2, km * 0.85))
  const walk2 = minutesToWalkKm(Math.min(0.35, km * 0.15))

  const total = walk1 + ride + walk2 + 2 // transfer buffer

  const depart = new Date(now.getTime() + 3 * 60_000)
  const arrive = new Date(depart.getTime() + total * 60_000)

  // Pick a “primary” mode based on distance + rough geography.
  const centerCity = Math.abs(from.lng + 75.16) < 0.05 && Math.abs(to.lng + 75.16) < 0.05 && km < 10

  const primaryMode: SeptaMode = km > 18 ? 'REG_RAIL' : centerCity ? 'MFL' : 'BUS'
  const line =
    primaryMode === 'MFL'
      ? 'MFL'
      : primaryMode === 'REG_RAIL'
        ? 'Airport Line'
        : primaryMode === 'BUS'
          ? 'Bus'
          : 'Transit'

  const legs: SeptaLeg[] = [
    {
      mode: 'WALK',
      from: from.label,
      to: primaryMode === 'REG_RAIL' ? 'Nearest Regional Rail station entrance' : `${line} stop / station entrance`,
      minutes: walk1,
      notes: 'Includes curb cuts + crosswalk time (demo estimate).',
    },
    {
      mode: primaryMode,
      line,
      from: line,
      to: `Near ${to.label}`,
      minutes: ride,
      notes:
        primaryMode === 'REG_RAIL'
          ? 'Demo: shows Regional Rail as an option for longer trips.'
          : 'Demo: schedules are illustrative; use official SEPTA tools for real times.',
    },
    {
      mode: 'WALK',
      from: 'Last stop',
      to: to.label,
      minutes: walk2,
    },
  ]

  return {
    totalMinutes: total,
    departLabel: fmtTime(depart),
    arriveLabel: fmtTime(arrive),
    legs,
    disclaimer:
      'This demo builds a realistic-looking itinerary, but it is not live transit data. For real schedules, use SEPTA’s official trip planner and alerts.',
  }
}
