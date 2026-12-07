'use client'

import React, { type JSX } from 'react'
import { useSearchParams } from 'next/navigation'
import { AiOutlineLoading3Quarters } from 'react-icons/ai'
import { FaSearch, FaListUl } from 'react-icons/fa'

import ReviewCard from '@global/components/dashboard/ReviewCard'
import { dashboardSearch } from '@global/components/dashboard/dashboardSearch'
import { Review } from '@global/functions/interface'
import { isDiscordID } from '@global/functions/profileData'
import { useCurrentUser } from '@global/functions/session'
import { notify } from '@global/functions/showToast'
import { UserType } from '@global/functions/constants'

const Dashboard: React.FC = (): JSX.Element => {
  const admin = useCurrentUser()?.type
  const searchParams = useSearchParams()
  const [inputValue, setInputValue] = React.useState(() => searchParams.get('query') ?? '')
  const [loading, setLoading] = React.useState(false)
  const [reviews, setReviews] = React.useState<Review[]>([])
  const [votes, setVotes] = React.useState<Record<number, boolean>>({})

  const search = async (value: string): Promise<void> => {
    const query = value.trim()
    if (!query) {
      notify({ message: 'Please enter a valid Discord ID or search query', type: 'error' })
      return
    }

    setLoading(true)
    window.history.replaceState(null, '', `?query=${encodeURIComponent(query)}`)
    try {
      const results = await dashboardSearch(query)
      if (!results) return
      setVotes(results.votes)
      setReviews(results.reviews)
      if (results.reviews.length === 0)
        notify({ message: `No reviews found for this ${isDiscordID(query) ? 'user' : 'search'}`, type: 'error' })
    } finally {
      setLoading(false)
    }
  }

  // Run the search from a shared ?query= link once on load
  const initialSearchDone = React.useRef(false)
  React.useEffect(() => {
    if (initialSearchDone.current) return
    initialSearchDone.current = true
    if (inputValue.trim()) void search(inputValue)
  })

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Enter') void search(inputValue)
  }

  const removeReview = React.useCallback((reviewID: number): void => {
    setReviews((prev) => prev.filter((review) => review.id !== reviewID))
  }, [])

  return (
    <div className='flex flex-col flex-1 min-h-0 w-full'>
      {/* Discord-style Dashboard Header */}
      <div className='flex items-center justify-between border-b border-surface-divider/40 pb-4 mb-5 select-none flex-shrink-0'>
        <div className='flex items-center gap-2.5'>
          <span className='text-slate-400 text-2xl font-light'>#</span>
          <h1 className='text-white text-lg tracking-wide font-bold flex items-center gap-2'>review-directory</h1>
          <div className='hidden sm:block w-[1px] h-4 bg-slate-700/50 mx-2' />
          <p className='hidden sm:block text-xs text-slate-400 font-normal'>
            Search and inspect user profiles or review content database-wide.
          </p>
        </div>
      </div>

      {/* Modern Search Controls */}
      <div className='flex flex-col sm:flex-row gap-3.5 mb-5 w-full items-stretch sm:items-center flex-shrink-0'>
        <div className='relative flex-1 max-w-full sm:max-w-md'>
          <span className='absolute inset-y-0 left-0 flex items-center pl-3.5 text-muted pointer-events-none'>
            <FaSearch size={14} />
          </span>
          <input
            type='text'
            className='w-full pl-10 pr-4 py-2.5 bg-surface-1 text-message placeholder-muted rounded-lg border border-slate-800/60 focus:border-blurple outline-none focus:ring-2 focus:ring-blurple/45 transition-all font-normal text-sm'
            value={inputValue}
            onChange={(event) => setInputValue(event.target.value)}
            aria-label='Search reviews'
            onKeyDown={handleKeyDown}
            placeholder={
              admin === UserType.Admin ? 'Enter Discord ID or review comment query...' : 'Enter Discord ID...'
            }
          />
        </div>
        <button
          className='flex justify-center items-center gap-2 px-6 py-2.5 bg-blurple hover:bg-blurple-dark active:bg-blurple-darker disabled:bg-slate-700 text-white text-sm rounded-lg shadow transition-colors cursor-pointer font-semibold flex-shrink-0 min-h-[42px]'
          onClick={() => {
            void search(inputValue)
          }}
          disabled={loading}
        >
          {loading ? (
            <AiOutlineLoading3Quarters className='animate-spin' />
          ) : (
            <>
              <FaSearch size={13} />
              <span>Search</span>
            </>
          )}
        </button>
      </div>

      {/* Search Results / Directory Feed */}
      <div className='flex-1 min-h-0 flex flex-col'>
        {reviews.length === 0 && !loading ? (
          /* Empty / Initial State */
          <div className='flex-1 flex flex-col items-center justify-center text-center gap-2 p-8 select-none'>
            <h3 className='text-slate-200 text-base font-semibold'>Search for a user</h3>
            <p className='text-slate-400 text-sm font-normal max-w-sm leading-relaxed'>
              Look up a Discord user by their ID to see the reviews on their profile
              {admin === UserType.Admin ? ', or search review contents' : ''}.
            </p>
            <span className='text-xs text-slate-400 font-mono mt-1.5'>e.g. 915703782174752809</span>
          </div>
        ) : (
          /* Result feed, Discord message style */
          <div className='flex-grow min-h-0 flex flex-col gap-3'>
            <div className='flex items-center gap-2 text-xs text-slate-400 font-semibold uppercase tracking-wider mb-1 select-none flex-shrink-0'>
              <FaListUl size={12} className='text-slate-400' />
              <span>Search Results</span>
              <span className='bg-surface-1/80 border border-slate-800/40 text-message px-2 py-0.5 rounded-full text-[10px]'>
                {reviews.length} items
              </span>
            </div>
            <div className='flex-1 min-h-0 flex flex-col bg-surface-3 border border-white/5 rounded-xl overflow-hidden'>
              <div className='flex-1 overflow-y-auto px-1.5 sm:px-2 pt-4 pb-2 flex flex-col gap-0.5 scrollbarStyle'>
                {reviews.map((review) => (
                  <ReviewCard key={review.id} review={review} initialVote={votes[review.id]} onRemoved={removeReview} />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default Dashboard
