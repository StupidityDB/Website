import '@global/app/globals.css'
import type { Metadata, Viewport } from 'next'
import { SITE_URL } from '@global/functions/constants'

const title = 'ReviewDB'
const description = 'Leave reviews on any Discord profile!'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: title, template: `%s | ${title}` },
  description,
  openGraph: { type: 'website', siteName: title, title, description, images: ['/meta.png'] },
  twitter: { card: 'summary_large_image', title, description, images: ['/meta.png'] },
}

export const viewport: Viewport = {
  themeColor: '#0284c7',
}

export default function RootLayout({ children }: { children: React.ReactNode }): JSX.Element {
  return (
    <html className='bg-surface-1' lang='en'>
      <body className='h-dvh text-slate-100 font-sans antialiased'>{children}</body>
    </html>
  )
}
