import { useEffect, useMemo, useState } from 'react'
import './App.css'
import { buildLyftRideUrl, buildLyftRideWebFallbackUrl, buildUberRideUrl } from './lib/deepLinks'
import { buildMockSeptaItinerary } from './lib/mockSeptaItinerary'
import { PHILLY_PLACES, findPlaceById } from './lib/phillyPlaces'
import {
  fetchLyftEstimates,
  fetchUberEstimates,
  formatLyftCentsRange,
  type LyftCostEstimate,
  type UberPriceEstimate,
} from './lib/rideEstimates'
import { fetchSeptaAlerts, fetchSeptaTrainView, pickInterestingAlerts, type SeptaAlertRow } from './lib/septaApi'

function App() {
  const [fromId, setFromId] = useState('30th-street')
  const [toId, setToId] = useState('city-hall')

  const [septaAlerts, setSeptaAlerts] = useState<SeptaAlertRow[] | null>(null)
  const [septaAlertsErr, setSeptaAlertsErr] = useState<string | null>(null)
  const [septaAlertsLoading, setSeptaAlertsLoading] = useState(true)

  const [trainCount, setTrainCount] = useState<number | null>(null)
  const [trainErr, setTrainErr] = useState<string | null>(null)

  const [uberPrices, setUberPrices] = useState<UberPriceEstimate[] | null>(null)
  const [uberEstErr, setUberEstErr] = useState<string | null>(null)
  const [uberEstLoading, setUberEstLoading] = useState(false)

  const [lyftCosts, setLyftCosts] = useState<LyftCostEstimate[] | null>(null)
  const [lyftEstErr, setLyftEstErr] = useState<string | null>(null)
  const [lyftEstLoading, setLyftEstLoading] = useState(false)

  const from = findPlaceById(fromId)
  const to = findPlaceById(toId)

  const itinerary = useMemo(() => {
    if (!from || !to) return null
    if (from.id === to.id) return null
    return buildMockSeptaItinerary(from, to)
  }, [from, to])

  const uberUrl = useMemo(() => {
    if (!from || !to || from.id === to.id) return null
    return buildUberRideUrl({
      pickup: { lat: from.lat, lng: from.lng },
      pickupLabel: `${from.label} (${from.address})`,
      dropoff: { lat: to.lat, lng: to.lng },
      dropoffLabel: `${to.label} (${to.address})`,
    })
  }, [from, to])

  const lyftAppUrl = useMemo(() => {
    if (!from || !to || from.id === to.id) return null
    return buildLyftRideUrl({ pickup: { lat: from.lat, lng: from.lng }, dropoff: { lat: to.lat, lng: to.lng } })
  }, [from, to])

  const lyftWebUrl = useMemo(() => {
    if (!from || !to || from.id === to.id) return null
    return buildLyftRideWebFallbackUrl({ pickup: { lat: from.lat, lng: from.lng }, dropoff: { lat: to.lat, lng: to.lng } })
  }, [from, to])

  useEffect(() => {
    let cancelled = false

    ;(async () => {
      setSeptaAlertsLoading(true)
      setSeptaAlertsErr(null)
      setTrainErr(null)

      try {
        const alerts = await fetchSeptaAlerts()
        if (!cancelled) setSeptaAlerts(pickInterestingAlerts(alerts))
      } catch (e) {
        if (!cancelled) setSeptaAlertsErr(e instanceof Error ? e.message : 'Failed to load SEPTA alerts')
      }

      try {
        const trains = await fetchSeptaTrainView()
        if (!cancelled) setTrainCount(trains.length)
      } catch (e) {
        if (!cancelled) setTrainErr(e instanceof Error ? e.message : 'Failed to load SEPTA TrainView')
      }

      if (!cancelled) setSeptaAlertsLoading(false)
    })()

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const a = findPlaceById(fromId)
    const b = findPlaceById(toId)
    if (!a || !b || a.id === b.id) {
      setUberPrices(null)
      setLyftCosts(null)
      setUberEstErr(null)
      setLyftEstErr(null)
      setUberEstLoading(false)
      setLyftEstLoading(false)
      return
    }

    let cancelled = false
    const args = { startLat: a.lat, startLng: a.lng, endLat: b.lat, endLng: b.lng }

    ;(async () => {
      setUberEstLoading(true)
      setLyftEstLoading(true)
      setUberEstErr(null)
      setLyftEstErr(null)

      try {
        const prices = await fetchUberEstimates(args)
        if (!cancelled) setUberPrices(prices)
      } catch (e) {
        if (!cancelled) setUberEstErr(e instanceof Error ? e.message : 'Uber estimate failed')
      } finally {
        if (!cancelled) setUberEstLoading(false)
      }

      try {
        const costs = await fetchLyftEstimates(args)
        if (!cancelled) setLyftCosts(costs)
      } catch (e) {
        if (!cancelled) setLyftEstErr(e instanceof Error ? e.message : 'Lyft estimate failed')
      } finally {
        if (!cancelled) setLyftEstLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [fromId, toId])

  const swap = () => {
    setFromId(toId)
    setToId(fromId)
  }

  const uberPreview = (uberPrices ?? []).slice(0, 4)
  const lyftPreview = (lyftCosts ?? []).slice(0, 4)

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <div className="brandMark" aria-hidden="true">
            P
          </div>
          <div>
            <div className="brandTitle">Philly Transit Hub</div>
            <div className="brandSub">
              SEPTA live data + Uber & Lyft API estimates (Codefest: AI for Philly’s Future)
            </div>
          </div>
        </div>

        <div className="topbarActions">
          <a className="pillLink" href="https://www.septa.org/" target="_blank" rel="noreferrer">
            SEPTA
          </a>
          <a className="pillLink" href="https://www.septastatus.com/" target="_blank" rel="noreferrer">
            Status
          </a>
        </div>
      </header>

      <main className="grid">
        <section className="panel">
          <div className="panelHeader">
            <h1>Plan a trip</h1>
            <p className="muted">
              Pick two Philly places. The itinerary is still a <strong>demo</strong>, but SEPTA alerts/TrainView and Uber/Lyft
              estimates load from <strong>live APIs</strong> (see sidebar + section below).
            </p>
          </div>

          <div className="form">
            <label className="field">
              <span>From</span>
              <select value={fromId} onChange={(e) => setFromId(e.target.value)}>
                {PHILLY_PLACES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="swapRow">
              <button type="button" className="btnSecondary" onClick={swap}>
                Swap
              </button>
            </div>

            <label className="field">
              <span>To</span>
              <select value={toId} onChange={(e) => setToId(e.target.value)}>
                {PHILLY_PLACES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {!itinerary ? (
            <div className="callout warn">
              Choose two different places to see a sample itinerary and ride links.
            </div>
          ) : (
            <>
              <div className="summary">
                <div>
                  <div className="muted">Estimated travel time</div>
                  <div className="big">{itinerary.totalMinutes} min</div>
                </div>
                <div>
                  <div className="muted">Leave</div>
                  <div className="medium">{itinerary.departLabel}</div>
                </div>
                <div>
                  <div className="muted">Arrive</div>
                  <div className="medium">{itinerary.arriveLabel}</div>
                </div>
              </div>

              <ol className="itinerary">
                {itinerary.legs.map((leg, idx) => (
                  <li key={`${leg.mode}-${idx}`} className="leg">
                    <div className="legTop">
                      <span className="mode">{leg.mode}</span>
                      {leg.line ? <span className="linePill">{leg.line}</span> : null}
                      <span className="minutes">{leg.minutes} min</span>
                    </div>
                    <div className="legRoute">
                      <span className="strong">{leg.from}</span>
                      <span className="arrow" aria-hidden="true">
                        →
                      </span>
                      <span className="strong">{leg.to}</span>
                    </div>
                    {leg.notes ? <div className="notes">{leg.notes}</div> : null}
                  </li>
                ))}
              </ol>

              <div className="callout">
                {itinerary.disclaimer}
              </div>

              <div className="rideRow">
                <a
                  className="btnUber"
                  href={uberUrl ?? '#'}
                  target="_blank"
                  rel="noreferrer"
                  aria-disabled={!uberUrl}
                  onClick={(e) => {
                    if (!uberUrl) e.preventDefault()
                  }}
                >
                  Open in Uber
                </a>
                <a
                  className="btnLyft"
                  href={lyftAppUrl ?? '#'}
                  aria-disabled={!lyftAppUrl}
                  onClick={(e) => {
                    if (!lyftAppUrl) e.preventDefault()
                  }}
                >
                  Open in Lyft (app link)
                </a>
                <a
                  className="btnSecondary"
                  href={lyftWebUrl ?? '#'}
                  target="_blank"
                  rel="noreferrer"
                  aria-disabled={!lyftWebUrl}
                  onClick={(e) => {
                    if (!lyftWebUrl) e.preventDefault()
                  }}
                >
                  Lyft web fallback
                </a>
              </div>
              <div className="tiny muted">
                Deep links open the vendor apps. API estimates below require dev-server routes + env keys (see README).
              </div>

              <div className="apiBlock">
                <div className="apiBlockTitle">Uber & Lyft estimates (API)</div>
                <p className="tiny muted">
                  Fetched via Vite dev/preview middleware at <code>/api/uber/estimates</code> and <code>/api/lyft/estimates</code>{' '}
                  so secrets stay off the client.
                </p>

                <div className="apiCols">
                  <div className="apiCol">
                    <div className="apiColHead">Uber</div>
                    {uberEstLoading ? <div className="muted small">Loading…</div> : null}
                    {uberEstErr ? <div className="callout warn compact">{uberEstErr}</div> : null}
                    {!uberEstLoading && !uberEstErr && uberPreview.length === 0 ? (
                      <div className="muted small">No estimate rows returned.</div>
                    ) : null}
                    <ul className="estimateList">
                      {uberPreview.map((p, idx) => (
                        <li key={`${p.localized_display_name ?? p.display_name ?? 'uber'}-${idx}`}>
                          <span className="estimateName">{p.localized_display_name ?? p.display_name ?? 'Ride'}</span>
                          <span className="estimateMeta">{p.estimate ?? '—'}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="apiCol">
                    <div className="apiColHead">Lyft</div>
                    {lyftEstLoading ? <div className="muted small">Loading…</div> : null}
                    {lyftEstErr ? <div className="callout warn compact">{lyftEstErr}</div> : null}
                    {!lyftEstLoading && !lyftEstErr && lyftPreview.length === 0 ? (
                      <div className="muted small">No estimate rows returned.</div>
                    ) : null}
                    <ul className="estimateList">
                      {lyftPreview.map((c, idx) => (
                        <li key={`${c.ride_type ?? 'lyft'}-${idx}`}>
                          <span className="estimateName">{c.ride_type ?? 'Ride'}</span>
                          <span className="estimateMeta">
                            {formatLyftCentsRange(c.estimated_cost_cents_min, c.estimated_cost_cents_max)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </>
          )}
        </section>

        <aside className="side">
          <div className="card">
            <h2>Responsible AI note</h2>
            <p>
              This page mixes <strong>live vendor APIs</strong> with a <strong>demo itinerary</strong>. In production, label
              ML outputs, cite sources, and keep ride credentials on the server.
            </p>
          </div>

          <div className="card">
            <h2>SEPTA alerts (live API)</h2>
            {septaAlertsLoading ? <p className="muted">Loading…</p> : null}
            {septaAlertsErr ? <div className="callout warn compact">{septaAlertsErr}</div> : null}
            {!septaAlertsLoading && !septaAlertsErr && (septaAlerts?.length ?? 0) === 0 ? (
              <p className="muted">No highlighted alerts returned (try again later).</p>
            ) : null}
            <ul className="alerts">
              {(septaAlerts ?? []).map((a, idx) => (
                <li key={`${a.route_id}-${idx}`}>
                  <span className="badge warn">{a.mode}</span>
                  <span>
                    <span className="strong">{a.route_name}</span>
                    <span className="alertBody">
                      {a.description || a.alert || a.advisory || '—'}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="card">
            <h2>Regional Rail snapshot (live API)</h2>
            <p className="muted">
              Trains reporting in <code>TrainView</code>:{' '}
              <strong>{trainCount == null ? '—' : trainCount}</strong>
            </p>
            {trainErr ? <div className="callout warn compact">{trainErr}</div> : null}
          </div>

          <div className="card">
            <h2>Official tools</h2>
            <div className="linkList">
              <a href="https://www.septa.org/" target="_blank" rel="noreferrer">
                SEPTA home
              </a>
              <a href="https://www.septastatus.com/" target="_blank" rel="noreferrer">
                System status
              </a>
              <a href="https://www.septa.org/schedules/" target="_blank" rel="noreferrer">
                Schedules
              </a>
            </div>
          </div>
        </aside>
      </main>

      <footer className="footer">
        <div className="muted">
          Built for a hackathon demo. Not affiliated with SEPTA, Uber, or Lyft.
        </div>
      </footer>
    </div>
  )
}

export default App
