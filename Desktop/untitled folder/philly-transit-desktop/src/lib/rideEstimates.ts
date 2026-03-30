export type UberPriceEstimate = {
  localized_display_name?: string
  display_name?: string
  estimate?: string
  duration?: number
  distance?: number
  currency_code?: string
}

export type LyftCostEstimate = {
  ride_type?: string
  estimated_cost_cents_min?: number
  estimated_cost_cents_max?: number
  estimated_duration_seconds?: number
  currency?: string
}

export type UberEstimatesResponse = {
  prices?: UberPriceEstimate[]
}

export type LyftCostResponse = {
  cost_estimates?: LyftCostEstimate[]
}

export function formatLyftCentsRange(min?: number, max?: number) {
  if (min == null || max == null) return '—'
  const fmt = (c: number) => `$${(c / 100).toFixed(2)}`
  return `${fmt(min)}–${fmt(max)}`
}

export async function fetchUberEstimates(args: {
  startLat: number
  startLng: number
  endLat: number
  endLng: number
}): Promise<UberPriceEstimate[]> {
  const q = new URLSearchParams({
    start_lat: String(args.startLat),
    start_lng: String(args.startLng),
    end_lat: String(args.endLat),
    end_lng: String(args.endLng),
  })

  const res = await fetch(`/api/uber/estimates?${q.toString()}`)
  const data = (await res.json()) as UberEstimatesResponse & { error?: string; hint?: string; details?: string }

  if (res.status === 501) {
    throw new Error(data.hint ?? data.error ?? 'Uber estimates are not configured')
  }
  if (!res.ok) {
    const msg = [data.error, data.details].filter(Boolean).join(': ')
    throw new Error(msg || `Uber estimates failed (${res.status})`)
  }

  return data.prices ?? []
}

export async function fetchLyftEstimates(args: {
  startLat: number
  startLng: number
  endLat: number
  endLng: number
}): Promise<LyftCostEstimate[]> {
  const q = new URLSearchParams({
    start_lat: String(args.startLat),
    start_lng: String(args.startLng),
    end_lat: String(args.endLat),
    end_lng: String(args.endLng),
  })

  const res = await fetch(`/api/lyft/estimates?${q.toString()}`)
  const data = (await res.json()) as LyftCostResponse & { error?: string; hint?: string; details?: string }

  if (res.status === 501) {
    throw new Error(data.hint ?? data.error ?? 'Lyft estimates are not configured')
  }
  if (!res.ok) {
    const msg = [data.error, data.details].filter(Boolean).join(': ')
    throw new Error(msg || `Lyft estimates failed (${res.status})`)
  }

  return data.cost_estimates ?? []
}
