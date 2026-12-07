import Link from 'next/link'
import type { JSX } from 'react'

export default function NotFoundContent(): JSX.Element {
  return (
    <div className='flex-1 flex flex-col items-center justify-center gap-3 py-16 text-center'>
      <h1 className='text-3xl font-bold text-white'>Page not found</h1>
      <p className='text-slate-400 font-normal'>This page or user doesn&apos;t exist.</p>
      <Link href='/' className='button mt-2'>
        Back home
      </Link>
    </div>
  )
}
