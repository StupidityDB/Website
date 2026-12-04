import ReviewCard from '@global/app/dashboard/ReviewCard'
import { handleDeleteReviewClick, handleReportReviewClick } from '@global/app/dashboard/dashboardUtils/reviewHandler'
import { getReviews, searchReviews } from '@global/functions/RDBAPI'
import { getCookieItem } from '@global/functions/cookieUtils'
import { HandleClickProps, Review } from '@global/functions/interface'
import { setQueryParameterValue } from '@global/functions/paramUtils'
import { notify } from '@global/functions/showToast'

export const handleClick = async ({
  eventOrQuery,
  admin,
  inputValue,
  setReviews,
  setLoading
}: HandleClickProps): Promise<void> => {

  const value = typeof eventOrQuery === 'string' ? eventOrQuery : inputValue

  if (value.length === 0) {
    notify({ message: 'Please enter a valid Discord ID or search query', type: 'error' })
    return
  }

  if (setLoading) {
    setLoading(true)
    setQueryParameterValue({ param: 'query', value })
  }

  // Delete the review, then drop its card from the results without a refetch
  const handleDelete = async (reviewId: number, discordId: string): Promise<boolean> => {
    const success = await handleDeleteReviewClick(reviewId, discordId)
    if (success) {
      setReviews((prev) => prev.filter((card) => card.key !== String(reviewId)))
    }
    return success
  }

  const processReviews = (reviews: Review[], query?: string): void => {
    if (reviews.length === 0) {
      notify({ message: `No reviews found for this ${query ? 'query' : 'user'}`, type: 'error' })
      return
    }

    setReviews(
      reviews.map((review) => (
        <ReviewCard
          key={review.id}
          review={{ ...review, query }}
          handleReportReviewClick={handleReportReviewClick}
          handleDeleteReviewClick={handleDelete}
          isAdmin={admin}
        />
      ))
    )
  }

  try {
    if (/[0-9]{16,19}/.test(value)) {
      const res = await getReviews({ discordID: value })
      if (!res.success) {
        notify({ message: res.message || 'An unknown error has occurred', type: 'error' })
      } else {
        res.reviews.shift()
        processReviews(res.reviews, '')
      }
    } else {
      const res = await searchReviews({ query: value, token: getCookieItem({ key: 'rdbToken', defaultValue: '' }) })
      if (!res.success) {
        notify({ message: res.message || 'An unknown error has occurred', type: 'error' })
      } else {
        processReviews(res.reviews, value)
      }
    }
  } catch (err: unknown) {
    console.error(err)
    notify({ message: err instanceof Error && err.message ? err.message : 'An unknown error has occurred', type: 'error' })
  } finally {
    if (setLoading) setLoading(false)
  }
}
