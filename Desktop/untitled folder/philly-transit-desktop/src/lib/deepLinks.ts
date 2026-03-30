export type LatLng = {
  lat: number
  lng: number
}

function clampLat(lat: number) {
  return Math.min(90, Math.max(-90, lat))
}

function clampLng(lng: number) {
  // normalize to [-180, 180]
  const x = ((lng + 180) % 360 + 360) % 360 - 180
  return x
}

function encodeLabel(label: string) {
  return encodeURIComponent(label.trim())
}

/**
 * Uber deep link (mobile app + web fallback).
 * Docs commonly reference `uber://` and `https://m.uber.com/ul/`.
 */
export function buildUberRideUrl(args: {
  pickup: LatLng
  pickupLabel?: string
  dropoff: LatLng
  dropoffLabel?: string
}) {
  const pickupLat = clampLat(args.pickup.lat).toFixed(6)
  const pickupLng = clampLng(args.pickup.lng).toFixed(6)
  const dropoffLat = clampLat(args.dropoff.lat).toFixed(6)
  const dropoffLng = clampLng(args.dropoff.lng).toFixed(6)

  const pickupLabel = args.pickupLabel ? `&pickup[formatted_address]=${encodeLabel(args.pickupLabel)}` : ''
  const dropoffLabel = args.dropoffLabel
    ? `&dropoff[formatted_address]=${encodeLabel(args.dropoffLabel)}`
    : ''

  // `action=setPickup` is the common pattern for pre-filling pickup + destination.
  return `https://m.uber.com/ul/?action=setPickup&pickup[latitude]=${pickupLat}&pickup[longitude]=${pickupLng}${pickupLabel}&dropoff[latitude]=${dropoffLat}&dropoff[longitude]=${dropoffLng}${dropoffLabel}`
}

/**
 * Lyft deep link (commonly uses `lyft://ridetype` with id + lat/lng).
 * Product id `lyft` is the standard rideshare option.
 */
export function buildLyftRideUrl(args: {
  pickup: LatLng
  dropoff: LatLng
}) {
  const pickupLat = clampLat(args.pickup.lat).toFixed(6)
  const pickupLng = clampLng(args.pickup.lng).toFixed(6)
  const dropoffLat = clampLat(args.dropoff.lat).toFixed(6)
  const dropoffLng = clampLng(args.dropoff.lng).toFixed(6)

  return `lyft://ridetype?id=lyft&pickup[latitude]=${pickupLat}&pickup[longitude]=${pickupLng}&destination[latitude]=${dropoffLat}&destination[longitude]=${dropoffLng}`
}

export function buildLyftRideWebFallbackUrl(args: { pickup: LatLng; dropoff: LatLng }) {
  // Lyft’s public web flow varies; this is a conservative fallback that at least opens Lyft.
  // Users can still paste addresses inside the app if needed.
  const pickupLat = clampLat(args.pickup.lat).toFixed(6)
  const pickupLng = clampLng(args.pickup.lng).toFixed(6)
  return `https://www.lyft.com/ride?id=lyft&pickup[latitude]=${pickupLat}&pickup[longitude]=${pickupLng}`
}
