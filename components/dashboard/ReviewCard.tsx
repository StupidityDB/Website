import React, { type JSX } from 'react'
import { FaChevronUp, FaChevronDown, FaFlag, FaTrash, FaInfoCircle } from 'react-icons/fa'
import ReviewDialogContent from '@global/components/dashboard/ReviewDialogContent'
import { Dialog, useDialog } from '@global/components/Dialog'
import ReviewMessage, { ReviewActionBar, ReviewActionButton } from '@global/components/ReviewMessage'
import { UserType } from '@global/functions/constants'
import { Review } from '@global/functions/interface'
import { getReviewPermissions } from '@global/functions/reviewPermissions'
import { useCurrentUser } from '@global/functions/session'
import { useReviewActions } from '@global/functions/useReviewActions'

interface ReviewCardProps {
  review: Review
  // The viewer's existing vote, when known
  initialVote?: boolean
  // On /dashboard/me owners can delete any review
  isProfileOwner?: boolean
  onRemoved?: (_reviewID: number) => void
}

const ReviewCard: React.FC<ReviewCardProps> = ({
  review,
  initialVote,
  isProfileOwner = false,
  onRemoved,
}): JSX.Element => {
  const { isOpen, content, openDialog, closeDialog } = useDialog()
  const { vote, report, remove, pending } = useReviewActions()
  const currentUser = useCurrentUser()
  const { canReport, canDelete } = getReviewPermissions(review, currentUser?.discordID, {
    isAdmin: currentUser?.type === UserType.Admin,
    isProfileOwner,
  })

  const [userVote, setUserVote] = React.useState<boolean | undefined>(initialVote)
  const [score, setScore] = React.useState(review.score || 0)

  const handleVote = async (isUpvote: boolean): Promise<void> => {
    if (!(await vote(review.id, isUpvote))) return
    // Voting the same direction again removes the vote
    const next = userVote === isUpvote ? undefined : isUpvote
    const valueOf = (v: boolean | undefined): number => (v === undefined ? 0 : v ? 1 : -1)
    setScore((prev) => prev + valueOf(next) - valueOf(userVote))
    setUserVote(next)
  }

  const handleReport = (): void => {
    void report(review.id)
  }

  const handleDelete = async (): Promise<void> => {
    if (!(await remove(review.id, review.sender.discordID))) return
    closeDialog()
    onRemoved?.(review.id)
  }

  const openInfoDialog = (): void => {
    openDialog(
      <ReviewDialogContent
        review={review}
        canReport={canReport}
        canDelete={canDelete}
        onReport={handleReport}
        onDelete={() => {
          void handleDelete()
        }}
        onClose={closeDialog}
      />,
    )
  }

  const voteControl = (
    <div className='flex flex-col items-stretch flex-shrink-0 rounded-lg border border-white/10 bg-surface-1 overflow-hidden select-none'>
      <button
        type='button'
        title='Upvote'
        aria-label='Upvote'
        aria-pressed={userVote === true}
        disabled={pending}
        onClick={() => {
          void handleVote(true)
        }}
        className={`px-2.5 py-1.5 hover:bg-white/5 transition-colors ${userVote === true ? 'text-green-400' : 'text-slate-400 hover:text-green-400'}`}
      >
        <FaChevronUp size={11} />
      </button>
      <span
        className={`text-center text-xs font-semibold tabular-nums py-0.5 px-1 ${userVote === true ? 'text-green-400' : userVote === false ? 'text-red-400' : 'text-slate-200'}`}
      >
        {score}
      </span>
      <button
        type='button'
        title='Downvote'
        aria-label='Downvote'
        aria-pressed={userVote === false}
        disabled={pending}
        onClick={() => {
          void handleVote(false)
        }}
        className={`px-2.5 py-1.5 hover:bg-white/5 transition-colors ${userVote === false ? 'text-red-400' : 'text-slate-400 hover:text-red-400'}`}
      >
        <FaChevronDown size={11} />
      </button>
    </div>
  )

  const actions = (
    <ReviewActionBar className='md:right-16'>
      <ReviewActionButton label='Review details' icon={<FaInfoCircle size={13} />} onClick={openInfoDialog} />
      {canReport && (
        <ReviewActionButton
          label='Report'
          icon={<FaFlag size={13} />}
          tone='orange'
          disabled={pending}
          onClick={handleReport}
        />
      )}
      {canDelete && (
        <ReviewActionButton
          label='Delete'
          icon={<FaTrash size={13} />}
          tone='red'
          disabled={pending}
          onClick={() => {
            void handleDelete()
          }}
        />
      )}
    </ReviewActionBar>
  )

  return (
    <>
      <ReviewMessage review={review} aside={voteControl} actions={actions} />
      <Dialog content={content} isOpen={isOpen} onClose={closeDialog} />
    </>
  )
}

export default ReviewCard
