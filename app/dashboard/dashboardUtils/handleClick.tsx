import { getReviews, searchReviews } from '@global/functions/RDBAPI'
import { getToken } from '@global/functions/session'
import { Review } from '@global/functions/interface'
import { setQueryParameterValue } from '@global/functions/paramUtils'
import { notify } from '@global/functions/showToast'

interface HandleClickProps {
  inputValue: string
  setReviews: React.Dispatch<React.SetStateAction<Review[]>>
  setLoading: (_loading: boolean) => void
}

export const handleClick = async ({ inputValue, setReviews, setLoading }: HandleClickProps): Promise<void> => {
  const value = inputValue

  if (value.length === 0) {
    notify({ message: 'Please enter a valid Discord ID or search query', type: 'error' })
    return
  }

  setLoading(true)
  setQueryParameterValue({ param: 'query', value })

  const showResults = (reviews: Review[], query?: string): void => {
    if (reviews.length === 0) {
      notify({ message: `No reviews found for this ${query ? 'query' : 'user'}`, type: 'error' })
      return
    }
    setReviews(reviews.map((review) => ({ ...review, query })))
  }

  try {
    if (/[0-9]{16,19}/.test(value)) {
      const res = await getReviews({ discordID: value })
      if (!res.success) {
        notify({ message: res.message || 'An unknown error has occurred', type: 'error' })
      } else {
        res.reviews.shift()
        showResults(res.reviews, '')
      }
    } else {
      const res = await searchReviews({ query: value, token: getToken() || '' })
      if (!res.success) {
        notify({ message: res.message || 'An unknown error has occurred', type: 'error' })
      } else {
        showResults(res.reviews, value)
      }
    }
  } catch (err: unknown) {
    console.error(err)
    notify({ message: err instanceof Error && err.message ? err.message : 'An unknown error has occurred', type: 'error' })
  } finally {
    setLoading(false)
  }
}
