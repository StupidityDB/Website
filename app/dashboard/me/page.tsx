'use client'

import React from 'react'
import LoginFields from '@global/app/dashboard/LoginFields'
import ReviewProfile from '@global/components/ReviewProfile'
import { getCookieItem } from '@global/functions/cookieUtils'
import { getRdbUser } from '@global/functions/RDBAPI'
import { GetUser } from '@global/functions/interface'

export default function MyProfile(): JSX.Element {
  const [user, setUser] = React.useState<GetUser | null>(null)
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    let active = true
    const token = getCookieItem({ key: 'rdbToken', defaultValue: null })
    if (!token) {
      setLoading(false)
      return
    }
    getRdbUser({ token }).then(account => {
      if (active && account?.discordID) setUser(account)
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  if (loading) return <p className='py-16 text-center text-slate-400' role='status'>Loading your profile…</p>
  if (!user) return <LoginFields />
  return <ReviewProfile key={user.discordID} discordID={user.discordID} viewer={user} ownView />
}
