'use client'

import React from 'react'
import { getLeaderboard, getLeaderboardProfile } from '../../functions/RDBAPI'
import { LeaderboardUser } from '../../functions/interface'
import Image from 'next/image'
import Link from 'next/link'

const rankStyles: Record<number, string> = {
  0: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
  1: 'bg-slate-400/15 text-slate-300 border-slate-400/30',
  2: 'bg-amber-700/20 text-amber-500 border-amber-600/30',
}

function LeaderboardRow({ user, index }: { user: LeaderboardUser; index: number }): JSX.Element {
  const ref = React.useRef<HTMLLIElement>(null)
  const [identity, setIdentity] = React.useState<{ username: string; avatarUrl: string } | null>(null)
  const needsLookup = !user.identity_managed && (!user.username || user.username === 'Unknown User')

  React.useEffect(() => {
    if (!needsLookup) return
    const element = ref.current
    if (!element) return
    const controller = new AbortController()
    const load = (): void => {
      void getLeaderboardProfile(user.discord_id, controller.signal).then(profile => {
        if (profile && !controller.signal.aborted) {
          setIdentity({ username: profile.username, avatarUrl: profile.profilePhoto })
        }
      })
    }
    if (typeof IntersectionObserver === 'undefined') {
      load()
      return () => controller.abort()
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect()
        load()
      }
    }, { rootMargin: '150px' })
    observer.observe(element)
    return () => {
      observer.disconnect()
      controller.abort()
    }
  }, [user.discord_id, needsLookup])

  const username = identity?.username || user.username || 'Unknown User'
  const avatar = identity?.avatarUrl || user.avatar_url || '/defaultAvatar.png'

  return (
    <li ref={ref}>
      <Link
        href={'/users/' + user.discord_id}
        prefetch={false}
        className='card flex items-center gap-3 sm:gap-4 px-3.5 sm:px-5 py-3 hover:border-blurple/40 hover:bg-surface-3 transition-colors'
      >
        <span className={'flex items-center justify-center w-9 h-9 rounded-lg border text-sm gg-bold tabular-nums flex-shrink-0 ' + (rankStyles[index] ?? 'bg-surface-0/60 text-slate-400 border-white/5')}>
          {index + 1}
        </span>
        <Image src={avatar} className='rounded-full flex-shrink-0' width={44} height={44} alt={'Profile photo of ' + username} unoptimized />
        <span className='text-sm sm:text-base gg-semibold text-slate-100 truncate flex-1'>{username}</span>
        <span className='flex flex-col items-end flex-shrink-0'>
          <span className='text-base sm:text-lg gg-bold text-white tabular-nums'>{user.review_count}</span>
          <span className='text-[11px] uppercase tracking-wider text-slate-500 gg-semibold'>received</span>
        </span>
      </Link>
    </li>
  )
}

export default function Leaderboard(): JSX.Element {
  const [leaderboard, setLeaderboard] = React.useState<LeaderboardUser[] | null>(null)
  const [error, setError] = React.useState(false)
  const [attempt, setAttempt] = React.useState(0)

  React.useEffect(() => {
    let active = true
    setError(false)
    void getLeaderboard().then(users => {
      if (active) setLeaderboard(users)
    }).catch(() => {
      if (active) setError(true)
    })
    return () => { active = false }
  }, [attempt])

  return (
    <div className='flex flex-col gap-6 w-full max-w-3xl mx-auto'>
      <div className='flex flex-col gap-1.5'>
        <h1 className='text-2xl sm:text-3xl gg-bold text-white'>Leaderboard</h1>
        <p className='text-sm sm:text-base text-slate-400 gg-normal'>Most reviewed users on ReviewDB.</p>
      </div>

      {error ? (
        <div role='alert' className='card p-5 flex gap-3 flex-wrap items-center justify-between'>
          <p className='text-sm text-slate-300'>Could not load the leaderboard.</p>
          <button className='button-secondary' onClick={() => setAttempt(value => value + 1)}>Try again</button>
        </div>
      ) : leaderboard === null ? (
        <p role='status' className='text-sm text-slate-400'>Loading leaderboard…</p>
      ) : leaderboard.length === 0 ? (
        <p className='text-sm text-slate-400'>No ranked users yet.</p>
      ) : (
        <ol className='flex flex-col gap-2 pb-2'>
          {leaderboard.map((user, index) => (
            <LeaderboardRow key={user.discord_id || index} user={user} index={index} />
          ))}
        </ol>
      )}
    </div>
  )
}
