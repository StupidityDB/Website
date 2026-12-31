import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PublicCache } from '../functions/publicCache'
import { getLeaderboard, getUserInfoByID } from '../functions/RDBAPI'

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

test('public browser reads use the real anonymous ReviewDB API, coalesce and retry failures', async t => {
  const id = '123456789012345678'
  const absent = '123456789012345679'
  const error = '123456789012345680'
  const profile = { discordID: id, username: 'cached-profile', profilePhoto: '', badges: [], type: 0, optedOut: false }
  const leaderboard = [{ discord_id: id, username: 'cached-profile', avatar_url: '', review_count: 12 }]
  const requests = new Map<string, number>()
  const originalFetch = globalThis.fetch
  t.after(() => { globalThis.fetch = originalFetch })
  globalThis.fetch = async (input, init) => {
    const url = String(input)
    const key = url.split('/').pop()!
    requests.set(key, (requests.get(key) || 0) + 1)
    assert.match(url, /^https:\/\/manti\.vendicated\.dev\/api\/reviewdb\/(leaderboard|users\/\d{17,20})$/)
    assert.equal(init?.credentials, 'omit')
    assert.equal(init?.cache, 'no-store')
    if (key === 'leaderboard') return Response.json(leaderboard)
    if (key === absent) return new Response('', { status: 404 })
    if (key === error && requests.get(key) === 1) return new Response('', { status: 502 })
    return Response.json({ ...profile, discordID: key })
  }
  assert.deepEqual(await Promise.all([getLeaderboard(), getLeaderboard()]), [leaderboard, leaderboard])
  assert.equal(requests.get('leaderboard'), 1)
  assert.deepEqual(await Promise.all([getUserInfoByID({ discordID: id }), getUserInfoByID({ discordID: id })]), [profile, profile])
  assert.equal(requests.get(id), 1)
  assert.equal(await getUserInfoByID({ discordID: absent }), null)
  assert.equal(await getUserInfoByID({ discordID: absent }), null)
  assert.equal(requests.get(absent), 1)
  assert.equal(await getUserInfoByID({ discordID: error }), null)
  assert.equal((await getUserInfoByID({ discordID: error }))?.discordID, error)
  assert.equal(requests.get(error), 2)
})
