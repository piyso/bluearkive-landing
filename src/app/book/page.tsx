import type { Metadata } from 'next'
import { BookLanding } from './BookLanding'

export const metadata: Metadata = {
  title: 'The notebook — BlueArkive',
  icons: { icon: '/logo.svg' },
  robots: { index: false, follow: false },
}

export default function BookPage() {
  return <BookLanding />
}
