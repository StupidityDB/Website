import SiteShell from '@global/components/SiteShell'

export default function SiteLayout({ children }: { children: React.ReactNode }): JSX.Element {
  return <SiteShell>{children}</SiteShell>
}
