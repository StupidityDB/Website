import { useSyncExternalStore } from 'react'

const subscribe = (): (() => void) => () => {}

// False on the server and during hydration
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
}
