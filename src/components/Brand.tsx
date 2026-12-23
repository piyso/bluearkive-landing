import Link from 'next/link'
import Image from 'next/image'

export function Brand({ home = false }: { home?: boolean }) {
  return (
    <Link className="brand" href={home ? '#hero' : '/'} aria-label="BlueArkive home">
      <Image src="/boat.svg" alt="" width={40} height={31} />
      BlueArkive
    </Link>
  )
}
