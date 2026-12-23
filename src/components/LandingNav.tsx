'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Menu, X } from 'lucide-react'
import { Brand } from './Brand'
import styles from './LandingNav.module.css'

export function LandingNav() {
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)

  return (
    <header
      className={styles.header}
      onKeyDown={e => {
        if (e.key === 'Escape' && open) {
          setOpen(false)
          button.current?.focus()
        }
      }}
      onBlur={e => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
    >
      <Brand home />
      <button
        ref={button}
        type="button"
        className={styles.toggle}
        aria-controls="navigation"
        aria-expanded={open}
        aria-label={open ? 'Close menu' : 'Open menu'}
        onClick={() => setOpen(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
      <nav
        id="navigation"
        aria-label="Main navigation"
        className={styles.nav}
        data-open={open}
        onClick={() => setOpen(false)}
      >
        <a href="#features">How it works</a>
        <a href="#trust">Privacy</a>
        <a href="#pricing">Pricing</a>
        <a href="#faq">FAQ</a>
      </nav>
      <Link href="/apply" className={styles.access}>
        Request access <ArrowUpRight size={17} />
      </Link>
    </header>
  )
}
