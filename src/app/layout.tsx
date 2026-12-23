import type { Metadata } from 'next'
import localFont from 'next/font/local'
import './globals.css'

const sans = localFont({
  src: './fonts/instrument-sans.woff2',
  weight: '400 700',
  variable: '--font-instrument',
  display: 'swap',
})

const serif = localFont({
  src: './fonts/instrument-serif-italic.woff2',
  style: 'italic',
  weight: '400',
  variable: '--font-italic',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'BlueArkive — Private AI meeting notes',
  description:
    'Turn conversations into searchable notes, decisions and next steps on your Mac. Local meetings are free and no bot joins the call.',
  icons: { icon: '/boat.svg' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`} data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  )
}
