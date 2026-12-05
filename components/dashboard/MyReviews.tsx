import Link from 'next/link'
import React, { type JSX } from 'react'
import { FaExternalLinkAlt } from 'react-icons/fa'
import { AiOutlineLoading3Quarters } from 'react-icons/ai'

import ReviewCard from '@global/components/dashboard/ReviewCard'
import { getReviewVotes, getReviews } from '@global/functions/RDBAPI'
import { toVoteMap } from '@global/functions/profileData'
import { getToken, useCurrentUser } from '@global/functions/session'
import { Review } from '@global/functions/interface'
import Avatar from '@global/components/Avatar'

const MyReviews: React.FC = (): JSX.Element => {
  const user = useCurrentUser()
  const [reviews, setReviews] = React.useState<Review[]>([])
  const [loading, setLoading] = React.useState(true)
  const [votes, setVotes] = React.useState<Record<number, boolean>>({})

  const discordID = user?.discordID
  React.useEffect(() => {
    if (!discordID) {
      setLoading(false)
      return
    }

    let cancelled = false
    setLoading(true)
    const token = getToken()
    Promise.all([getReviews({ discordID }), token ? getReviewVotes({ discordID, token }) : null]).then(
      ([res, votesRes]) => {
        if (cancelled) return
        // id 0 is the API's placeholder review
        if (res.success) setReviews(res.reviews.filter((review) => review.id !== 0))
        setVotes(toVoteMap(votesRes))
        setLoading(false)
      },
    )
    return () => {
      cancelled = true
    }
  }, [discordID])

  const removeReview = React.useCallback((reviewID: number): void => {
    setReviews((prev) => prev.filter((review) => review.id !== reviewID))
  }, [])

  return (
    <div className='flex flex-col gap-6 w-full'>
      {/* Profile header */}
      <div className='flex flex-col sm:flex-row sm:items-center gap-4 sm:justify-between'>
        <div className='flex items-center gap-4 min-w-0'>
          <Avatar src={user?.profilePhoto} alt='Your avatar' size={52} />
          <div className='flex flex-col min-w-0'>
            <h1 className='text-xl sm:text-2xl font-bold text-white truncate'>Reviews on my profile</h1>
            <p className='text-sm text-slate-400 font-normal'>
              {loading ? 'Loading...' : `${reviews.length} review${reviews.length === 1 ? '' : 's'}`}
            </p>
          </div>
        </div>
        {user?.discordID && (
          <Link
            href={`/users/${user.discordID}`}
            className='button-secondary text-sm flex-shrink-0 self-start sm:self-auto'
          >
            View public profile
            <FaExternalLinkAlt size={11} />
          </Link>
        )}
      </div>

      {/* Content */}
      {loading ? (
        <div className='flex-1 flex items-center justify-center py-20 text-slate-400'>
          <AiOutlineLoading3Quarters className='animate-spin text-2xl' />
        </div>
      ) : reviews.length === 0 ? (
        <div className='flex flex-col items-center justify-center text-center gap-2 py-20'>
          <h2 className='text-base font-semibold text-slate-200'>No reviews yet</h2>
          <p className='text-sm text-slate-400 font-normal max-w-sm'>Nobody has reviewed your profile so far.</p>
        </div>
      ) : (
        <div className='flex flex-col gap-0.5 bg-surface-3 border border-white/5 rounded-xl px-1.5 sm:px-2 pt-4 pb-2 mb-2'>
          {reviews.map((review) => (
            <ReviewCard
              key={review.id}
              review={review}
              initialVote={votes[review.id]}
              isProfileOwner
              onRemoved={removeReview}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default MyReviews
