import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import ProfileView from '@global/components/profile/ProfileView'
import { DEFAULT_AVATAR } from '@global/functions/constants'
import { isDiscordID, loadProfile } from '@global/functions/profileData'
import type { JSX } from 'react'

export const dynamic = 'force-dynamic'

interface PageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params
  if (!isDiscordID(id)) return {}
  const { profile, reviewCount } = await loadProfile(id)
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
  const { id } = await params
  if (!isDiscordID(id)) notFound()
  const { profile, reviews, reviewCount } = await loadProfile(id)

  return (
    <ProfileView
      key={id}
      discordID={id}
      profile={
        profile ?? {
          discordID: id,
          username: `Discord User (${id})`,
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
