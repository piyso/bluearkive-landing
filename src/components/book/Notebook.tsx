'use client'

import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { Playback, State, mount } from './player'
import styles from './Notebook.module.css'

type Props = Pick<Playback, 'view'> &
  Partial<Omit<Playback, 'view'>> & {
    onToggle: () => void
    onStateChange?: (state: State) => void
    onProgress?: (opening: number, page: number, zoom: number) => void
  }

// The transparent object can be composed over a different scene without
// importing the preview's backdrop, caption or playback controls.
export function Notebook({
  view,
  paused = false,
  replay = 0,
  page = 0,
  onToggle,
  onStateChange,
  onProgress,
}: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const player = useRef<ReturnType<typeof mount>>(undefined)
  const [state, setState] = useState<State>('loading')
  const update = useEffectEvent((next: State) => {
    setState(next)
    onStateChange?.(next)
  })
  const progress = useEffectEvent((opening: number, leaf: number, zoom: number) =>
    onProgress?.(opening, leaf, zoom)
  )
  const playback = useEffectEvent(() => ({ view, paused, replay, page }))

  useEffect(() => {
    let cancelled = false
    import('./player')
      .then(({ mount }) => {
        if (cancelled || !canvas.current) return
        player.current = mount(canvas.current, update, progress)
        player.current?.set(playback())
      })
      .catch(() => {
        if (!cancelled) update('fallback')
      })
    return () => {
      cancelled = true
      player.current?.dispose()
      player.current = undefined
    }
  }, [])

  useEffect(() => {
    player.current?.set({ view, paused, replay, page })
  }, [view, paused, replay, page])

  const poster = state === 'loading' || state === 'fallback'
  const open = view === 'spread'
  return (
    <div className={styles.stage} data-view={state === 'loading' ? 'cover' : view}>
      {poster && <div className={styles.poster} aria-hidden="true" />}
      <canvas ref={canvas} className={styles.scene} data-ready={!poster} aria-hidden="true" />
      <button
        type="button"
        className={styles.target}
        onClick={onToggle}
        aria-label={open ? 'Close the notebook' : 'Open the notebook'}
        aria-expanded={open}
      />
      <span className={styles.description} aria-live="polite">
        {open
          ? 'Sample meeting notes. Product Standup, Sprint 24. Maya Patel at 2 minutes 45 seconds. “Let’s keep 4px but bump the component padding from 12px to 16px.” Decision. Keep the 4 px grid. Increase padding from 12 px to 16 px.'
          : view === 'detail'
            ? 'The BlueArkive orb and two curved arcs inlaid in rippled blue linen.'
            : 'A floating blue linen notebook.'}
      </span>
    </div>
  )
}
