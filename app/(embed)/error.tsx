'use client'

import React, { type JSX } from 'react'
import { useRouter } from 'next/navigation'

export default function EmbedError({ error, reset }: { error: Error; reset: () => void }): JSX.Element {
  const router = useRouter()
  // Refetches server data too, so a failed API call is retried
  const retry = (): void =>
    React.startTransition(() => {
      router.refresh()
      reset()
    })

  React.useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className='flex-1 flex flex-col items-center justify-center gap-2 text-center p-6 text-xs text-slate-400 font-normal'>
      Reviews couldn&apos;t load.
      <button onClick={retry} className='text-blurple hover:underline'>
        Try again
      </button>
    </div>
  )
}
