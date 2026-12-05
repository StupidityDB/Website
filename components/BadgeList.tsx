import Image from 'next/image'
import { Badge } from '@global/functions/interface'
import { safeExternalUrl } from '@global/functions/urlUtils'
import type { JSX } from 'react'

interface BadgeListProps {
  badges?: Badge[] | null
  size: number
  max?: number
  className?: string
}

export default function BadgeList({ badges, size, max, className = '' }: BadgeListProps): JSX.Element | null {
  if (!badges || badges.length === 0) return null
  const shown = max ? badges.slice(0, max) : badges

  return (
    <span className={`flex items-center ${className}`}>
      {shown.map((badge, idx) => {
        const href = safeExternalUrl(badge.redirectURL)
        const title = badge.description || badge.name
        const icon = (
          <Image src={badge.icon} alt={badge.name || 'Badge'} width={size} height={size} className='object-contain' />
        )

        return href ? (
          <a
            key={badge.icon + idx}
            href={href}
            target='_blank'
            rel='noopener noreferrer'
            title={title}
            className='flex items-center flex-shrink-0 hover:scale-110 transition-transform'
          >
            {icon}
          </a>
        ) : (
          <span key={badge.icon + idx} title={title} className='flex items-center flex-shrink-0'>
            {icon}
          </span>
        )
      })}
    </span>
  )
}
