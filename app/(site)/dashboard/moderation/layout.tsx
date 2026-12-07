'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { UserType } from '@global/functions/constants'
import { useCurrentUser } from '@global/functions/session'
import type { JSX } from 'react'

export default function ModerationLayout({ children }: { children: React.ReactNode }): JSX.Element {
  const pathname = usePathname()
  const isAdmin = useCurrentUser()?.type === UserType.Admin

  if (!isAdmin) return <p className='p-8 text-slate-300'>This page is only available to ReviewDB administrators.</p>

  return (
    <div className='flex-1 flex flex-col w-full max-w-5xl mx-auto'>
      {pathname !== '/dashboard/moderation' && (
        <Link href='/dashboard/moderation' className='link text-sm self-start mb-4'>
          Moderation home
        </Link>
      )}
      {children}
    </div>
  )
}
