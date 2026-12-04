'use client'

import View from '@global/app/dashboard/me/View'
import LoginFields from '@global/app/dashboard/LoginFields'
import { useToken } from '@global/functions/session'

export default function Page(): JSX.Element {
  return useToken() ? <View /> : <LoginFields />
}
