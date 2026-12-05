import { Suspense, type JSX } from 'react'
import BottomBar from '@global/components/BottomBar'
import LoadingSkeleton from '@global/components/LoadingSkeleton'
import SiteProviders from '@global/components/SiteProviders'
import TopBar from '@global/components/TopBar'

export default function SiteShell({ children }: { children: React.ReactNode }): JSX.Element {
  return (
    <SiteProviders>
      <div className='flex flex-col h-full'>
        <TopBar />

        {/* Dialog's scroll lock targets #root */}
        <main id='root' className='flex-1 min-h-0 overflow-y-auto scrollbarStyle'>
          <div className='flex flex-col min-h-full w-full max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6'>
            <Suspense fallback={<LoadingSkeleton />}>{children}</Suspense>
          </div>
        </main>

        <BottomBar />
      </div>
    </SiteProviders>
  )
}
