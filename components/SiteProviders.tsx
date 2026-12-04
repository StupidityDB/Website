'use client'

import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import { ConfirmProvider } from '@global/components/ConfirmProvider'

export default function SiteProviders({ children }: { children: React.ReactNode }): JSX.Element {
  return (
    <ConfirmProvider>
      {children}
      <ToastContainer />
    </ConfirmProvider>
  )
}
