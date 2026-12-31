export interface CacheValue<T> {
  value: T
  ttlMs: number
}

/** Bounded read-through cache. Failed requests are never retained. */
export class PublicCache<T> {
  private entries = new Map<string, { value: T; expiresAt: number }>()
  private pending = new Map<string, Promise<T>>()

  private maxEntries: number
  private now: () => number

  constructor(maxEntries: number, now: () => number = Date.now) {
    this.maxEntries = maxEntries
    this.now = now
  }

  get(key: string, load: () => Promise<CacheValue<T>>): Promise<T> {
    const entry = this.entries.get(key)
    if (entry && entry.expiresAt > this.now()) {
      this.entries.delete(key)
      this.entries.set(key, entry)
      return Promise.resolve(entry.value)
    }
    this.entries.delete(key)

    const active = this.pending.get(key)
    if (active) return active

    const request = Promise.resolve().then(load).then(({ value, ttlMs }) => {
      if (ttlMs > 0) {
        this.entries.set(key, { value, expiresAt: this.now() + ttlMs })
        while (this.entries.size > this.maxEntries) {
          const oldest = this.entries.keys().next().value
          if (oldest === undefined) break
          this.entries.delete(oldest)
        }
      }
      return value
    }).finally(() => {
      this.pending.delete(key)
    })
    this.pending.set(key, request)
    return request
  }
}
