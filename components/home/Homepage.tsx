'use client'

import { useMetrics } from '@global/functions/useMetrics'

import Introduction from '@global/components/home/Introduction'
import MetricsDisplay from '@global/components/home/MetricsDisplay'
import React, { type JSX } from 'react'

const Homepage: React.FC = (): JSX.Element => {
  const metrics = useMetrics()

  return (
    <div className='flex-1 flex flex-col items-center justify-center gap-10 sm:gap-14 py-8'>
      <Introduction />
      <MetricsDisplay reviewCount={metrics.reviews} userCount={metrics.users} />
    </div>
  )
}

export default Homepage
