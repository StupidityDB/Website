'use client'
import LoadingSkeleton from '@global/components/LoadingSkeleton'
import LoginFields from '@global/components/dashboard/LoginFields'
import { useToken } from '@global/functions/session'
import { useHydrated } from '@global/functions/useHydrated'
import type { JSX } from 'react'

export default function DashboardLayout({ children }: { children: React.ReactNode }): JSX.Element {
  const hydrated = useHydrated()
  const token = useToken()

  // Avoid flashing the login screen before cookies are readable
  if (!hydrated) return <LoadingSkeleton />
  return token ? <>{children}</> : <LoginFields />
}
