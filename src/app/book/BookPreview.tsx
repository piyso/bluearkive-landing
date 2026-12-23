'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ArrowDown,
  Pause,
  Play,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  X,
} from 'lucide-react'
import { Notebook } from '@/components/book/Notebook'
import { PageCurl, paintPages } from '@/components/book/PageCurl'
import { ease, smooth } from '@/components/book/motion'
import type { State } from '@/components/book/player'
import s from './preview.module.css'

type Chapter = { id: string; title: string; content: ReactNode }

function Brand() {
  return (
    <span className={s.brand}>
      <Image src="/logo.svg" alt="" width="48" height="48" unoptimized />
      BlueArkive
    </span>
  )
}

export function BookPreview({ chapters }: { chapters: Chapter[] }) {
  const scene = useRef<HTMLDivElement>(null)
  const deck = useRef<HTMLDivElement>(null)
  const [stop, setStop] = useState(0)
  const [detail, setDetail] = useState(false)
  const [paused, setPaused] = useState(false)
  const [replay, setReplay] = useState(0)
  const [state, setState] = useState<State>('loading')
  const view = detail ? 'detail' : stop ? 'spread' : 'cover'
  const page = Math.max(0, stop - 1)
  const last = chapters.length + 1

  function go(target: number) {
    const next = Math.max(0, Math.min(last, target))
    setDetail(false)
    setPaused(false)
    setStop(next)
    window.scrollTo({
      top: next * (scene.current?.clientHeight || window.innerHeight),
      behavior: 'instant',
    })
  }

  useEffect(() => {
    // The document owns scrolling. Mouse wheels, trackpads and native page keys
    // all address the same stops without intercepting wheel or touch events.
    const height = () => scene.current?.clientHeight || window.innerHeight
    let current = -1
    function read() {
      const next = Math.max(0, Math.min(last, Math.round(window.scrollY / height())))
      if (next === current) return
      current = next
      setStop(next)
      setPaused(false)
      setDetail(false)
    }
    function key(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey) return
      if ((event.target as HTMLElement).closest('input,textarea,select,[contenteditable]')) return
      let next
      if (event.key === 'Escape' || event.key === 'Home') next = 0
      else if (event.key === 'End') next = last
      else if (event.key === 'ArrowRight' || event.key === 'PageDown') next = current + 1
      else if (event.key === 'ArrowLeft' || event.key === 'PageUp') next = current - 1
      if (next === undefined) return
      event.preventDefault()
      setPaused(false)
      setDetail(false)
      window.scrollTo({ top: Math.max(0, Math.min(last, next)) * height(), behavior: 'instant' })
      read()
    }
    function resize() {
      window.scrollTo({ top: current * height(), behavior: 'instant' })
    }
    read()
    window.addEventListener('scroll', read, { passive: true })
    window.addEventListener('resize', resize)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('scroll', read)
      window.removeEventListener('resize', resize)
      window.removeEventListener('keydown', key)
    }
  }, [last])

  function draw(opening: number, leaf: number, zoom: number) {
    const node = scene.current
    const pages = deck.current
    if (!node || !pages) return
    const retreat = Math.max(smooth(opening, 0, 0.32), ease(zoom, 0, 0.85))
    node.style.setProperty('--focus', smooth(opening, 0, 0.59).toFixed(4))
    node.style.setProperty('--home', String(1 - retreat))
    node.style.setProperty(
      '--copy',
      String(1 - Math.max(ease(opening, 0, 0.153), ease(zoom, 0, 0.42)))
    )
    const enter = smooth(leaf, 0.54, 0.93)
    pages.style.visibility = leaf > 0.54 ? 'visible' : 'hidden'
    pages.style.opacity = String(enter)
    pages.style.transform =
      leaf < 1 ? 'translateX(' + 8 * (1 - enter) + '%) scale(' + (0.85 + 0.15 * enter) + ')' : ''
    if (leaf > 0.54) paintPages(pages, leaf)
  }

  useEffect(() => {
    if (state === 'fallback') draw(Number(stop > 0), page, Number(detail))
  }, [state, stop, page, detail])

  const reading = state === 'reading'
  const Zoom = detail ? ZoomOut : ZoomIn
  const Playback = reading ? RotateCcw : paused ? Play : Pause
  const action = reading ? 'Replay opening' : paused ? 'Resume animation' : 'Pause animation'

  return (
    <main className={s.story} aria-label="BlueArkive">
      <div className={s.stops} aria-hidden="true">
        {['hero', 'notebook', ...chapters.map(c => c.id)].map(id => (
          <div key={id} id={id} />
        ))}
      </div>
      <div className={s.preview} ref={scene}>
        <div className={s.forest} aria-hidden="true" />
        <div className={s.object} inert={page > 0}>
          <Notebook
            view={view}
            page={page}
            paused={paused}
            replay={replay}
            onToggle={() => go(stop ? 0 : 1)}
            onStateChange={setState}
            onProgress={draw}
          />
        </div>
        <div className={s.hero} inert={stop > 0 || detail}>
          <header className={s.header}>
            <a
              href="#hero"
              aria-label="BlueArkive home"
              onClick={e => {
                e.preventDefault()
                go(0)
              }}
            >
              <Brand />
            </a>
            <nav aria-label="Main navigation">
              {chapters.map(({ id, title }, i) => (
                <a
                  key={id}
                  href={'#' + id}
                  onClick={e => {
                    e.preventDefault()
                    go(i + 2)
                  }}
                >
                  {title}
                </a>
              ))}
            </nav>
            <Link className={s.access} href="/apply">
              Request access <ArrowUpRight size={18} />
            </Link>
          </header>
          <section className={s.intro} aria-labelledby="headline">
            <h1 id="headline">
              A <em>memory</em> for
              <br />
              your meetings.
            </h1>
            <p>
              Turn meetings into searchable notes,
              <br />
              decisions, and next steps.
            </p>
            <Link className={s.cta} href="/apply">
              Get early access <ArrowRight strokeWidth={1.7} />
            </Link>
          </section>
        </div>
        <div className={s.controls} inert={page > 0}>
          {stop || detail ? (
            <button type="button" onClick={() => go(0)} aria-label="Close notebook">
              <X size={17} />
              Close
            </button>
          ) : null}
          <button className={s.scroll} type="button" onClick={() => go(stop ? 2 : 1)}>
            {stop ? 'Scroll to read' : 'Scroll to open'} <ArrowDown size={16} />
          </button>
          <div className={s.tools}>
            <button
              type="button"
              title={detail ? 'Full cover' : 'Cover detail'}
              aria-label={detail ? 'Full cover' : 'Cover detail'}
              aria-pressed={detail}
              onClick={() => {
                go(0)
                setDetail(!detail)
              }}
            >
              <Zoom size={18} />
            </button>
            {(state === 'active' || reading) && (
              <button
                type="button"
                title={action}
                aria-label={action}
                onClick={() => {
                  if (reading) setReplay(n => n + 1)
                  else setPaused(v => !v)
                }}
              >
                <Playback size={16} />
              </button>
            )}
          </div>
        </div>
        <div ref={deck} className={s.deck} inert={!page} aria-label="Notebook pages">
          {chapters.map(({ id, title, content }, i) => (
            <article
              key={id}
              className={s.sheet}
              style={{ zIndex: chapters.length - i }}
              inert={page !== i + 1}
              aria-label={title}
            >
              <header className={s.runningHead}>
                <button onClick={() => go(0)} aria-label="Return to cover">
                  <Brand />
                </button>
                <span>{title}</span>
                <button onClick={() => go(0)} aria-label="Close book">
                  <X size={22} />
                </button>
              </header>
              <div className={s.body}>{content}</div>
              <footer className={s.folio}>
                <button onClick={() => go(i + 1)}>
                  <ArrowLeft size={18} />
                  {chapters[i - 1]?.title ?? 'Notebook'}
                </button>
                <span>
                  {String(i + 1).padStart(2, '0')} <i /> {String(chapters.length).padStart(2, '0')}
                </span>
                <button onClick={() => go(i + 2 === last ? 0 : i + 3)}>
                  {chapters[i + 1]?.title ?? 'Back to cover'} <ArrowRight size={18} />
                </button>
              </footer>
            </article>
          ))}
          <PageCurl />
        </div>
      </div>
    </main>
  )
}
