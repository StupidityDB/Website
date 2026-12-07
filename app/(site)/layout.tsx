import SiteShell from '@global/components/SiteShell'
import type { JSX } from 'react'

export default function SiteLayout({ children }: { children: React.ReactNode }): JSX.Element {
  return <SiteShell>{children}</SiteShell>
}
