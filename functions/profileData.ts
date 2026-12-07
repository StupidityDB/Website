import { cache } from 'react'
import { getReviews, getUserInfoByID } from '@global/functions/RDBAPI'
import { GetReviews, Review, UserProfile } from '@global/functions/interface'

export function isDiscordID(id: string): boolean {
  return /^\d{15,21}$/.test(id)
}

// API lists newest first, profiles show oldest first
export function toProfileReviews(res: GetReviews): { reviews: Review[]; reviewCount: number } {
  const reviews = res.success ? [...res.reviews].reverse() : []
  return { reviews, reviewCount: res.reviewCount ?? res.review_count ?? reviews.length }
}

export function toVoteMap(
  res: { success: boolean; votes: { reviewID: number; isUpvote: boolean }[] } | null,
): Record<number, boolean> {
  return res?.success ? Object.fromEntries(res.votes.map((v) => [v.reviewID, v.isUpvote])) : {}
}

// Shared by generateMetadata and the page within one request
export const loadProfile = cache(
  async (discordID: string): Promise<{ profile: UserProfile | null; reviews: Review[]; reviewCount: number }> => {
    const [profile, reviewsRes] = await Promise.all([getUserInfoByID({ discordID }), getReviews({ discordID })])
    return { profile, ...toProfileReviews(reviewsRes) }
  },
)
