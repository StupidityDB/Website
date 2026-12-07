'use client'

import { getRdbUser } from '@global/functions/RDBAPI'
import { clearSession, refreshSession, useCurrentUser, useToken } from '@global/functions/session'
import { IoSettingsOutline } from 'react-icons/io5'
import { HiMenu, HiX } from 'react-icons/hi'
import { FaUser, FaGavel, FaSignOutAlt } from 'react-icons/fa'

import Image from 'next/image'
import Link from 'next/link'
import React, { type JSX } from 'react'
import { usePathname } from 'next/navigation'
import { UserType } from '@global/functions/constants'
import Avatar from '@global/components/Avatar'
import DiscordLoginButton from '@global/components/DiscordLoginButton'

const navLinks = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/download', label: 'Download' },
  { href: '/leaderboard', label: 'Leaderboard' },
  // A redirect to Discord, so a plain link rather than a prefetched route
  { href: '/discord', label: 'Discord', external: true },
]

const TopBar: React.FC = (): JSX.Element => {
  const pathname = usePathname()
  const token = useToken()
  const storedUser = useCurrentUser()
  const [tokenRejected, setTokenRejected] = React.useState(false)
  const [dropdownVisible, setDropdownVisible] = React.useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)

  const dropdownRef = React.useRef<HTMLDivElement>(null)

  // On failure show logged out, but keep cookies so a network blip doesn't log anyone out
  React.useEffect(() => {
    if (!token) return
    let cancelled = false
    getRdbUser({ token }).then((fresh) => {
      if (cancelled) return
      if (fresh) refreshSession(token, fresh)
      else setTokenRejected(true)
    })
    return () => {
      cancelled = true
    }
  }, [token])

  const user = token && !tokenRejected ? storedUser : null

  // Close menus on navigation
  React.useEffect(() => {
    setDropdownVisible(false)
    setMobileMenuOpen(false)
  }, [pathname])

  // Hide dropdown when clicking outside of it (ref wraps trigger + menu)
  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent): void => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownVisible(false)
      }
    }

    const handleEscape = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setDropdownVisible(false)
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  const handleLogout = (): void => {
    clearSession()
    location.reload()
  }

  const getUserRole = (type: number): JSX.Element => {
    switch (type) {
      case UserType.Banned:
        return <span className='text-red-500'>Banned</span>
      case UserType.User:
        return <span className='text-slate-400'>User</span>
      case UserType.Admin:
        return <span className='text-sky-400'>Admin</span>
      case UserType.Moderator:
        return <span className='text-sky-300'>Moderator</span>
      default:
        return <span className='text-slate-400'>Unknown</span>
    }
  }

  // Dashboard stays unlit on moderation pages, which have their own link
  const isActive = (href: string): boolean =>
    pathname === href ||
    (pathname.startsWith(`${href}/`) && !(href === '/dashboard' && pathname.startsWith('/dashboard/moderation')))

  const canModerate = user?.type === UserType.Admin

  return (
    <header className='flex-shrink-0 z-40 border-b border-white/5 bg-surface-1/85 backdrop-blur-md'>
      <div className='max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-3'>
        {/* Brand */}
        <Link href='/' className='flex items-center gap-2.5 flex-shrink-0 group'>
          <Image src='/logo.png' alt='ReviewDB Logo' width={36} height={36} className='rounded-lg' draggable='false' />
          <span className='text-lg font-bold text-white tracking-tight group-hover:text-slate-200 transition-colors'>
            ReviewDB
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav className='hidden md:flex items-center gap-1 ml-4'>
          {navLinks.map(({ href, label, external }) =>
            external ? (
              <a key={href} href={href} className='navLink'>
                {label}
              </a>
            ) : (
              <Link
                key={href}
                href={href}
                aria-current={isActive(href) ? 'page' : undefined}
                className={`navLink ${isActive(href) ? 'navLinkActive' : ''}`}
              >
                {label}
              </Link>
            ),
          )}
          {canModerate && (
            <Link
              href='/dashboard/moderation'
              className={`navLink ${isActive('/dashboard/moderation') ? 'navLinkActive' : ''}`}
              aria-current={isActive('/dashboard/moderation') ? 'page' : undefined}
            >
              Moderation
            </Link>
          )}
        </nav>

        {/* Right side: profile / login */}
        <div className='flex items-center gap-2 ml-auto'>
          {user ? (
            <div className='relative' ref={dropdownRef}>
              <button
                onClick={() => setDropdownVisible((v) => !v)}
                aria-haspopup='menu'
                aria-expanded={dropdownVisible}
                aria-label='Account menu'
                className='flex items-center gap-2.5 pl-3 pr-2 py-1.5 rounded-lg hover:bg-white/5 transition-colors'
              >
                <div className='hidden sm:flex flex-col text-right leading-tight'>
                  <span className='text-sm font-semibold text-slate-100'>{user.username || 'username'}</span>
                  <span className='text-xs font-normal'>{getUserRole(user.type)}</span>
                </div>
                <Avatar src={user.profilePhoto} alt='User Avatar' size={36} />
              </button>

              {dropdownVisible && (
                <div className='absolute right-0 mt-2 w-52 card p-1.5 z-50 animate-dialog-in'>
                  <Link
                    href='/dashboard/me'
                    className='flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-white/5 hover:text-white transition-colors'
                  >
                    <FaUser size={13} className='text-slate-400' />
                    My Profile
                  </Link>
                  <Link
                    href='/dashboard/settings'
                    className='flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-white/5 hover:text-white transition-colors'
                  >
                    <IoSettingsOutline size={14} className='text-slate-400' />
                    Settings
                  </Link>
                  <Link
                    href='/dashboard/appeal'
                    className='flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-white/5 hover:text-white transition-colors'
                  >
                    <FaGavel size={13} className='text-slate-400' />
                    Appeal Ban
                  </Link>
                  {canModerate && (
                    <Link
                      href='/dashboard/moderation'
                      className='flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-white/5 hover:text-white transition-colors'
                    >
                      <FaGavel size={13} className='text-slate-400' />
                      Moderation
                    </Link>
                  )}
                  <div className='h-px bg-white/5 my-1.5 mx-2' />
                  <button
                    className='flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors'
                    onClick={handleLogout}
                  >
                    <FaSignOutAlt size={13} />
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className='flex items-center gap-3 select-none'>
              <span className='hidden lg:block text-slate-400 text-xs font-normal italic font-sans-italic'>
                No brain wrinkles?
              </span>
              <DiscordLoginButton label='Login' className='text-sm' />
            </div>
          )}

          {/* Mobile menu toggle */}
          <button
            className='md:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/5 transition-colors'
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <HiX size={22} /> : <HiMenu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile navigation panel */}
      {mobileMenuOpen && (
        <nav className='md:hidden border-t border-white/5 px-4 py-3 flex flex-col gap-1 bg-surface-1/95 backdrop-blur-md animate-fade-in'>
          {navLinks.map(({ href, label, external }) =>
            external ? (
              <a key={href} href={href} className='navLink py-2.5'>
                {label}
              </a>
            ) : (
              <Link
                key={href}
                href={href}
                aria-current={isActive(href) ? 'page' : undefined}
                className={`navLink py-2.5 ${isActive(href) ? 'navLinkActive' : ''}`}
              >
                {label}
              </Link>
            ),
          )}
          {user && (
            <>
              <div className='h-px bg-white/5 my-1' />
              <Link href='/dashboard/me' className='navLink py-2.5'>
                My Profile
              </Link>
              <Link href='/dashboard/settings' className='navLink py-2.5'>
                Settings
              </Link>
              <Link href='/dashboard/appeal' className='navLink py-2.5'>
                Appeal Ban
              </Link>
              {canModerate && (
                <Link href='/dashboard/moderation' className='navLink py-2.5'>
                  Moderation
                </Link>
              )}
            </>
          )}
        </nav>
      )}
    </header>
  )
}

export default TopBar
