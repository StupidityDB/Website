import Link from 'next/link'
import React, { type JSX } from 'react'
import Avatar from '@global/components/Avatar'
import BadgeList from '@global/components/BadgeList'
import { ReviewType } from '@global/functions/constants'
import ReviewTime from '@global/components/ReviewTime'
import { Review } from '@global/functions/interface'

interface ReviewMessageProps {
  review: Review
  // Widget layout
  compact?: boolean
  footer?: React.ReactNode
  aside?: React.ReactNode
  actions?: React.ReactNode
}

export default function ReviewMessage({
  review,
  compact = false,
  footer,
  aside,
  actions,
}: ReviewMessageProps): JSX.Element {
  const { sender } = review
  const isSystem = review.type === ReviewType.System
  const username = sender?.username || 'Unknown User'
  const profileHref = !compact && !isSystem && sender?.discordID ? `/users/${sender.discordID}` : null

  const avatar = (
    <Avatar
      src={sender?.profilePhoto}
      alt={`${username}'s avatar`}
      size={compact ? 28 : 40}
      className='bg-surface-avatar'
    />
  )
  const nameClass = compact
    ? 'text-xs text-white truncate max-w-[120px] font-semibold'
    : `text-[15px] font-semibold truncate max-w-[180px] sm:max-w-none ${isSystem ? 'text-amber-500' : 'text-slate-100'}`

  return (
    <div
      className={`group relative flex items-start w-full transition-colors ${compact ? 'gap-2.5 px-3 py-1.5 rounded-md hover:bg-surface-hover/30' : 'gap-3 px-3 sm:px-4 py-2.5 rounded-lg hover:bg-surface-hover/60'}`}
    >
      {profileHref ? (
        <Link href={profileHref} className='flex-shrink-0 mt-0.5 rounded-full' tabIndex={-1} aria-hidden>
          {avatar}
        </Link>
      ) : (
        <span className={compact ? 'flex-shrink-0' : 'flex-shrink-0 mt-0.5'}>{avatar}</span>
      )}

      <div className='flex-1 flex flex-col min-w-0'>
        <div className={compact ? 'flex items-center gap-1.5' : 'flex items-center flex-wrap gap-x-2 gap-y-0.5'}>
          {profileHref ? (
            <Link href={profileHref} title={`View ${username}'s profile`} className={`${nameClass} hover:underline`}>
              {username}
            </Link>
          ) : (
            <span className={nameClass}>{username}</span>
          )}

          <BadgeList
            badges={sender?.badges}
            size={compact ? 10 : 16}
            max={compact ? 2 : undefined}
            className={
              compact
                ? 'gap-0.5 bg-surface-1/30 px-1 py-0.5 rounded'
                : 'gap-1.5 bg-surface-1/40 px-1.5 py-0.5 rounded-md'
            }
          />

          <ReviewTime
            timestamp={review.timestamp}
            dateOnly={compact}
            className={`text-slate-400 font-normal select-none ${compact ? 'text-[9px] flex-shrink-0' : 'text-xs'}`}
          />
        </div>

        <p
          className={`text-message break-words font-normal whitespace-pre-wrap mt-0.5 ${compact ? 'text-xs leading-normal' : 'text-[15px] leading-relaxed pr-1'}`}
        >
          {review.comment}
        </p>

        {(footer || actions) && (
          <div className='flex flex-wrap items-center gap-x-2'>
            {footer}
            {actions}
          </div>
        )}
      </div>

      {aside}
    </div>
  )
}

// In-flow on small screens, floats on hover from md up. Position it with md:right-*.
export function ReviewActionBar({
  children,
  className = '',
}: {
  children: React.ReactNode
  className?: string
}): JSX.Element {
  return (
    <div
      className={`flex items-center gap-0.5 w-fit mt-2 md:mt-0 md:absolute md:-top-3 md:z-10 bg-surface-2 border border-white/10 rounded-lg shadow-lg px-1 py-0.5 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100 transition-opacity duration-150 ${className}`}
    >
      {children}
    </div>
  )
}

interface ReviewActionButtonProps {
  label: string
  icon: React.ReactNode
  onClick: () => void
  tone?: 'green' | 'red' | 'orange' | 'white'
  active?: boolean
  disabled?: boolean
}

const toneClasses = {
  green: { active: 'text-green-400', hover: 'hover:text-green-400' },
  red: { active: 'text-red-400', hover: 'hover:text-red-400' },
  orange: { active: 'text-orange-400', hover: 'hover:text-orange-400' },
  white: { active: 'text-white', hover: 'hover:text-white' },
}

export function ReviewActionButton({
  label,
  icon,
  onClick,
  tone = 'white',
  active = false,
  disabled = false,
}: ReviewActionButtonProps): JSX.Element {
  const colors = toneClasses[tone]
  return (
    <button
      type='button'
      title={label}
      aria-label={label}
      aria-pressed={tone === 'green' || tone === 'red' ? active : undefined}
      disabled={disabled}
      onClick={onClick}
      className={`p-1.5 rounded hover:bg-white/10 transition-colors disabled:opacity-50 ${active ? colors.active : `text-slate-300 ${colors.hover}`}`}
    >
      {icon}
    </button>
  )
}
