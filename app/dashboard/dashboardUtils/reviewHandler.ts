import { getCookieItem } from '@global/functions/cookieUtils'
import { notify } from '@global/functions/showToast'
import { deleteReview, reportReview } from '@global/functions/RDBAPI'

export const handleReportReviewClick = async (reviewId: number): Promise<void> => {
  const res = await reportReview({ reviewID: reviewId, token: getCookieItem({ key: 'rdbToken', defaultValue: '' }) })
  if (res.success) notify({ message: res.message || 'Review reported successfully', type: 'success' })
  else notify({ message: res.message || 'Failed to report review', type: 'error' })
}

export const handleDeleteReviewClick = async (reviewId: number, discordId: string): Promise<boolean> => {
  const res = await deleteReview({ reviewID: reviewId, discordID: discordId, token: getCookieItem({ key: 'rdbToken', defaultValue: '' }) })
  if (res.success) {
    notify({ message: res.message || 'Review deleted successfully', type: 'success' })
    return true
  }
  notify({ message: res.message || 'Failed to delete review', type: 'error' })
  return false
}
