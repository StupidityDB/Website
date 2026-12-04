'use client'

import Settings from '@global/app/dashboard/settings/Settings'
import LoginFields from '@global/app/dashboard/LoginFields'
import { useToken } from '@global/functions/session'

export default function Page(): JSX.Element {
  return useToken() ? <Settings /> : <LoginFields />
}
