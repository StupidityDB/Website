import ReviewDialogContent from '@global/app/dashboard/ReviewDialogContent'
import ConfirmationModal from '@global/app/modals/ConfirmationModal'
import { Dialog, useDialog } from '@global/components/Dialog'
import ReviewMessage, { ReviewActionBar, ReviewActionButton } from '@global/components/ReviewMessage'
import { ReviewCardProps } from '@global/functions/interface'
import { getToken, useCurrentUser } from '@global/functions/session'
import { voteReview } from '@global/functions/RDBAPI'
import { notify } from '@global/functions/showToast'
import React from 'react'
import { FaChevronUp, FaChevronDown, FaFlag, FaTrash, FaInfoCircle } from 'react-icons/fa'
import { UserType } from '@global/functions/constants'

const ReviewCard: React.FC<ReviewCardProps> = ({ review, handleReportReviewClick, handleDeleteReviewClick, isAdmin }): JSX.Element => {
  const { isOpen, content, openDialog, closeDialog } = useDialog()

  const [userVote, setUserVote] = React.useState<boolean | undefined>(undefined)
  const [score, setScore] = React.useState(review.score || 0)
  const [voting, setVoting] = React.useState(false)

  const currentUser = useCurrentUser()
  const isSender = currentUser?.discordID === review.sender.discordID
  const canDelete = isAdmin === UserType.Admin || currentUser?.ID === review.sender.id

  const handleVote = async (isUpvote: boolean): Promise<void> => {
    const token = getToken()
    if (!token) {
      notify({ message: 'Log in to vote on reviews.', type: 'error' })
      return
    }
    if (voting) return

    setVoting(true)
    try {
      const res = await voteReview({ reviewID: review.id, token, isUpvote })
      if (res && res.success) {
        // Voting the same direction again removes the vote
        const next = userVote === isUpvote ? undefined : isUpvote
        const valueOf = (vote: boolean | undefined): number => vote === undefined ? 0 : vote ? 1 : -1
        setScore((prev) => prev + valueOf(next) - valueOf(userVote))
        setUserVote(next)
      } else {
        notify({ message: res?.message || 'Vote failed.', type: 'error' })
      }
    } finally {
      setVoting(false)
    }
  }

  const openInfoDialog = (): void => {
    openDialog(
      <ReviewDialogContent
        review={review}
        handleReportReviewClick={handleReportReviewClick}
        handleDeleteReviewClick={handleDeleteReviewClick}
        closeDialog={closeDialog}
        isAdmin={isAdmin}
      />
    )
  }

  const openReportDialog = (): void => {
    openDialog(
      <ConfirmationModal
        title='Report Review'
        message='Report this review for harassment or spam? Our moderators will take a look at it.'
        submitText='Report'
        onConfirm={() => { handleReportReviewClick(review.id); closeDialog() }}
        onCancel={closeDialog}
      />
    )
  }

  const openDeleteDialog = (): void => {
    openDialog(
      <ConfirmationModal
        title='Delete Review'
        message='This will permanently delete this review. This action cannot be undone.'
        submitText='Delete'
        onConfirm={() => { handleDeleteReviewClick(review.id, review.sender.discordID).then(() => closeDialog()) }}
        onCancel={closeDialog}
      />
    )
  }

  const voteControl = (
    <div className='flex flex-col items-stretch flex-shrink-0 rounded-lg border border-white/10 bg-surface-1 overflow-hidden select-none'>
      <button
        type='button'
        title='Upvote'
        aria-label='Upvote'
        aria-pressed={userVote === true}
        disabled={voting}
        onClick={() => handleVote(true)}
        className={`px-2.5 py-1.5 hover:bg-white/5 transition-colors ${userVote === true ? 'text-green-400' : 'text-slate-400 hover:text-green-400'}`}
      >
        <FaChevronUp size={11} />
      </button>
      <span className={`text-center text-xs gg-semibold tabular-nums py-0.5 px-1 ${userVote === true ? 'text-green-400' : userVote === false ? 'text-red-400' : 'text-slate-200'}`}>
        {score}
      </span>
      <button
        type='button'
        title='Downvote'
        aria-label='Downvote'
        aria-pressed={userVote === false}
        disabled={voting}
        onClick={() => handleVote(false)}
        className={`px-2.5 py-1.5 hover:bg-white/5 transition-colors ${userVote === false ? 'text-red-400' : 'text-slate-400 hover:text-red-400'}`}
      >
        <FaChevronDown size={11} />
      </button>
    </div>
  )

  const actions = (
    <ReviewActionBar className='md:right-16'>
      <ReviewActionButton label='Review details' icon={<FaInfoCircle size={13} />} onClick={openInfoDialog} />
      {!isSender && <ReviewActionButton label='Report' icon={<FaFlag size={13} />} tone='orange' onClick={openReportDialog} />}
      {canDelete && <ReviewActionButton label='Delete' icon={<FaTrash size={13} />} tone='red' onClick={openDeleteDialog} />}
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
