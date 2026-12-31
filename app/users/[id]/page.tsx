'use client'

export const runtime = 'edge'

import { useParams } from 'next/navigation'
import ReviewProfile from '@global/components/ReviewProfile'

export default function ProfilePage(): JSX.Element {
  const discordID = useParams().id as string
  return <ReviewProfile key={discordID} discordID={discordID} />
}
