'use client'

import React from 'react'
import { usePathname } from 'next/navigation'
import TopBar from '@global/components/TopBar'
import BottomBar from '@global/components/BottomBar'

export default function LayoutWrapper({ children }: { children: React.ReactNode }): JSX.Element {
  const pathname = usePathname()
  const isWidget = pathname.startsWith('/widget')
  const isReviewProfile = pathname.startsWith('/users/') || pathname === '/dashboard/me'

  if (isWidget) {
    return (
      <div className='fixed inset-0 bg-[#313338] text-slate-100 overflow-hidden w-full h-full flex flex-col p-0 m-0 select-none'>
        {children}
      </div>
    )
  }

  return (
    <div className='flex flex-col h-full'>
      <TopBar />

      <main id='root' className='flex-1 min-h-0 overflow-y-auto scrollbarStyle'>
        <div className={`flex flex-col min-h-full w-full mx-auto px-4 sm:px-6 py-4 sm:py-6 ${isReviewProfile ? 'max-w-none' : 'max-w-7xl'}`}>
          {children}
        </div>
      </main>

      <BottomBar />
    </div>
  )
}
