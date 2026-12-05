'use client'
import { ToastContainer } from 'react-toastify'
import { ConfirmProvider } from '@global/components/ConfirmProvider'
import type { JSX } from 'react'

export default function SiteProviders({ children }: { children: React.ReactNode }): JSX.Element {
  return (
    <ConfirmProvider>
      {children}
      <ToastContainer />
    </ConfirmProvider>
  )
}
