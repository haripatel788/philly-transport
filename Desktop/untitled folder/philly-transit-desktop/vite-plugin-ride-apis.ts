import type { IncomingMessage, ServerResponse } from 'node:http'
import { Buffer } from 'node:buffer'
import type { Plugin } from 'vite'

type ConnectMiddlewares = {
  use: (fn: (req: IncomingMessage, res: ServerResponse, next: () => void) => void) => void
}

type LyftTokenCache = { token: string; expiresAt: number }

let lyftTokenCache: LyftTokenCache | null = null

function sendJson(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(body))
}

function readSearchParams(req: IncomingMessage) {
  const host = 'http://local'
  const url = new URL(req.url ?? '/', host)
  return url.searchParams
}

async function getLyftAccessToken(clientId: string, clientSecret: string) {
  if (lyftTokenCache && Date.now() < lyftTokenCache.expiresAt - 60_000) {
    return lyftTokenCache.token
  }

  const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64')
  const res = await fetch('https://api.lyft.com/oauth/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Basic ${auth}`,
    },
    body: JSON.stringify({ grant_type: 'client_credentials', scope: 'public' }),
  })

  const text = await res.text()
  if (!res.ok) {
    throw new Error(`Lyft token failed (${res.status}): ${text}`)
  }

  const data = JSON.parse(text) as { access_token: string; expires_in: number }
  lyftTokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  }
  return data.access_token
}

function attachRideApiMiddleware(middlewares: ConnectMiddlewares, env: Record<string, string>) {
  middlewares.use(async (req, res, next) => {
    const url = req.url ?? ''
    if (!url.startsWith('/api/uber/estimates') && !url.startsWith('/api/lyft/estimates')) {
      return next()
    }

    if (req.method === 'OPTIONS') {
      res.statusCode = 204
      res.end()
      return
    }

    if (req.method !== 'GET') {
      res.statusCode = 405
      res.end('Method Not Allowed')
      return
    }

    try {
      const sp = readSearchParams(req)
      const startLat = sp.get('start_lat')
      const startLng = sp.get('start_lng')
      const endLat = sp.get('end_lat')
      const endLng = sp.get('end_lng')

      if (!startLat || !startLng || !endLat || !endLng) {
        sendJson(res, 400, { error: 'Missing start_lat, start_lng, end_lat, end_lng' })
        return
      }

      if (url.startsWith('/api/uber/estimates')) {
        const token = env.UBER_SERVER_TOKEN
        if (!token) {
          sendJson(res, 501, {
            error: 'Uber estimates are not configured',
            hint: 'Set UBER_SERVER_TOKEN in .env.local (dev) or your deployment secrets. New Uber apps often require OAuth instead of server tokens.',
          })
          return
        }

        const uberUrl =
          `https://api.uber.com/v1.2/estimates/price?` +
          new URLSearchParams({
            start_latitude: startLat,
            start_longitude: startLng,
            end_latitude: endLat,
            end_longitude: endLng,
          }).toString()

        const r = await fetch(uberUrl, {
          headers: {
            Authorization: `Token ${token}`,
            'Accept-Language': 'en_US',
          },
        })

        const text = await r.text()
        if (!r.ok) {
          sendJson(res, r.status, { error: 'Uber API error', details: text })
          return
        }

        res.statusCode = 200
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        res.end(text)
        return
      }

      // Lyft
      const clientId = env.LYFT_CLIENT_ID
      const clientSecret = env.LYFT_CLIENT_SECRET
      if (!clientId || !clientSecret) {
        sendJson(res, 501, {
          error: 'Lyft estimates are not configured',
          hint: 'Set LYFT_CLIENT_ID and LYFT_CLIENT_SECRET in .env.local (dev) or your deployment secrets.',
        })
        return
      }

      const accessToken = await getLyftAccessToken(clientId, clientSecret)
      const lyftUrl =
        `https://api.lyft.com/v1/cost?` +
        new URLSearchParams({
          start_lat: startLat,
          start_lng: startLng,
          end_lat: endLat,
          end_lng: endLng,
        }).toString()

      const r = await fetch(lyftUrl, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      })

      const text = await r.text()
      if (!r.ok) {
        sendJson(res, r.status, { error: 'Lyft API error', details: text })
        return
      }

      res.statusCode = 200
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end(text)
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Unknown error'
      sendJson(res, 500, { error: message })
    }
  })
}

export function rideApisPlugin(env: Record<string, string>): Plugin {
  return {
    name: 'ride-apis',
    configureServer(server) {
      attachRideApiMiddleware(server.middlewares, env)
    },
    configurePreviewServer(server) {
      attachRideApiMiddleware(server.middlewares, env)
    },
  }
}
