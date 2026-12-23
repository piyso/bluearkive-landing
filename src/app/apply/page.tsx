import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { Brand } from '@/components/Brand'
import { MembershipApplication } from '@/components/MembershipApplication'
import s from './apply.module.css'

export const metadata = { title: 'Request access — BlueArkive' }

export default async function ApplyPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>
}) {
  const demo = (await searchParams).type === 'demo'
  return (
    <main className={s.page}>
      <nav>
        <Brand />
        <Link className="text-link" href="/">
          <ArrowLeft size={17} /> Back home
        </Link>
      </nav>
      <div className={s.body}>
        <MembershipApplication key={String(demo)} initialForm={demo ? 'demo' : 'access'} />
      </div>
    </main>
  )
}
