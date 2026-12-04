import React from 'react'
import { MetricsObject } from '@global/functions/interface'

const ANIMATION_MS = 1500
const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3)

// Site totals, counting up from 0 once loaded
export function useMetrics(): { reviews: number; users: number } {
  const [counts, setCounts] = React.useState({ reviews: 0, users: 0 })

  React.useEffect(() => {
    let frame = 0
    let cancelled = false

    async function load(): Promise<void> {
      try {
        const res = await fetch('/api/metrics')
        if (!res.ok) return
        const { totalReviews, totalUsers }: MetricsObject = await res.json()
        if (cancelled) return

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          setCounts({ reviews: totalReviews, users: totalUsers })
          return
        }

        const start = performance.now()
        const step = (now: number): void => {
          const progress = Math.min((now - start) / ANIMATION_MS, 1)
          const eased = easeOutCubic(progress)
          setCounts({ reviews: Math.round(totalReviews * eased), users: Math.round(totalUsers * eased) })
          if (progress < 1) frame = requestAnimationFrame(step)
        }
        frame = requestAnimationFrame(step)
      } catch (err) {
        console.error(err)
      }
    }

    load()
    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
    }
  }, [])

  return counts
}
