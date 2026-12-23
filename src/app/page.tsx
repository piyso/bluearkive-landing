import type { Metadata } from 'next'
import { BookLanding } from './book/BookLanding'

export const metadata: Metadata = { icons: { icon: '/logo.svg' } }

export default function Home() {
  return <BookLanding />
}
