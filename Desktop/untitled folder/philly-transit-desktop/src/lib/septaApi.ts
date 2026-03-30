export type SeptaAlertRow = {
  route_id: string
  route_name: string
  mode: string
  isalert: string
  isdelays: string
  description: string
  alert?: string
  advisory?: string
  last_updated?: string
}

export type SeptaTrainRow = {
  lat: string
  lon: string
  trainno: string
  dest: string
  line: string
  late: number
}

function getSeptaBaseUrl(): string {
  const configured = import.meta.env.VITE_SEPTA_API_BASE as string | undefined
  if (configured) return configured.replace(/\/$/, '')
  if (import.meta.env.DEV) return '/septa-api'
  return 'https://www3.septa.org'
}

export async function fetchSeptaAlerts(): Promise<SeptaAlertRow[]> {
  const base = getSeptaBaseUrl()
  const url = `${base}/api/Alerts/index.php`
  const res = await fetch(url)
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`SEPTA Alerts failed (${res.status}): ${text}`)
  }
  return (await res.json()) as SeptaAlertRow[]
}

export async function fetchSeptaTrainView(): Promise<SeptaTrainRow[]> {
  const base = getSeptaBaseUrl()
  const url = `${base}/hackathon/TrainView/`
  const res = await fetch(url)
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`SEPTA TrainView failed (${res.status}): ${text}`)
  }
  return (await res.json()) as SeptaTrainRow[]
}

export function pickInterestingAlerts(rows: SeptaAlertRow[], limit = 8): SeptaAlertRow[] {
  const filtered = rows.filter((r) => {
    const name = (r.route_name ?? '').toLowerCase()
    if (name.includes('mobile app')) return false
    if (name.includes('generic')) return false
    return r.isalert === 'Y' || r.isdelays === 'Y' || Boolean((r.alert ?? '').trim()) || Boolean((r.advisory ?? '').trim())
  })

  if (filtered.length > 0) return filtered.slice(0, limit)
  return rows.filter((r) => !/^(app|sys)$/i.test(r.route_id)).slice(0, limit)
}
