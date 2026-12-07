import Image from 'next/image'
import { DEFAULT_AVATAR } from '@global/functions/constants'
import type { JSX } from 'react'

interface AvatarProps {
  src?: string | null
  alt: string
  size: number
  className?: string
}

export default function Avatar({ src, alt, size, className = '' }: AvatarProps): JSX.Element {
  return (
    <span
      className={`relative block flex-shrink-0 rounded-full overflow-hidden ${className}`}
      style={{ width: size, height: size }}
    >
      <Image
        src={src || DEFAULT_AVATAR}
        alt={alt}
        fill
        sizes={`${size}px`}
        className='object-cover'
        draggable={false}
      />
    </span>
  )
}
