'use client'

import React, { type JSX } from 'react'
import { usePathname } from 'next/navigation'
import ConfirmationModal from '@global/components/ConfirmationModal'
import { Dialog } from '@global/components/Dialog'

export interface ConfirmOptions {
  title: string
  message: React.ReactNode
  confirmText?: string
}

type Confirm = (_options: ConfirmOptions) => Promise<boolean>

interface PendingConfirm extends ConfirmOptions {
  resolve: (_confirmed: boolean) => void
}

// Fallback outside the provider
const ConfirmContext = React.createContext<Confirm>(async ({ title, message }) =>
  window.confirm(typeof message === 'string' ? message : title),
)

// Resolves false on cancel, Escape, backdrop click, replacement or unmount
export function ConfirmProvider({ children }: { children: React.ReactNode }): JSX.Element {
  const pendingRef = React.useRef<PendingConfirm | null>(null)
  const [pending, setPending] = React.useState<PendingConfirm | null>(null)

  const settle = React.useCallback((confirmed: boolean): void => {
    const current = pendingRef.current
    pendingRef.current = null
    setPending(null)
    current?.resolve(confirmed)
  }, [])

  const confirm = React.useCallback<Confirm>(
    (options) =>
      new Promise<boolean>((resolve) => {
        pendingRef.current?.resolve(false)
        const next = { ...options, resolve }
        pendingRef.current = next
        setPending(next)
      }),
    [],
  )

  React.useEffect(() => () => pendingRef.current?.resolve(false), [])

  // Cancel an open confirm when navigating away
  const pathname = usePathname()
  React.useEffect(() => {
    if (pendingRef.current) settle(false)
  }, [pathname, settle])

  const cancel = React.useCallback(() => settle(false), [settle])

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Dialog
        isOpen={pending !== null}
        onClose={cancel}
        content={
          pending && (
            <ConfirmationModal
              title={pending.title}
              message={pending.message}
              submitText={pending.confirmText}
              onConfirm={() => settle(true)}
              onCancel={cancel}
            />
          )
        }
      />
    </ConfirmContext.Provider>
  )
}

export function useConfirm(): Confirm {
  return React.useContext(ConfirmContext)
}
