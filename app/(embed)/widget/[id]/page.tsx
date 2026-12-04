import Image from 'next/image'
import { notFound } from 'next/navigation'
import { FaComments } from 'react-icons/fa'
import { DEFAULT_AVATAR, SITE_URL } from '@global/functions/constants'
import { isDiscordID, loadProfile } from '@global/functions/profileData'
import Avatar from '@global/components/Avatar'
import ReviewMessage from '@global/components/ReviewMessage'

export const runtime = 'edge'
export const dynamic = 'force-dynamic'

interface WidgetPageProps {
  params: { id: string }
  searchParams: { scale?: string }
}

export default async function WidgetPage({ params, searchParams }: WidgetPageProps): Promise<JSX.Element> {
  const discordID = params.id
  if (!isDiscordID(discordID)) notFound()

  const { profile: found, reviews, reviewCount } = await loadProfile(discordID)
  const profile = found ?? { discordID, username: 'Discord User', profilePhoto: DEFAULT_AVATAR, badges: [], type: 0, optedOut: false }
  const parsedScale = parseFloat(searchParams.scale ?? '')
  const scale = Number.isFinite(parsedScale) ? Math.min(Math.max(parsedScale, 0.5), 2) : 1

  return (
    <div 
      className='flex flex-col h-full w-full bg-[#313338] select-none text-slate-100 p-0 m-0 border-none'
      style={scale !== 1 ? { zoom: scale } : undefined}
    >
      
      {/* Widget Header Bar */}
      <div className='h-12 border-b border-[#1f2023] px-3 flex items-center justify-between bg-[#2b2d31] flex-shrink-0 z-10 shadow-sm'>
        <div className='flex items-center gap-2 min-w-0'>
          <Avatar src={profile?.profilePhoto} alt='Profile Avatar' size={28} className='bg-[#35393e]' />
          <span className='font-bold text-sm text-white truncate gg-bold'>@{profile?.username}</span>
          <span className='text-[10px] bg-[#383a40] text-slate-300 px-1.5 py-0.5 rounded-full font-mono flex-shrink-0'>
            {reviewCount} reviews
          </span>
        </div>
        
      </div>

      {/* Message Thread */}
      <div className='flex-1 overflow-y-auto px-1 py-3 flex flex-col gap-1.5 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent'>
        {reviews.length === 0 ? (
          <div className='flex flex-col items-center justify-center h-full text-center p-6 text-slate-400 select-none'>
            <FaComments size={28} className='text-slate-500 mb-2' />
            <h4 className='text-white font-semibold text-xs gg-semibold'>No reviews yet</h4>
            <p className='text-[10px] mt-1 leading-normal max-w-[180px] gg-normal'>
              Be the first to review @{profile?.username}! Click the button below.
            </p>
          </div>
        ) : (
          reviews.map((rev) => <ReviewMessage key={rev.id} review={rev} compact />)
        )}
      </div>

      {/* Widget Footer: Discord invite layout */}
      <div className='p-2.5 bg-[#2b2d31] border-t border-[#1f2023] flex items-center justify-between flex-shrink-0 select-none'>
        <div className='flex items-center gap-2 min-w-0'>
          <div className='relative w-7 h-7 rounded-lg overflow-hidden flex-shrink-0 bg-[#1e1f22] p-0.5 border border-slate-700/30'>
            <Image 
              src='/logo.png' 
              alt='ReviewDB Logo' 
              fill 
              className='object-contain'
              unoptimized
            />
          </div>
          <div className='flex flex-col text-left min-w-0'>
            <span className='text-slate-200 font-bold text-[10px] gg-bold truncate'>Review @{profile?.username}</span>
            <span className='text-slate-400 text-[8px] gg-normal leading-none mt-0.5 truncate'>Powered by ReviewDB</span>
          </div>
        </div>
        
        <a
          href={`${SITE_URL}/users/${discordID}`}
          target='_blank'
          rel='noopener noreferrer'
          className='bg-[#248046] hover:bg-[#1a6535] text-white py-1 px-3 rounded text-[10px] font-bold shadow-sm transition-colors duration-150 flex-shrink-0 gg-bold'
        >
          Review Profile
        </a>
      </div>

    </div>
  )
}
