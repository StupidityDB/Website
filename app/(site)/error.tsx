'use client'

import React, { type JSX } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function SiteError({ error, reset }: { error: Error; reset: () => void }): JSX.Element {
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
    <div className='flex-1 flex flex-col items-center justify-center gap-3 py-16 text-center'>
      <h1 className='text-3xl font-bold text-white'>Something went wrong</h1>
      <p className='text-slate-400 font-normal'>This page couldn&apos;t load. Try again in a moment.</p>
      <div className='flex flex-wrap justify-center gap-2 mt-2'>
        <button onClick={retry} className='button'>
          Try again
        </button>
        <Link href='/' className='button-secondary'>
          Back home
        </Link>
      </div>
    </div>
  )
}
