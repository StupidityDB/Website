'use client'

import Dashboard from '@global/app/dashboard/Dashboard'
import LoginFields from '@global/app/dashboard/LoginFields'
import { useToken } from '@global/functions/session'

export default function Page(): JSX.Element {
  return useToken() ? <Dashboard /> : <LoginFields />
}
