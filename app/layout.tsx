import '@global/app/globals.css'
import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { SITE_URL } from '@global/functions/constants'
import type { JSX } from 'react'

const ggSans = localFont({
  src: [
    { path: './fonts/ggsans-Normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/ggsans-Medium.woff2', weight: '500', style: 'normal' },
    { path: './fonts/ggsans-Semibold.woff2', weight: '600', style: 'normal' },
    { path: './fonts/ggsans-Bold.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-gg-sans',
})

// Only the header tagline is italic, so it isn't preloaded
const ggSansItalic = localFont({
  src: './fonts/ggsans-NormalItalic.woff2',
  weight: '400',
  style: 'italic',
  variable: '--font-gg-sans-italic',
  preload: false,
})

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
    <html className={`${ggSans.variable} ${ggSansItalic.variable} bg-surface-1`} lang='en'>
      <body className='h-dvh text-slate-100 font-sans antialiased'>{children}</body>
    </html>
  )
}
