import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import ProfileView from '@global/components/profile/ProfileView'
import { DEFAULT_AVATAR } from '@global/functions/constants'
import { isDiscordID, loadProfile } from '@global/functions/profileData'

export const runtime = 'edge'
export const dynamic = 'force-dynamic'

interface PageProps {
  params: { id: string }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  if (!isDiscordID(params.id)) return {}
  const { profile, reviewCount } = await loadProfile(params.id)
  const title = `${profile?.username || 'Discord User'}'s reviews`
  const description = `${reviewCount} review${reviewCount === 1 ? '' : 's'} on ReviewDB`
  const images = profile?.profilePhoto ? [profile.profilePhoto] : undefined
  return {
    title,
    description,
    openGraph: { title, description, images },
    twitter: { card: 'summary', title, description, images },
  }
}

export default async function UserPage({ params }: PageProps): Promise<JSX.Element> {
  if (!isDiscordID(params.id)) notFound()
  const { profile, reviews, reviewCount } = await loadProfile(params.id)

  return (
    <ProfileView
      key={params.id}
      discordID={params.id}
      profile={
        profile ?? {
          discordID: params.id,
          username: `Discord User (${params.id})`,
          profilePhoto: DEFAULT_AVATAR,
          badges: [],
          type: 0,
          optedOut: false,
        }
      }
      initialReviews={reviews}
      initialReviewCount={reviewCount}
    />
  )
}
