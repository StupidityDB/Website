'use client'

import React, { type JSX } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useToken } from '@global/functions/session'
import { oauthGithub } from '@global/functions/RDBAPI'
import NoSSR from '@global/components/NoSSR'

function GithubAuth(): JSX.Element {
  const router = useRouter()
  const token = useToken()
  const code = useSearchParams().get('code') || ''
  const [state, setState] = React.useState('Linking...')
  // The OAuth code is single-use
  const started = React.useRef(false)

  React.useEffect(() => {
    if (!token || !code || started.current) return
    started.current = true

    let redirectTimer: ReturnType<typeof setTimeout> | undefined
    oauthGithub({ token, code }).then((res) => {
      if (res.success) {
        setState('Linked successfully, redirecting...')
        redirectTimer = setTimeout(() => {
          router.replace('/dashboard/settings')
        }, 1000)
      } else {
        setState(res.message || 'Error linking GitHub account')
        redirectTimer = setTimeout(() => {
          router.replace('/dashboard')
        }, 3000)
      }
    })
    return () => clearTimeout(redirectTimer)
  }, [token, code, router])

  return (
    <div className='flex-1 flex justify-center items-center py-12'>
      {!token ? 'You must be logged in to link your GitHub account' : !code ? 'Code not found' : state}
    </div>
  )
}

const StaticGithubAuth = (): JSX.Element => (
  <NoSSR>
    <GithubAuth />
  </NoSSR>
)

export default StaticGithubAuth
