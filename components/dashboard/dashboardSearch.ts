import { getReviewVotes, getReviews, searchReviews } from '@global/functions/RDBAPI'
import { Review } from '@global/functions/interface'
import { isDiscordID, toVoteMap } from '@global/functions/profileData'
import { getToken } from '@global/functions/session'
import { notify } from '@global/functions/showToast'

export interface DashboardResults {
  reviews: Review[]
  // The viewer's votes, only known for Discord ID searches
  votes: Record<number, boolean>
}

// A Discord ID lists that profile's reviews, anything else searches review text (admins only). Null on failure.
export async function dashboardSearch(query: string): Promise<DashboardResults | null> {
  const token = getToken()

  if (isDiscordID(query)) {
    const [res, votes] = await Promise.all([
      getReviews({ discordID: query }),
      token ? getReviewVotes({ discordID: query, token }) : null,
    ])
    if (!res.success) {
      notify({ message: res.message || 'An unknown error has occurred', type: 'error' })
      return null
    }
    // id 0 is the API's placeholder review
    return {
      reviews: res.reviews.filter((review) => review.id !== 0).map((review) => ({ ...review, query: '' })),
      votes: toVoteMap(votes),
    }
  }

  const res = await searchReviews({ query, token: token || '' })
  if (!res.success) {
    notify({ message: res.message || 'An unknown error has occurred', type: 'error' })
    return null
  }
  return { reviews: res.reviews.map((review) => ({ ...review, query })), votes: {} }
}
