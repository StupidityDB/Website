import { API_BASE_URL } from './RDBAPI'
import { PublicCache } from './publicCache'

const PROFILE_TTL_SECONDS = 300
const LEADERBOARD_TTL_SECONDS = 300
const MISSING_PROFILE_TTL_SECONDS = 60

interface Payload {
  status: number
  body: string
  expiresAt: number
  retryAfter?: string
}

const localCache = new PublicCache<Payload>(256)

// Cloudflare's Cache API persists entries across requests in a PoP. Local Next
// dev (and other runtimes) fall back to the bounded isolate-local cache.
function edgeCache(): Cache | undefined {
  return (globalThis.caches as (CacheStorage & { default?: Cache }) | undefined)?.default
}

function responseFor(payload: Payload, forEdgeCache = false): Response {
  const remaining = Math.floor((payload.expiresAt - Date.now()) / 1000)
  return new Response(payload.body, {
    status: payload.status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': forEdgeCache && remaining > 0 ? 'public, max-age=' + remaining : 'no-store',
      ...(forEdgeCache ? { 'X-ReviewDB-Expires-At': String(payload.expiresAt) } : {}),
      ...(payload.retryAfter ? { 'Retry-After': payload.retryAfter } : {}),
    },
  })
}

function failure(status: number, retryAfter?: string): Payload {
  return { status, body: JSON.stringify({ error: 'Public data unavailable' }), expiresAt: 0, retryAfter }
}

function normalizeRetryAfter(response: Response): string {
  const seconds = Number(response.headers.get('retry-after'))
  if (Number.isFinite(seconds) && seconds > 0) return String(Math.ceil(seconds))
  const reset = Number(response.headers.get('x-ratelimit-reset'))
  if (Number.isFinite(reset) && reset * 1000 > Date.now()) {
    return String(Math.max(1, Math.ceil((reset * 1000 - Date.now()) / 1000)))
  }
  return '2'
}

function validProfile(value: unknown, id: string): boolean {
  if (!value || typeof value !== 'object') return false
  const user = value as Record<string, unknown>
  return user.discordID === id && typeof user.username === 'string' && typeof user.profilePhoto === 'string'
    && Array.isArray(user.badges) && typeof user.type === 'number' && typeof user.optedOut === 'boolean'
}

function validLeaderboard(value: unknown): boolean {
  return Array.isArray(value) && value.every((entry) => entry && typeof entry.discord_id === 'string'
    && typeof entry.username === 'string' && typeof entry.avatar_url === 'string' && typeof entry.review_count === 'number')
}

/** Only the anonymous public leaderboard and individual public profiles are cached.
 * Never forward caller headers, cookies, credentials or arbitrary upstream URLs. */
export async function getPublicData(request: Request, discordID?: string): Promise<Response> {
  if (discordID !== undefined && !/^\d{17,20}$/.test(discordID)) {
    return responseFor(failure(400))
  }
  const path = discordID ? 'users/' + discordID : 'leaderboard'
  const cacheKey = new Request(new URL('/__reviewdb_data_cache/v1/' + path, request.url), { method: 'GET' })

  const payload = await localCache.get(cacheKey.url, async () => {
    const cache = edgeCache()
    if (cache) {
      try {
        const hit = await cache.match(cacheKey)
        if (hit) {
          const expiresAt = Number(hit.headers.get('X-ReviewDB-Expires-At'))
          if (expiresAt > Date.now()) {
            return { value: { status: hit.status, body: await hit.text(), expiresAt }, ttlMs: expiresAt - Date.now() }
          }
        }
      } catch { /* Cache unavailability should not block the data request. */ }
    }

    let value: Payload
    try {
      const response = await fetch(API_BASE_URL + '/api/reviewdb/' + path, {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
        credentials: 'omit',
        signal: AbortSignal.timeout(8000),
      })
      if (discordID && response.status === 404) {
        value = {
          status: 404,
          body: JSON.stringify({ error: 'User not found' }),
          expiresAt: Date.now() + MISSING_PROFILE_TTL_SECONDS * 1000,
        }
      } else if (response.status === 429) {
        value = failure(429, normalizeRetryAfter(response))
      } else if (!response.ok) {
        value = failure(502)
      } else {
        const body: unknown = await response.json()
        if (!(discordID ? validProfile(body, discordID) : validLeaderboard(body))) {
          value = failure(502)
        } else {
          value = {
            status: 200,
            body: JSON.stringify(body),
            expiresAt: Date.now() + (discordID ? PROFILE_TTL_SECONDS : LEADERBOARD_TTL_SECONDS) * 1000,
          }
        }
      }
    } catch {
      value = failure(502)
    }
    if (cache && value.expiresAt > Date.now()) {
      try { await cache.put(cacheKey, responseFor(value, true)) } catch { /* Keep local cache. */ }
    }
    return { value, ttlMs: Math.max(0, value.expiresAt - Date.now()) }
  })
  return responseFor(payload)
}
