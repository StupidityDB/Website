'use client'

import React from 'react'
import { useRouter } from 'next/navigation'
import { FaDiscord, FaPaperPlane, FaCode, FaCheck, FaExclamationTriangle } from 'react-icons/fa'

import { useCurrentUser, useToken } from '@global/functions/session'
import { useHydrated } from '@global/functions/useHydrated'
import { getReviews, addReview, getReviewVotes } from '@global/functions/RDBAPI'
import { useReviewActions } from '@global/functions/useReviewActions'
import { Review, UserProfile } from '@global/functions/interface'
import { notify } from '@global/functions/showToast'
import { toProfileReviews, toVoteMap } from '@global/functions/profileData'
import DiscordMessage from '@global/components/DiscordMessage'
import { SITE_URL, UserType } from '@global/functions/constants'
import Avatar from '@global/components/Avatar'
import BadgeList from '@global/components/BadgeList'
import DiscordLoginButton from '@global/components/DiscordLoginButton'

interface ProfileViewProps {
  discordID: string
  profile: UserProfile
  initialReviews: Review[]
  initialReviewCount: number
}

const ProfileView: React.FC<ProfileViewProps> = ({ discordID, profile, initialReviews, initialReviewCount }) => {
  const [reviews, setReviews] = React.useState<Review[]>(initialReviews)
  const [reviewCount, setReviewCount] = React.useState<number>(initialReviewCount)
  const [userVotes, setUserVotes] = React.useState<Record<number, boolean | undefined>>({}) // reviewID -> isUpvote
  const reviewActions = useReviewActions()
  const [comment, setComment] = React.useState('')
  const [submitting, setSubmitting] = React.useState(false)
  // State updates are async, so this catches a second Enter in the same tick
  const sending = React.useRef(false)
  const [copied, setCopied] = React.useState(false)

  const router = useRouter()
  const hydrated = useHydrated()
  const token = useToken()
  const currentUser = useCurrentUser()

  // Also refreshes the router cache so Back doesn't show the old server render
  const reloadReviews = async (): Promise<void> => {
    router.refresh()
    const res = await getReviews({ discordID })
    if (!res.success) return
    const next = toProfileReviews(res)
    setReviews(next.reviews)
    setReviewCount(next.reviewCount)
  }

  // Votes need the token, so they load in the browser
  React.useEffect(() => {
    if (!token) return
    let cancelled = false
    getReviewVotes({ discordID, token }).then((res) => {
      if (!cancelled) setUserVotes(toVoteMap(res))
    })
    return () => {
      cancelled = true
    }
  }, [discordID, token])

  // Handle direct review addition
  const handleSendReview = async (e?: React.FormEvent): Promise<void> => {
    if (e) e.preventDefault()
    if (!comment.trim()) return
    if (!token) {
      notify({ message: 'You must be logged in to review.', type: 'error' })
      return
    }
    if (sending.current) return

    sending.current = true
    setSubmitting(true)
    try {
      const res = await addReview({
        discordID,
        review: {
          token,
          comment: comment.trim(),
          reviewtype: 0,
        },
      })

      if (res && res.success) {
        notify({ message: res.message || 'Review added!', type: 'success' })
        setComment('')
        await reloadReviews()
      } else {
        notify({ message: res?.message || 'Failed to submit review.', type: 'error' })
      }
    } catch (err) {
      console.error(err)
      notify({ message: (err as Error).message || 'An error occurred.', type: 'error' })
    } finally {
      sending.current = false
      setSubmitting(false)
    }
  }

  const handleVote = async (reviewID: number, isUpvote: boolean): Promise<void> => {
    if (!(await reviewActions.vote(reviewID, isUpvote))) return
    setUserVotes((prev) => ({
      ...prev,
      // Voting the same direction again removes the vote
      [reviewID]: prev[reviewID] === isUpvote ? undefined : isUpvote,
    }))
    await reloadReviews()
  }

  const handleReport = async (reviewID: number): Promise<void> => {
    await reviewActions.report(reviewID)
  }

  const handleDelete = async (reviewID: number): Promise<void> => {
    try {
      if (!(await reviewActions.remove(reviewID, discordID))) return
      setReviews((prev) => prev.filter((r) => r.id !== reviewID))
      setReviewCount((prev) => Math.max(0, prev - 1))
      router.refresh()
    } catch (err) {
      console.error(err)
    }
  }

  const handleCopyWidget = (): void => {
    const code = `<iframe src="${SITE_URL}/widget/${discordID}" width="100%" height="450" frameborder="0" style="border:none;border-radius:12px;"></iframe>`
    if (!navigator.clipboard) {
      notify({ message: 'Copying is not available here.', type: 'error' })
      return
    }
    navigator.clipboard
      .writeText(code)
      .then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      })
      .catch(() => notify({ message: 'Could not copy the embed code.', type: 'error' }))
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>): void => {
    // Enter also confirms IME composition (keyCode 229 covers Safari)
    if (e.nativeEvent.isComposing || e.keyCode === 229) return
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendReview()
    }
  }

  const isBanned = profile?.type === UserType.Banned
  const isOptedOut = profile?.optedOut || false
  const activeUserBanned = currentUser?.type === UserType.Banned

  return (
    <div className='flex flex-col lg:flex-row gap-4 sm:gap-6 w-full select-none lg:flex-1 lg:min-h-0 lg:overflow-hidden'>
      {/* SIDEBAR: Profile Card & Embed code */}
      <div className='w-full lg:w-[280px] xl:w-[320px] flex-shrink-0 flex flex-col gap-4 lg:overflow-y-auto lg:pr-1 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent'>
        {/* Discord Profile Card Design */}
        <div className='bg-[#1e1f22] rounded-xl overflow-hidden shadow-2xl flex flex-col border border-slate-800/40'>
          {/* Card Banner */}
          <div className='h-20 bg-gradient-to-r from-blurple to-sky-500 relative w-full' />

          {/* Avatar Area */}
          <div className='px-4 pb-4 relative flex flex-col'>
            <Avatar
              src={profile?.profilePhoto}
              alt={`${profile?.username || 'User'}'s avatar`}
              size={80}
              className='border-[6px] border-[#1e1f22] -mt-10 mb-2 bg-[#2b2d31]'
            />

            {/* Profile Info */}
            <h2 className='text-xl font-bold text-white tracking-wide gg-bold flex items-center gap-2'>
              {profile?.username}
            </h2>
            <span className='text-xs text-slate-400 font-mono select-all mt-0.5'>@{profile?.discordID}</span>

            {/* Badges display on card */}
            <BadgeList
              badges={profile?.badges}
              size={24}
              className='flex-wrap gap-1.5 mt-3 bg-[#111214] p-2 rounded-lg border border-slate-800/40'
            />

            {/* Premium details block */}
            <div className='border-t border-slate-800 my-4 pt-4 flex flex-col gap-2.5 text-xs text-slate-300 gg-normal'>
              <div className='flex justify-between items-center'>
                <span className='text-slate-400'>Total Reviews</span>
                <span className='bg-slate-800 px-2 py-0.5 rounded-full text-slate-200 font-semibold'>
                  {reviewCount}
                </span>
              </div>
              <div className='flex justify-between items-center'>
                <span className='text-slate-400'>Status</span>
                <span>
                  {isBanned ? (
                    <span className='text-red-500 font-bold'>Banned</span>
                  ) : isOptedOut ? (
                    <span className='text-orange-500 font-bold'>Opted Out</span>
                  ) : (
                    <span className='text-green-500 font-bold'>Active</span>
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* COPY WIDGET CODE BOX */}
        <div className='bg-[#1e1f22] p-4 rounded-xl flex flex-col gap-3 shadow-2xl border border-slate-800/40'>
          <div className='flex items-center gap-2 text-sky-400 font-semibold text-sm gg-semibold'>
            <FaCode />
            <span>Profile Widget Embed</span>
          </div>
          <p className='text-xs text-slate-400 leading-relaxed gg-normal'>
            Copy this HTML to embed reviews for this user on your own website or blog!
          </p>
          <button
            onClick={handleCopyWidget}
            className={`flex justify-center items-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold select-none transition-colors duration-200 ${
              copied
                ? 'bg-green-600 text-white'
                : 'bg-sky-600/20 hover:bg-sky-600/35 text-sky-400 border border-sky-500/20'
            }`}
          >
            {copied ? (
              <>
                <FaCheck />
                <span>Copied Code!</span>
              </>
            ) : (
              <>
                <span>Copy Embed Code</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* CHAT CONTAINER: Channel structure and list of messages */}
      <div className='flex-1 bg-[#313338] rounded-xl border border-slate-800/25 flex flex-col overflow-hidden h-[70dvh] lg:h-auto lg:min-h-0 shadow-2xl'>
        {/* Channel Header Bar */}
        <div className='h-12 border-b border-[#1f2023] px-4 flex items-center justify-between bg-[#313338] select-none flex-shrink-0 z-10'>
          <div className='flex items-center gap-2'>
            <span className='text-slate-400 text-2xl font-light'>#</span>
            <span className='text-white font-bold tracking-wide gg-bold'>reviews-for-{profile?.username}</span>
          </div>
          {isOptedOut && (
            <div className='flex items-center gap-2 text-xs bg-orange-500/10 border border-orange-500/30 text-orange-400 px-2 py-1 rounded-md'>
              <FaExclamationTriangle />
              <span>Reviews Disabled</span>
            </div>
          )}
        </div>

        {/* Scrollable Message List */}
        <div className='flex-1 overflow-y-auto px-2 py-4 flex flex-col gap-2 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent'>
          {/* Welcome Message (shown at top of thread or if empty) */}
          {reviews.length === 0 ? (
            <div className='p-6 flex flex-col justify-center items-start text-left max-w-lg mt-auto mb-auto ml-4 select-none'>
              <div className='bg-[#383a40] p-4 rounded-full text-slate-200 mb-4 text-3xl'>
                <FaDiscord />
              </div>
              <h1 className='text-white text-3xl font-extrabold mb-2 gg-bold'>
                Welcome to @{profile?.username}&apos;s profile reviews!
              </h1>
              <p className='text-slate-400 gg-normal leading-relaxed text-sm mb-4'>
                This is the start of reviews for this user. Say something nice, write a review, and let others know
                about your experience!
              </p>
            </div>
          ) : (
            <div className='flex flex-col w-full'>
              {/* Start of thread marker */}
              <div className='px-4 pt-4 pb-6 border-b border-[#3f4147]/40 mb-4 select-none'>
                <div className='bg-[#383a40] w-14 h-14 rounded-full flex items-center justify-center text-slate-200 text-3xl mb-3'>
                  #
                </div>
                <h2 className='text-white text-2xl font-bold gg-bold'>
                  Welcome to the beginning of @{profile?.username}&apos;s history!
                </h2>
                <p className='text-slate-400 text-sm gg-normal mt-1'>
                  This is the absolute beginning of the reviews for @{profile?.username}.
                </p>
              </div>

              {/* Render Discord Chat Messages */}
              <div className='flex flex-col gap-1 w-full'>
                {reviews.map((rev) => (
                  <DiscordMessage
                    key={rev.id}
                    review={rev}
                    currentUserId={currentUser?.discordID || null}
                    userVote={userVotes[rev.id]}
                    isProfileOwner={currentUser?.discordID === discordID}
                    isAdmin={currentUser?.type === UserType.Admin}
                    onVote={(isUpvote) => handleVote(rev.id, isUpvote)}
                    onDelete={() => handleDelete(rev.id)}
                    onReport={() => handleReport(rev.id)}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Discord Chat input Box */}
        <div className='p-4 pt-0 select-none flex-shrink-0 bg-[#313338]'>
          {activeUserBanned ? (
            <div className='w-full bg-[#2b2d31] p-4 rounded-xl text-center text-red-500 font-semibold gg-semibold flex items-center justify-center gap-2 border border-red-500/20'>
              <FaExclamationTriangle />
              <span>You are banned from ReviewDB and cannot post reviews.</span>
            </div>
          ) : isOptedOut ? (
            <div className='w-full bg-[#2b2d31] p-4 rounded-xl text-center text-orange-400 font-semibold gg-semibold flex items-center justify-center gap-2 border border-orange-500/20'>
              <FaExclamationTriangle />
              <span>This user has opted out of ReviewDB. Review submission is disabled.</span>
            </div>
          ) : !hydrated ? (
            <div className='w-full h-14 bg-[#383a40] rounded-xl' aria-hidden />
          ) : token ? (
            <form
              onSubmit={handleSendReview}
              className='relative flex items-center bg-[#383a40] rounded-xl pr-3 pl-4 focus-within:ring-2 ring-blurple/50 transition-all'
            >
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={`Send a review to @${profile?.username}... (Press Enter to send, Shift+Enter for newline)`}
                rows={1}
                maxLength={1000}
                className='flex-1 bg-transparent py-4 text-[#dbdee1] placeholder-[#80848e] text-[15px] outline-none border-none resize-none gg-normal leading-normal max-h-32 scrollbar-none'
              />
              <div className='flex items-center gap-2 ml-2'>
                {comment.length > 800 && (
                  <span className='text-xs text-slate-500 font-semibold'>{comment.length}/1000</span>
                )}
                <button
                  type='submit'
                  disabled={submitting || !comment.trim()}
                  className='p-2 bg-blurple hover:bg-blurple-dark disabled:bg-slate-600 text-white rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed shadow-md'
                >
                  <FaPaperPlane size={14} />
                </button>
              </div>
            </form>
          ) : (
            <div className='w-full bg-[#2b2d31] p-4 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4 border border-slate-800/40 shadow-inner'>
              <div className='flex flex-col text-left'>
                <span className='text-slate-300 font-bold gg-bold text-[15px]'>
                  Want to leave a review for this user?
                </span>
                <span className='text-slate-400 text-xs gg-normal mt-0.5'>
                  Log in securely with your Discord account to get started.
                </span>
              </div>
              <DiscordLoginButton className='text-sm shadow flex-shrink-0' />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default ProfileView
