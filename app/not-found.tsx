import NotFoundContent from '@global/components/NotFoundContent'
import SiteShell from '@global/components/SiteShell'
import type { JSX } from 'react'

// Unmatched URLs render outside the (site) layout, so this brings the shell itself
export default function NotFound(): JSX.Element {
  return (
    <SiteShell>
      <NotFoundContent />
    </SiteShell>
  )
}
