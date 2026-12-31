import React from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { FaChevronUp, FaChevronDown, FaFlag, FaTrash } from 'react-icons/fa'
import { Review } from '@global/functions/interface'

interface InteractiveMessageProps {
  review: Review
  readOnly?: false
  currentUserId: string | null
  userVote: boolean | undefined
  isProfileOwner: boolean
  isAdmin: boolean
  voting: boolean
  onVote: (_isUpvote: boolean) => Promise<void>
  onDelete: () => Promise<void>
  onReport: () => Promise<void>
}

type DiscordMessageProps = InteractiveMessageProps | { review: Review; readOnly: true }

export default function DiscordMessage(props: DiscordMessageProps): JSX.Element {
  const { review } = props
  const interaction = props.readOnly ? null : props
  const currentUserId = interaction?.currentUserId
  const userVote = interaction?.userVote
  const system = review.id === 0 || review.type === 3
  const sender = review.sender
  const username = sender?.username || 'Unknown user'
  const isSender = !!currentUserId && currentUserId === sender?.discordID
  const canDelete = !!currentUserId && (isSender || interaction?.isProfileOwner || interaction?.isAdmin)
  const score = review.score || 0
  const date = review.timestamp ? new Date(review.timestamp * 1000) : null
  const avatar = <Image src={sender?.profilePhoto || '/defaultAvatar.png'} alt='' width={40} height={40} className='review-avatar' onError={e => { if (e.currentTarget.getAttribute('src') !== '/defaultAvatar.png') e.currentTarget.src = '/defaultAvatar.png' }} unoptimized />
  return (
    <article className='review-row' aria-label={`Review by ${username}`}>
      {sender?.discordID && !system ? <Link href={`/users/${sender.discordID}`} prefetch={false} target={props.readOnly ? '_blank' : undefined} rel={props.readOnly ? 'noopener noreferrer' : undefined} aria-label={`View ${username}'s reviews`}>{avatar}</Link> : avatar}
      <div className='review-message'>
        <div className='review-message-meta'>
          {sender?.discordID && !system ? <Link className='review-author' href={`/users/${sender.discordID}`} prefetch={false} target={props.readOnly ? '_blank' : undefined} rel={props.readOnly ? 'noopener noreferrer' : undefined}>{username}</Link> : <span className='review-author'>{username}</span>}
          {system && <span className='review-system-tag'>SYSTEM</span>}
          {sender?.badges?.map((badge, i) => <Image key={badge.icon + i} src={badge.icon} alt={badge.name} title={badge.description || badge.name} width={16} height={16} onError={e => { e.currentTarget.style.display = 'none' }} unoptimized />)}
          {date && <time dateTime={date.toISOString()} title={date.toLocaleString()}>{date.toLocaleDateString()}</time>}
        </div>
        <p className='review-comment'>{review.comment}</p>
      </div>
      {!system && (
        <div className='review-vote' aria-label={`Score ${score}`}>
          <span className={score < 0 ? 'review-score-negative' : score > 0 ? 'review-score-positive' : ''}>{score}</span>
          {interaction && <div className='review-vote-buttons'>
            <button type='button' aria-label='Upvote' aria-pressed={userVote === true} disabled={interaction.voting} onClick={() => interaction.onVote(true)} className={userVote === true ? 'is-upvoted' : ''}><FaChevronUp size={14} /></button>
            <button type='button' aria-label='Downvote' aria-pressed={userVote === false} disabled={interaction.voting} onClick={() => interaction.onVote(false)} className={userVote === false ? 'is-downvoted' : ''}><FaChevronDown size={14} /></button>
          </div>}
        </div>
      )}
      {!system && interaction && currentUserId && (!isSender || canDelete) && (
        <div className='review-row-actions'>
          {!isSender && <button type='button' title='Report' aria-label='Report review' onClick={interaction.onReport}><FaFlag size={14} /></button>}
          {canDelete && <button type='button' title='Delete' aria-label='Delete review' className='review-delete' onClick={interaction.onDelete}><FaTrash size={14} /></button>}
        </div>
      )}
    </article>
  )
}
