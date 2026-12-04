'use client'

import React from 'react'
import ReactDOM from 'react-dom'

interface DialogProps {
  content: React.ReactNode
  isOpen: boolean
  onClose: () => void
}

// Open dialogs, topmost last. Only the topmost handles Escape.
const openDialogs: symbol[] = []

// The page scrolls inside main#root, not body
function setScrollLocked(locked: boolean): void {
  const root = document.getElementById('root')
  if (root) root.style.overflow = locked ? 'hidden' : ''
}

export const Dialog: React.FC<DialogProps> = ({ content, isOpen, onClose }) => {
  const backdropRef = React.useRef<HTMLDivElement>(null)
  const panelRef = React.useRef<HTMLDivElement>(null)
  const onCloseRef = React.useRef(onClose)
  onCloseRef.current = onClose

  React.useEffect(() => {
    if (!isOpen) return

    const id = Symbol('dialog')
    const previouslyFocused = document.activeElement as HTMLElement | null
    openDialogs.push(id)
    setScrollLocked(true)
    panelRef.current?.focus()

    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape' && openDialogs[openDialogs.length - 1] === id) onCloseRef.current()
    }
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      openDialogs.splice(openDialogs.indexOf(id), 1)
      if (openDialogs.length === 0) setScrollLocked(false)
      previouslyFocused?.focus?.()
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleOutsideClick = (e: React.MouseEvent): void => {
    if (e.target === backdropRef.current) onCloseRef.current()
  }

  return ReactDOM.createPortal(
    <div
      ref={backdropRef}
      onClick={handleOutsideClick}
      className='fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in'
    >
      <div
        ref={panelRef}
        role='dialog'
        aria-modal='true'
        tabIndex={-1}
        className='card rounded-2xl p-5 sm:p-6 text-slate-100 w-full max-w-lg max-h-[85dvh] overflow-y-auto scrollbarStyle animate-dialog-in outline-none'
      >
        {content}
      </div>
    </div>,
    document.body,
  )
}

export function useDialog(): {
  isOpen: boolean
  content: React.ReactNode
  openDialog: (_content: React.ReactNode) => void
  closeDialog: () => void
} {
  const [isOpen, setIsOpen] = React.useState(false)
  const [content, setContent] = React.useState<React.ReactNode>(null)

  const openDialog = React.useCallback((next: React.ReactNode): void => {
    setContent(next)
    setIsOpen(true)
  }, [])
  const closeDialog = React.useCallback((): void => setIsOpen(false), [])

  return { isOpen, content, openDialog, closeDialog }
}
