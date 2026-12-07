import type { Metadata } from 'next'
import type { JSX } from 'react'

export const metadata: Metadata = {
  robots: { index: false },
}

export default function EmbedLayout({ children }: { children: React.ReactNode }): JSX.Element {
  return (
    <div className='fixed inset-0 bg-surface-3 text-slate-100 overflow-hidden w-full h-full flex flex-col p-0 m-0'>
      {children}
    </div>
  )
}
