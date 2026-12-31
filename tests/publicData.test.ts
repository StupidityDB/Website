import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PublicCache } from '../functions/publicCache'
import { getPublicData } from '../functions/publicDataProxy'

test('cache shares in-flight requests and expires successful results', async () => {
  let now = 1000
  const cache = new PublicCache<number>(2, () => now)
  let requests = 0
  const load = async (): Promise<{ value: number; ttlMs: number }> => ({ value: ++requests, ttlMs: 100 })
  assert.deepEqual(await Promise.all([cache.get('id', load), cache.get('id', load)]), [1, 1])
  assert.equal(await cache.get('id', load), 1)
  now += 100
  assert.equal(await cache.get('id', load), 2)
  assert.equal(requests, 2)
})

test('cache evicts least-recently-used entries and retains no failed request', async () => {
  const cache = new PublicCache<number>(2)
  let requests = 0
  const load = async (): Promise<{ value: number; ttlMs: number }> => ({ value: ++requests, ttlMs: 1000 })
  await cache.get('a', load)
  await cache.get('b', load)
  await cache.get('a', load)
  await cache.get('c', load)
  assert.equal(await cache.get('a', load), 1)
  assert.equal(await cache.get('b', load), 4)
  await assert.rejects(cache.get('e', async () => { throw new Error('transient') }))
  assert.equal(await cache.get('e', load), 5)
})

test('short negative caching and zero TTL responses', async () => {
  let now = 10
  const cache = new PublicCache<null>(100, () => now)
  let requests = 0
  const load = async (): Promise<{ value: null; ttlMs: number }> => {
    requests++
    return { value: null, ttlMs: 20 }
  }
  assert.equal(await cache.get('missing', load), null)
  assert.equal(await cache.get('missing', load), null)
  assert.equal(requests, 1)
  now += 20
  assert.equal(await cache.get('missing', load), null)
  assert.equal(requests, 2)
  const noCache = async (): Promise<{ value: null; ttlMs: number }> => {
    requests++
    return { value: null, ttlMs: 0 }
  }
  await cache.get('temporary-error', noCache)
  await cache.get('temporary-error', noCache)
  assert.equal(requests, 4)
})

test('proxy validates identity, deduplicates, caches anonymous profiles and honors missing/rate-limit responses', async t => {
  const id = '123456789012345678'
  const missing = '123456789012345679'
  const rateLimited = '123456789012345680'
  const malformed = '123456789012345681'
  const requests = new Map<string, number>()
  const profile = { discordID: id, username: 'cached-profile', profilePhoto: '', badges: [], type: 0, optedOut: false }
  const leaderboard = [{ discord_id: id, username: 'cached-profile', avatar_url: '', review_count: 12 }]
  const originalFetch = globalThis.fetch
  t.after(() => { globalThis.fetch = originalFetch })
  globalThis.fetch = async (input, init) => {
    const url = String(input)
    const key = url.split('/').pop()!
    requests.set(key, (requests.get(key) || 0) + 1)
    assert.equal(init?.credentials, 'omit')
    assert.equal(init?.cache, 'no-store')
    assert.deepEqual(init?.headers, { Accept: 'application/json' })
    assert.match(url, /^https:\/\/manti\.vendicated\.dev\/api\/reviewdb\/(leaderboard|users\/\d{17,20})$/)
    if (key === missing) return new Response('', { status: 404 })
    if (key === rateLimited && requests.get(key) === 1) return new Response('', { status: 429, headers: { 'Retry-After': '3' } })
    if (key === malformed) return Response.json({ discordID: 'different-user' })
    if (key === 'leaderboard') return Response.json(leaderboard)
    return Response.json({ ...profile, discordID: key })
  }
  const request = new Request('https://cache-test.invalid/api/public', {
    headers: { Cookie: 'private-cookie', Authorization: 'private-token' },
  })
  assert.equal((await getPublicData(request, '../reviews')).status, 400)
  const [first, second] = await Promise.all([getPublicData(request, id), getPublicData(request, id)])
  assert.deepEqual(await first.json(), profile)
  assert.deepEqual(await second.json(), profile)
  assert.equal(first.headers.get('Cache-Control'), 'no-store')
  assert.equal(requests.get(id), 1)
  assert.deepEqual(await (await getPublicData(request, id)).json(), profile)
  assert.equal(requests.get(id), 1)
  assert.deepEqual(await (await getPublicData(request)).json(), leaderboard)
  assert.deepEqual(await (await getPublicData(request)).json(), leaderboard)
  assert.equal(requests.get('leaderboard'), 1)

  assert.equal((await getPublicData(request, missing)).status, 404)
  assert.equal((await getPublicData(request, missing)).status, 404)
  assert.equal(requests.get(missing), 1)
  const limited = await getPublicData(request, rateLimited)
  assert.equal(limited.status, 429)
  assert.equal(limited.headers.get('Retry-After'), '3')
  assert.equal((await getPublicData(request, rateLimited)).status, 200)
  assert.equal(requests.get(rateLimited), 2)
  assert.equal((await getPublicData(request, malformed)).status, 502)
  assert.equal((await getPublicData(request, malformed)).status, 502)
  assert.equal(requests.get(malformed), 2)
})

test('edge cache hit reuses an existing anonymous response and preserves its lifetime', async t => {
  const id = '123456789012345685'
  const profile = { discordID: id, username: 'edge hit', profilePhoto: '', badges: [], type: 0, optedOut: false }
  const originalCaches = Object.getOwnPropertyDescriptor(globalThis, 'caches')
  const originalFetch = globalThis.fetch
  t.after(() => {
    if (originalCaches) Object.defineProperty(globalThis, 'caches', originalCaches)
    else Reflect.deleteProperty(globalThis, 'caches')
    globalThis.fetch = originalFetch
  })
  let matches = 0
  Object.defineProperty(globalThis, 'caches', {
    configurable: true,
    value: {
      default: {
        match: async (request: Request): Promise<Response> => {
          matches++
          assert.equal(request.url, 'https://edge-cache-test.invalid/__reviewdb_data_cache/v1/users/' + id)
          assert.equal(request.headers.get('authorization'), null)
          return Response.json(profile, { headers: { 'X-ReviewDB-Expires-At': String(Date.now() + 30_000) } })
        },
      },
    },
  })
  let requests = 0
  globalThis.fetch = async () => {
    requests++
    return new Response('', { status: 500 })
  }
  const request = new Request('https://edge-cache-test.invalid/api/public')
  assert.deepEqual(await (await getPublicData(request, id)).json(), profile)
  assert.deepEqual(await (await getPublicData(request, id)).json(), profile)
  assert.equal(matches, 1)
  assert.equal(requests, 0)
})
