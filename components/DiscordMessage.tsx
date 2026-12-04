import React from 'react'
import { FaThumbsUp, FaThumbsDown, FaFlag, FaTrash } from 'react-icons/fa'
import ReviewMessage, { ReviewActionBar, ReviewActionButton } from '@global/components/ReviewMessage'
import { Review } from '@global/functions/interface'
import { getReviewPermissions } from '@global/functions/reviewPermissions'

interface DiscordMessageProps {
  review: Review
  currentUserId: string | null
  userVote: boolean | undefined // true = upvoted, false = downvoted, undefined = none
  isProfileOwner: boolean
  isAdmin: boolean
  onVote: (_isUpvote: boolean) => Promise<void>
  onDelete: () => Promise<void>
  onReport: () => Promise<void>
}

const DiscordMessage: React.FC<DiscordMessageProps> = ({
  review,
  currentUserId,
  userVote,
  isProfileOwner,
  isAdmin,
  onVote,
  onDelete,
  onReport,
}) => {
  const { canReport, canDelete } = getReviewPermissions(review, currentUserId, { isAdmin, isProfileOwner })
  // id 0 is the API's system notice
  const interactive = review.id !== 0

  const footer = interactive && (
    <div className='flex flex-wrap items-center gap-2 mt-2 select-none'>
      <button
        type='button'
        aria-pressed={userVote === true}
        className={`flex items-center gap-1.5 border rounded-lg px-2 py-0.5 text-xs transition font-medium gg-semibold ${
          userVote === true
            ? 'bg-green-500/10 border-green-500/50 text-green-400 hover:bg-green-500/20'
            : userVote === false
              ? 'bg-red-500/10 border-red-500/50 text-red-400 hover:bg-red-500/20'
              : 'bg-[#2b2d31] border-slate-700/30 text-slate-300 hover:bg-[#35373c]'
        }`}
        onClick={() => onVote(true)}
      >
        <FaThumbsUp className={userVote === true ? 'text-green-400 scale-105' : 'text-slate-400'} />
        <span>Score: {review.score || 0}</span>
      </button>

      {userVote === false && (
        <button
          type='button'
          aria-pressed
          className='flex items-center gap-1.5 bg-red-500/10 border border-red-500/50 text-red-400 rounded-lg px-2 py-0.5 text-xs transition hover:bg-red-500/20'
          onClick={() => onVote(false)}
        >
          <FaThumbsDown className='scale-105' />
          <span>Downvoted</span>
        </button>
      )}
    </div>
  )

  const actions = interactive && (
    <ReviewActionBar className='md:right-4'>
      <ReviewActionButton
        label='Upvote'
        icon={<FaThumbsUp size={13} />}
        tone='green'
        active={userVote === true}
        onClick={() => onVote(true)}
      />
      <ReviewActionButton
        label='Downvote'
        icon={<FaThumbsDown size={13} />}
        tone='red'
        active={userVote === false}
        onClick={() => onVote(false)}
      />
      {canReport && currentUserId && (
        <ReviewActionButton label='Report' icon={<FaFlag size={13} />} tone='orange' onClick={onReport} />
      )}
      {canDelete && currentUserId && (
        <ReviewActionButton label='Delete' icon={<FaTrash size={13} />} tone='red' onClick={onDelete} />
      )}
    </ReviewActionBar>
  )

  return <ReviewMessage review={review} footer={footer} actions={actions} />
}

export default DiscordMessage
