import type { JSX } from 'react'
export default function NotFound(): JSX.Element {
  return (
    <div className='flex-1 flex items-center justify-center text-center p-6 text-xs text-slate-400 font-normal'>
      This user doesn&apos;t exist.
    </div>
  )
}
