import React from 'react'

// Runs one task at a time. The ref blocks repeats before the busy state re-renders.
export function useBusy(): [boolean, (_task: () => Promise<void>) => Promise<void>] {
  const running = React.useRef(false)
  const [busy, setBusy] = React.useState(false)
  const run = React.useCallback(async (task: () => Promise<void>): Promise<void> => {
    if (running.current) return
    running.current = true
    setBusy(true)
    try {
      await task()
    } finally {
      running.current = false
      setBusy(false)
    }
  }, [])
  return [busy, run]
}
