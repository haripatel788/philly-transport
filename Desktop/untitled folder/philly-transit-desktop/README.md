# Philly Transit Hub (SEPTA-style demo + Uber/Lyft deep links)

Hackathon demo for **Philly Codefest**: *Building AI for Philly’s Future*.

## What this is

- A **SEPTA-inspired** trip planning UI with a **demo itinerary** (not live schedules).
- **Uber** opens via a universal link with pickup/dropoff coordinates prefilled.
- **Lyft** uses an **app deep link** (`lyft://...`) plus a conservative **web fallback**.

## Run locally

```bash
cd philly-transit-desktop
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Important notes

- This project is **not affiliated** with SEPTA, Uber, or Lyft.
- For real routing/schedules, integrate official SEPTA data sources and follow each provider’s API/deeplink policies.

## API integrations (what’s real vs demo)

### SEPTA (live JSON APIs)

The app fetches public endpoints from SEPTA’s `www3.septa.org` service:

- Alerts: `/api/Alerts/index.php`
- Regional Rail positions: `/hackathon/TrainView/`

In **development** and **`vite preview`**, requests go through the Vite proxy at `/septa-api/...` to avoid browser CORS issues.

### Uber & Lyft (live estimates via dev-server routes)

The browser **cannot safely hold** Uber/Lyft secrets, so estimates are fetched via same-origin routes implemented in `vite-plugin-ride-apis.ts`:

- `GET /api/uber/estimates?start_lat=&start_lng=&end_lat=&end_lng=` → proxies to Uber `v1.2/estimates/price` using `UBER_SERVER_TOKEN`
- `GET /api/lyft/estimates?...` → obtains a Lyft OAuth token, then calls Lyft `/v1/cost`

Configure credentials by copying `.env.example` to `.env.local`.

**Production hosting note:** a static file host won’t run these middleware routes. Deploy a small backend (or serverless functions) that performs the same proxying, or rely on deep links only.
