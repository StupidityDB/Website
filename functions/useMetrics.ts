import React from 'react'
import { RdbMetrics, MetricsObject } from '@global/functions/interface'

const ANIMATION_MS = 1500
const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3)

export function useMetrics(): RdbMetrics {
  const [rdbMetrics, setRdbMetrics] = React.useState<RdbMetrics>({
    currentReviewCount: 0,
    currentUsersCount: 0,
    currentRequestsCount: 0,
    targetReviewCount: 0,
    targetUsersCount: 0,
    targetRequestsCount: 0,
  })

  React.useEffect(() => {
    let frame = 0
    let cancelled = false

    async function load(): Promise<void> {
      try {
        const res = await fetch('/api/metrics')
        if (!res.ok) return
        const data: MetricsObject = await res.json()
        if (cancelled) return

        const targets = {
          targetReviewCount: parseInt(data.totalReviews, 10) || 0,
          targetUsersCount: parseInt(data.totalUsers, 10) || 0,
          targetRequestsCount: parseInt(data.totalRequests, 10) || 0,
        }
        const final: RdbMetrics = {
          ...targets,
          currentReviewCount: targets.targetReviewCount,
          currentUsersCount: targets.targetUsersCount,
          currentRequestsCount: targets.targetRequestsCount,
        }

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          setRdbMetrics(final)
          return
        }

        const start = performance.now()
        const step = (now: number): void => {
          const progress = Math.min((now - start) / ANIMATION_MS, 1)
          const eased = easeOutCubic(progress)
          setRdbMetrics({
            ...targets,
            currentReviewCount: Math.round(targets.targetReviewCount * eased),
            currentUsersCount: Math.round(targets.targetUsersCount * eased),
            currentRequestsCount: Math.round(targets.targetRequestsCount * eased),
          })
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

  return rdbMetrics
}
