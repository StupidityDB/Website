'use client'

import React, { type JSX } from 'react'
import DiscordLoginButton from '@global/components/DiscordLoginButton'

const LoginFields: React.FC = (): JSX.Element => {
  return (
    <div className='flex-1 flex flex-col justify-center items-center gap-6 py-12 text-center'>
      <h1 className='text-4xl sm:text-5xl font-bold text-white'>ReviewDB</h1>
      <p className='text-slate-400 text-center max-w-sm font-normal text-base leading-relaxed'>
        Leave reviews on Discord profiles and let everyone see them! To manage reviews and start posting, log in with
        your Discord account.
      </p>
      <DiscordLoginButton className='px-7 py-3 text-base' iconSize={24} />
    </div>
  )
}

export default LoginFields
