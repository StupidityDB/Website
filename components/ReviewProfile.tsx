'use client'

import React from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { ToastContainer } from 'react-toastify'
import { FaDiscord, FaPaperPlane, FaCode, FaCheck, FaChevronLeft, FaChevronRight, FaCopy, FaExternalLinkAlt, FaCog } from 'react-icons/fa'
import 'react-toastify/dist/ReactToastify.css'
import '@discord-mana/tokens/primitives.css'
import '@discord-mana/tokens/themes/dark.css'
import './reviews.css'

import { getCookieItem } from '@global/functions/cookieUtils'
import { getReviews, getUserInfoByID, getRdbUser, addReview, deleteReview, reportReview, voteReview, getReviewVotes } from '@global/functions/RDBAPI'
import { Review, Badge, GetUser } from '@global/functions/interface'
import { notify } from '@global/functions/showToast'
import DiscordMessage from '@global/components/DiscordMessage'

const PAGE_SIZE = 50
const LOGIN_URL = 'https://discord.com/api/oauth2/authorize?client_id=915703782174752809&redirect_uri=https%3A%2F%2Fmanti.vendicated.dev%2Fapi%2Freviewdb%2Fauthweb&response_type=code&scope=identify'

interface UserProfile {
  discordID: string
  username: string
  profilePhoto: string
  badges: Badge[]
  type: number
  optedOut: boolean
  reputation?: number
}

export default function ReviewProfile({ discordID, viewer, ownView = false }: { discordID: string; viewer?: GetUser; ownView?: boolean }): JSX.Element {
  const [profile, setProfile] = React.useState<UserProfile | null>(null)
  const [reviews, setReviews] = React.useState<Review[]>([])
  const [reviewCount, setReviewCount] = React.useState(0)
  const [page, setPage] = React.useState(1)
  const [hasNextPage, setHasNextPage] = React.useState(false)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState(false)
  const [refresh, setRefresh] = React.useState(0)
  const [optedOut, setOptedOut] = React.useState<boolean | undefined>()
  const [userVotes, setUserVotes] = React.useState<Record<number, boolean | undefined>>({})
  const [pendingVotes, setPendingVotes] = React.useState<Record<number, boolean>>({})
  const voting = React.useRef(new Set<number>())
  const listRef = React.useRef<HTMLDivElement>(null)
  const [comment, setComment] = React.useState('')
  const [submitting, setSubmitting] = React.useState(false)
  const [copied, setCopied] = React.useState(false)
  const [copiedID, setCopiedID] = React.useState(false)
  const [token, setToken] = React.useState<string | null>(null)
  const [currentUser, setCurrentUser] = React.useState<GetUser | null>(viewer || null)
  const [votesReady, setVotesReady] = React.useState(false)

  React.useEffect(() => {
    let active = true
    const activeToken = getCookieItem({ key: 'rdbToken', defaultValue: null })
    setToken(activeToken)
    if (viewer) setCurrentUser(viewer)
    else if (activeToken) {
      let cached: GetUser | null = null
      try { cached = JSON.parse(getCookieItem({ key: 'rdbUserInfo', defaultValue: 'null' })) } catch { /* fetch below */ }
      if (cached?.discordID) setCurrentUser(cached)
      else getRdbUser({ token: activeToken }).then(user => { if (active && user?.discordID) setCurrentUser(user) })
    } else setCurrentUser(null)
    getUserInfoByID({ discordID }).then(prof => { if (active) setProfile(prof) })
    return () => { active = false }
  }, [discordID, viewer])

  React.useEffect(() => {
    if (!token) return
    let active = true
    getReviewVotes({ discordID, token }).then(result => {
      if (!active || !result?.success) return
      setUserVotes(Object.fromEntries(result.votes.map(v => [v.reviewID, v.isUpvote])))
      setVotesReady(true)
    })
    return () => { active = false }
  }, [discordID, token])

  React.useEffect(() => {
    let active = true
    setLoading(true)
    setError(false)
    listRef.current?.scrollTo({ top: 0 })
    getReviews({ discordID, offset: (page - 1) * PAGE_SIZE }).then(result => {
      if (!active) return
      if (!result || result.success === false) {
        setError(true)
        setReviews([])
        return
      }
      const entries = result.reviews || []
      setReviews(entries)
      setReviewCount(result.reviewCount ?? result.review_count ?? entries.filter(r => r.id !== 0).length)
      setHasNextPage(result.hasNextPage ?? entries.filter(r => r.id !== 0).length >= PAGE_SIZE)
      setOptedOut(result.hasOptedOut ?? result.optedOut)
    }).catch(() => { if (active) setError(true) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [discordID, page, refresh])

  const displayProfile = profile || (viewer?.discordID === discordID ? viewer : null)
  const username = displayProfile?.username || `Discord User (${discordID})`
  const isOptedOut = optedOut ?? profile?.optedOut ?? false
  const reload = (): void => setRefresh(n => n + 1)

  const handleSendReview = async (event?: React.FormEvent): Promise<void> => {
    event?.preventDefault()
    if (!comment.trim() || !token || submitting || isOptedOut || currentUser?.type === -1) return
    setSubmitting(true)
    try {
      const result = await addReview({ discordID, review: { token, comment: comment.trim(), reviewtype: 0 } })
      if (!result?.success) {
        notify({ message: result?.message || 'Failed to submit review.', type: 'error' })
        return
      }
      notify({ message: result.message || 'Review saved!', type: 'success' })
      setComment('')
      setPage(1)
      reload()
    } finally { setSubmitting(false) }
  }

  const handleVote = async (reviewID: number, isUpvote: boolean): Promise<void> => {
    if (!token) { notify({ message: 'Log in to vote on reviews.', type: 'error' }); return }
    if (!votesReady) { notify({ message: 'Your votes could not be loaded. Refresh the page and try again.', type: 'error' }); return }
    if (voting.current.has(reviewID)) return
    voting.current.add(reviewID)
    setPendingVotes(prev => ({ ...prev, [reviewID]: true }))
    try {
      const result = await voteReview({ reviewID, token, isUpvote })
      if (!result?.success) {
        notify({ message: result?.message || 'Vote failed.', type: 'error' })
        return
      }
      const previous = userVotes[reviewID]
      const next = previous === isUpvote ? undefined : isUpvote
      const value = (v: boolean | undefined): number => v === undefined ? 0 : v ? 1 : -1
      setUserVotes(prev => ({ ...prev, [reviewID]: next }))
      setReviews(prev => prev.map(review => review.id === reviewID ? { ...review, score: (review.score || 0) + value(next) - value(previous) } : review))
    } finally {
      voting.current.delete(reviewID)
      setPendingVotes(prev => ({ ...prev, [reviewID]: false }))
    }
  }

  const handleReport = async (reviewID: number): Promise<void> => {
    if (!token || !confirm('Report this review for harassment or spam?')) return
    const result = await reportReview({ reviewID, token })
    notify({ message: result?.success ? 'Review reported.' : result?.message || 'Failed to report review.', type: result?.success ? 'success' : 'error' })
  }

  const handleDelete = async (reviewID: number): Promise<void> => {
    if (!token || !confirm('Permanently delete this review?')) return
    const result = await deleteReview({ reviewID, discordID, token })
    if (!result?.success) { notify({ message: result?.message || 'Failed to delete review.', type: 'error' }); return }
    notify({ message: 'Review deleted.', type: 'success' })
    reload()
  }

  const copyEmbed = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(`<iframe src="https://reviewdb.mantikafasi.dev/widget/${discordID}" width="100%" height="450" title="ReviewDB reviews" style="border:0;border-radius:12px;"></iframe>`)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { notify({ message: 'Could not copy the embed code.', type: 'error' }) }
  }

  const copyDiscordID = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(discordID)
      setCopiedID(true)
      setTimeout(() => setCopiedID(false), 2000)
    } catch { notify({ message: 'Could not copy Discord ID.', type: 'error' }) }
  }

  // Review count can include replies; use the API's hasNextPage to decide whether Next is available.
  const lastPage = hasNextPage ? Math.max(page + 1, Math.ceil(reviewCount / PAGE_SIZE)) : page
  const shownPages = Array.from(new Set([1, page - 1, page, page + 1, page === 1 ? 3 : page, lastPage].filter(p => p > 0 && p <= lastPage))).sort((a, b) => a - b)

  return (
    <section className='theme-darker review-profile' aria-label={`${username}'s reviews`}>
      <aside className='review-sidebar' aria-label='Profile information'>
        <div className='review-sidebar-card'>
          <div className='review-profile-banner' />
          <div className='review-sidebar-content'>
            <Image src={displayProfile?.profilePhoto || '/defaultAvatar.png'} width={88} height={88} alt={`${username}'s avatar`} className='review-sidebar-avatar' onError={e => { if (e.currentTarget.getAttribute('src') !== '/defaultAvatar.png') e.currentTarget.src = '/defaultAvatar.png' }} unoptimized />
            <h2 className='review-sidebar-name'>{username}</h2>
            <button type='button' className='review-user-id' onClick={copyDiscordID} title='Copy Discord ID' aria-label='Copy Discord ID'>
              <span>{discordID}</span>{copiedID ? <FaCheck /> : <FaCopy />}
            </button>
            {!!displayProfile?.badges?.length && <div className='review-sidebar-badges'>
              {displayProfile.badges.map(badge => {
                const icon = <Image src={badge.icon} width={22} height={22} alt={badge.name} title={badge.description || badge.name} onError={e => { e.currentTarget.style.display = 'none' }} unoptimized />
                return /^https?:\/\//i.test(badge.redirectURL) ? <a key={badge.name + badge.icon} href={badge.redirectURL} target='_blank' rel='noopener noreferrer' aria-label={badge.name}>{icon}</a> : <span key={badge.name + badge.icon}>{icon}</span>
              })}
            </div>}
            <dl className='review-sidebar-details'>
              <div><dt>Total reviews</dt><dd>{loading && reviewCount === 0 ? '…' : reviewCount.toLocaleString()}</dd></div>
              <div><dt>Status</dt><dd className={isOptedOut ? 'review-status-warning' : displayProfile?.type === -1 ? 'review-score-negative' : displayProfile ? 'review-score-positive' : ''}>{isOptedOut ? 'Opted out' : displayProfile?.type === -1 ? 'Banned' : displayProfile ? 'Active' : 'Unknown'}</dd></div>
              {typeof profile?.reputation === 'number' && <div><dt>Reputation</dt><dd>{profile.reputation.toLocaleString()}</dd></div>}
              {ownView && viewer && <div><dt>Warnings</dt><dd>{viewer.warningCount}</dd></div>}
            </dl>
            {ownView && <div className='review-sidebar-links'>
              <Link href={`/users/${discordID}`} className='review-secondary'><FaExternalLinkAlt size={12} /> View public profile</Link>
              <Link href='/dashboard/settings' className='review-secondary'><FaCog size={13} /> Settings</Link>
            </div>}
          </div>
        </div>
        <div className='review-sidebar-card review-embed-card'>
          <h3><FaCode /> Profile widget</h3>
          <p>Embed this profile&apos;s reviews on your website or blog.</p>
          <button type='button' className='review-secondary' onClick={copyEmbed}><span>{copied ? 'Copied!' : 'Copy embed code'}</span>{copied ? <FaCheck /> : <FaCopy />}</button>
        </div>
      </aside>
      <div className='review-panel'>
        <header className='review-header'>
          <div className='review-profile-title'>
            <Image src={displayProfile?.profilePhoto || '/defaultAvatar.png'} width={40} height={40} alt='' className='review-profile-avatar' onError={e => { if (e.currentTarget.getAttribute('src') !== '/defaultAvatar.png') e.currentTarget.src = '/defaultAvatar.png' }} unoptimized />
            <div className='min-w-0'>
              <h1>{ownView ? 'My Profile' : username + '’s Reviews'} <span className='review-total'>({reviewCount.toLocaleString()} Reviews)</span></h1>
              <div className='review-profile-meta'>
                {displayProfile?.badges?.map(badge => <Image key={badge.name + badge.icon} src={badge.icon} alt={badge.name} title={badge.description || badge.name} width={15} height={15} onError={e => { e.currentTarget.style.display = 'none' }} unoptimized />)}
                {isOptedOut ? 'Reviews disabled' : displayProfile?.type === -1 ? 'Banned' : 'ReviewDB profile'}
              </div>
            </div>
          </div>
          <div className='review-header-actions'>
            <button type='button' className='review-icon-button' onClick={copyEmbed} title={copied ? 'Copied' : 'Copy embed code'} aria-label={copied ? 'Copied embed code' : 'Copy embed code'}>{copied ? <FaCheck /> : <FaCode />}</button>
            <Link href={ownView ? '/dashboard' : '/leaderboard'} className='review-icon-button' title='Back' aria-label='Back'>✕</Link>
          </div>
        </header>
        <div ref={listRef} className='review-list' aria-busy={loading}>
          {loading ? (
            <div className='review-loading' role='status'>Loading reviews…</div>
          ) : error ? (
            <div className='review-empty' role='alert'><p>Couldn&apos;t load reviews.</p><button type='button' className='review-primary' onClick={reload}>Try again</button></div>
          ) : (
            <>
              {reviews.map(review => (
                <DiscordMessage key={review.id} review={review} currentUserId={currentUser?.discordID || null} userVote={userVotes[review.id]} isProfileOwner={currentUser?.discordID === discordID} isAdmin={currentUser?.type === 1} voting={!!pendingVotes[review.id]} onVote={v => handleVote(review.id, v)} onDelete={() => handleDelete(review.id)} onReport={() => handleReport(review.id)} />
              ))}
              {!reviews.some(r => r.id !== 0) && <div className='review-empty'><strong>{page > 1 ? 'No reviews on this page' : 'No reviews yet'}</strong><p>{page > 1 ? 'Choose an earlier page.' : isOptedOut ? 'This user has disabled reviews.' : ownView ? 'Nobody has reviewed your profile yet.' : 'Be the first to leave a review.'}</p></div>}
            </>
          )}
        </div>
        <footer className='review-footer'>
          {ownView ? (<p className='review-owner-note'>Manage the reviews on your profile. You can report or remove reviews using their action buttons.</p>) : currentUser?.type === -1 || isOptedOut ? (
            <p className='review-notice'>{isOptedOut ? 'This user has disabled reviews.' : 'You are banned from posting reviews.'}</p>
          ) : token ? (
            <form className='review-compose' onSubmit={handleSendReview}>
              <textarea aria-label={`Review ${username}`} value={comment} onChange={e => setComment(e.target.value)} rows={2} maxLength={1000} placeholder={`Review @${username}`} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void handleSendReview() } }} />
              {comment.length > 800 && <small>{comment.length}/1000</small>}
              <button type='submit' className='review-icon-button review-send' disabled={submitting || !comment.trim()} aria-label='Send review' title='Send review'><FaPaperPlane /></button>
            </form>
          ) : (
            <div className='review-compose review-login'><span>Review @{username}</span><a className='review-primary' href={LOGIN_URL}><FaDiscord /> <span>Log in</span></a></div>
          )}
          <nav className='review-pagination' aria-label='Review pages'>
            <button type='button' aria-label='Previous' disabled={page === 1 || loading} onClick={() => setPage(p => p - 1)}><FaChevronLeft size={11} /> <span>Previous</span></button>
            {shownPages.map((p, i) => <React.Fragment key={p}>{i > 0 && p - shownPages[i - 1] > 1 && <span>…</span>}<button type='button' aria-label={`Page ${p}`} aria-current={page === p ? 'page' : undefined} disabled={loading} onClick={() => setPage(p)}>{p}</button></React.Fragment>)}
            <button type='button' aria-label='Next' disabled={!hasNextPage || loading} onClick={() => setPage(p => p + 1)}><span>Next</span> <FaChevronRight size={11} /></button>
          </nav>
        </footer>
      </div>
      <ToastContainer />
    </section>
  )
}

