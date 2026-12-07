import React from 'react'
import { useConfirm } from '@global/components/ConfirmProvider'
import { deleteReview, reportReview, voteReview } from '@global/functions/RDBAPI'
import { getToken } from '@global/functions/session'
import { notify } from '@global/functions/showToast'

interface ReviewActions {
  // Each resolves true only if the API succeeded
  vote: (_reviewID: number, _isUpvote: boolean) => Promise<boolean>
  report: (_reviewID: number) => Promise<boolean>
  // The profile the review is on
  remove: (_reviewID: number, _discordID: string) => Promise<boolean>
  pending: boolean
}

// One action per review at a time, so double clicks can't send duplicates
export function useReviewActions(): ReviewActions {
  const confirm = useConfirm()
  const busy = React.useRef(new Set<number>())
  const [pending, setPending] = React.useState(false)

  const run = React.useCallback(
    async (reviewID: number, loginMessage: string, action: (_token: string) => Promise<boolean>): Promise<boolean> => {
      const token = getToken()
      if (!token) {
        notify({ message: loginMessage, type: 'error' })
        return false
      }
      if (busy.current.has(reviewID)) return false
      busy.current.add(reviewID)
      setPending(true)
      try {
        return await action(token)
      } finally {
        busy.current.delete(reviewID)
        setPending(busy.current.size > 0)
      }
    },
    [],
  )

  const vote = React.useCallback(
    (reviewID: number, isUpvote: boolean) =>
      run(reviewID, 'Log in to vote on reviews.', async (token) => {
        const res = await voteReview({ reviewID, token, isUpvote })
        if (!res.success) notify({ message: res.message || 'Vote failed.', type: 'error' })
        return res.success
      }),
    [run],
  )

  const report = React.useCallback(
    (reviewID: number) =>
      run(reviewID, 'Log in to report reviews.', async (token) => {
        const confirmed = await confirm({
          title: 'Report Review',
          message: 'Report this review for harassment or spam? Our moderators will take a look at it.',
          confirmText: 'Report',
        })
        if (!confirmed) return false
        const res = await reportReview({ reviewID, token })
        notify(
          res.success
            ? { message: res.message || 'Review reported.', type: 'success' }
            : { message: res.message || 'Failed to report review.', type: 'error' },
        )
        return res.success
      }),
    [run, confirm],
  )

  const remove = React.useCallback(
    (reviewID: number, discordID: string) =>
      run(reviewID, 'Log in to delete reviews.', async (token) => {
        const confirmed = await confirm({
          title: 'Delete Review',
          message: 'This will permanently delete this review. This action cannot be undone.',
          confirmText: 'Delete',
        })
        if (!confirmed) return false
        const res = await deleteReview({ reviewID, discordID, token })
        notify(
          res.success
            ? { message: res.message || 'Review deleted.', type: 'success' }
            : { message: res.message || 'Failed to delete review.', type: 'error' },
        )
        return res.success
      }),
    [run, confirm],
  )

  return { vote, report, remove, pending }
}
