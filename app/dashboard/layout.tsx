'use client'

import LoadingSkeleton from '@global/app/LoadingSkeleton'
import LoginFields from '@global/app/dashboard/LoginFields'
import { useToken } from '@global/functions/session'
import { useHydrated } from '@global/functions/useHydrated'

export default function DashboardLayout({ children }: { children: React.ReactNode }): JSX.Element {
  const hydrated = useHydrated()
  const token = useToken()

  // Avoid flashing the login screen before cookies are readable
  if (!hydrated) return <LoadingSkeleton />
  return token ? <>{children}</> : <LoginFields />
}
