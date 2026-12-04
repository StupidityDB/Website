'use client'

import { formatReviewTimestamp } from '@global/functions/dateUtils'
import { useHydrated } from '@global/functions/useHydrated'

// Browser-only so times use the viewer's timezone
export default function ReviewTime({
  timestamp,
  dateOnly = false,
  className,
}: {
  timestamp: number
  dateOnly?: boolean
  className?: string
}): JSX.Element {
  const hydrated = useHydrated()
  return <span className={className}>{hydrated ? formatReviewTimestamp(timestamp, { dateOnly }) : ''}</span>
}
