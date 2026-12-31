'use client'

export const runtime = 'edge'

import React from 'react'
import { useParams } from 'next/navigation'
import Image from 'next/image'
import { FaChevronLeft, FaChevronRight, FaExternalLinkAlt, FaCommentAlt } from 'react-icons/fa'
import { getReviews, getUserInfoByID, PublicProfile } from '@global/functions/RDBAPI'
import { Review } from '@global/functions/interface'
import DiscordMessage from '@global/components/DiscordMessage'
import '@discord-mana/tokens/primitives.css'
import '@discord-mana/tokens/themes/dark.css'
import '@global/components/reviews.css'
import './widget.css'

const PAGE_SIZE = 50

function WidgetContent({ discordID }: { discordID: string }): JSX.Element {
  const [profile, setProfile] = React.useState<PublicProfile | null>(null)
  const [reviews, setReviews] = React.useState<Review[]>([])
  const [count, setCount] = React.useState<number | null>(null)
  const [page, setPage] = React.useState(1)
  const [hasNextPage, setHasNextPage] = React.useState(false)
  const [optedOut, setOptedOut] = React.useState<boolean | undefined>()
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState(false)
  const [refresh, setRefresh] = React.useState(0)
  const [scale, setScale] = React.useState(1)
  const listRef = React.useRef<HTMLDivElement>(null)
  const username = profile?.username || 'Discord user'
  const disabled = optedOut ?? profile?.optedOut ?? false
  const publicProfile = '/users/' + encodeURIComponent(discordID)
  const totalPages = count === null ? null : (!hasNextPage && !loading && !error ? page : Math.max(page, Math.ceil(count / PAGE_SIZE)))

  React.useEffect(() => {
    const requested = Number(new URLSearchParams(window.location.search).get('scale') ?? 1)
    if (Number.isFinite(requested) && requested > 0) setScale(Math.min(2, Math.max(.75, requested)))
  }, [])

  React.useEffect(() => {
    let active = true
    getUserInfoByID({ discordID }).then(user => { if (active) setProfile(user) })
    return () => { active = false }
  }, [discordID])

  React.useEffect(() => {
    let active = true
    setLoading(true)
    setError(false)
    listRef.current?.scrollTo({ top: 0 })

    getReviews({ discordID, offset: (page - 1) * PAGE_SIZE }).then(result => {
      if (!active) return
      const hidden = result?.hasOptedOut ?? result?.optedOut
      setOptedOut(hidden)
      if (hidden) {
        setReviews([])
        setCount(0)
        setHasNextPage(false)
        return
      }
      if (!result || result.success === false || !Array.isArray(result.reviews)) {
        setError(true)
        setReviews([])
        return
      }

      // The first response contains an artificial system warning. The widget
      // is read-only, so show actual reviews instead of that composer warning.
      const entries = result.reviews.filter(review => review.id !== 0)
      setReviews(entries)
      setCount(result.reviewCount ?? result.review_count ?? null)
      setHasNextPage(result.hasNextPage ?? (entries.length >= PAGE_SIZE))
    }).catch(() => { if (active) setError(true) }).finally(() => { if (active) setLoading(false) })

    return () => { active = false }
  }, [discordID, page, refresh])

  return (
    <section className='theme-darker review-widget' aria-label={`Reviews for ${username}`} style={{ '--widget-scale': scale } as React.CSSProperties}>
      <header className='widget-header'>
        <a className='widget-avatar-link' href={publicProfile} target='_blank' rel='noopener noreferrer' aria-label={`Open ${username}'s profile`}>
          <Image src={profile?.profilePhoto || '/defaultAvatar.png'} alt='' width={40} height={40} className='widget-profile-avatar' onError={e => { if (e.currentTarget.getAttribute('src') !== '/defaultAvatar.png') e.currentTarget.src = '/defaultAvatar.png' }} unoptimized />
        </a>
        <div className='widget-profile'>
          <h1 className='widget-title'><a href={publicProfile} target='_blank' rel='noopener noreferrer'>{username}</a></h1>
          <div className='widget-profile-meta'>
            <span>{disabled ? 'Reviews disabled' : count !== null ? `${count.toLocaleString()} review${count === 1 ? '' : 's'}` : 'Reviews'}</span>
            {profile?.badges?.map((badge, i) => <Image key={badge.icon + i} width={15} height={15} src={badge.icon} alt={badge.name} title={badge.description || badge.name} className='widget-profile-badge' onError={e => { e.currentTarget.style.display = 'none' }} unoptimized />)}
          </div>
        </div>
        <a className='widget-open' href={publicProfile} target='_blank' rel='noopener noreferrer' title='Open full profile in a new tab' aria-label='Open full profile in a new tab'>
          <span>View profile</span><FaExternalLinkAlt aria-hidden='true' />
        </a>
      </header>

      <div ref={listRef} className='widget-list' aria-busy={loading}>
        {loading ? (
          <div className='widget-loading' role='status' aria-label='Loading reviews'>
            {[0, 1, 2, 3].map(index => (
              <div className='widget-skeleton-row' key={index} aria-hidden='true'>
                <div className='widget-skeleton-avatar' /><div className='widget-skeleton-lines'><div /><div /></div>
              </div>
            ))}
          </div>
        ) : disabled ? (
          <div className='widget-empty' role='status'><FaCommentAlt aria-hidden='true' /><strong>Reviews disabled</strong><span>This user has opted out of ReviewDB.</span></div>
        ) : error ? (
          <div className='widget-empty' role='alert'><strong>Couldn&apos;t load reviews</strong><button type='button' className='widget-retry' onClick={() => setRefresh(value => value + 1)}>Try again</button></div>
        ) : reviews.length ? (
          reviews.map(review => <DiscordMessage key={review.id} review={review} readOnly />)
        ) : (
          <div className='widget-empty'><FaCommentAlt aria-hidden='true' /><strong>{page === 1 ? 'No reviews yet' : 'No reviews on this page'}</strong><span>{page === 1 ? 'Visit the profile to leave the first review.' : 'Choose an earlier page.'}</span></div>
        )}
      </div>

      <footer className='widget-footer'>
        <a className='widget-brand' href='/' target='_blank' rel='noopener noreferrer' aria-label='Powered by ReviewDB'>
          <Image src='/logo.png' width={19} height={19} alt='' unoptimized />
          <span>ReviewDB</span>
        </a>
        <nav className='widget-pagination' aria-label='Review pages'>
          <button type='button' disabled={page === 1 || loading} onClick={() => setPage(value => value - 1)} aria-label='Previous page' title='Previous page'><FaChevronLeft aria-hidden='true' /></button>
          <span aria-live='polite' className='widget-page-number'>{page}{totalPages !== null && !disabled ? ` / ${totalPages}` : ''}</span>
          <button type='button' disabled={!hasNextPage || loading || error} onClick={() => setPage(value => value + 1)} aria-label='Next page' title='Next page'><FaChevronRight aria-hidden='true' /></button>
        </nav>
        <a className='widget-write' href={publicProfile} target='_blank' rel='noopener noreferrer' title={disabled ? 'View profile in a new tab' : 'Write a review in a new tab'}><FaCommentAlt aria-hidden='true' /><span>{disabled ? 'View profile' : 'Write a review'}</span></a>
      </footer>
    </section>
  )
}

export default function WidgetPage(): JSX.Element {
  const discordID = useParams().id as string
  return <WidgetContent key={discordID} discordID={discordID} />
}
