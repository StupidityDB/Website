import { Review } from '@global/functions/interface'

export interface ReviewPermissions {
  isSender: boolean
  canReport: boolean
  canDelete: boolean
}

export function getReviewPermissions(
  review: Review,
  currentUserId: string | null | undefined,
  { isAdmin = false, isProfileOwner = false }: { isAdmin?: boolean; isProfileOwner?: boolean } = {},
): ReviewPermissions {
  const isSender = !!currentUserId && currentUserId === review.sender?.discordID
  return {
    isSender,
    canReport: !isSender,
    canDelete: isSender || isProfileOwner || isAdmin,
  }
}
