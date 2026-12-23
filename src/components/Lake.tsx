'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import styles from './Lake.module.css'

// The boat sits at 74% across the art. Its reflection begins 65% down.
function LakeLights() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const lights = Array.from({ length: 110 }, (_, i) => ({
      x: i < 60 ? 0.74 + (Math.random() - 0.5) * 0.53 : Math.random(),
      y: i < 60 ? 0.24 + Math.random() * 0.39 : Math.random() * 0.4,
      phase: Math.random() * Math.PI * 2,
      radius: Math.random() ** 3 * 1.65 + 0.45,
    }))
    let frame = 0
    let previous = 0
    let inView = false
    let width = 0
    let height = 0
    const waves: { x: number; y: number; start: number }[] = []

    function ripple(event: PointerEvent) {
      if (!canvas || reduced.matches) return
      const rect = canvas.getBoundingClientRect()
      const y = event.clientY - rect.top
      if (y < rect.height * 0.66) return
      waves.push({ x: event.clientX - rect.left, y, start: performance.now() })
      if (waves.length > 5) waves.shift()
    }

    function draw(time: number) {
      if (!context) return
      frame = requestAnimationFrame(draw)
      if (time - previous < 1000 / 30) return
      previous = time
      const t = time / 1000
      context.clearRect(0, 0, width, height)
      context.fillStyle = '#fff9df'
      for (const { x, y, phase, radius } of lights) {
        const alpha = (1 + Math.sin(t * 0.96 + phase * 3)) * 0.4
        const px = width * x + 11 * Math.cos(t * 0.38 + phase)
        const py = height * y + 12 * Math.sin(t * 0.56 + phase)
        context.globalAlpha = alpha
        context.beginPath()
        context.arc(px, py, radius, 0, Math.PI * 2)
        context.fill()
        context.globalAlpha = alpha * 0.11
        context.beginPath()
        context.arc(px, py, radius * 3, 0, Math.PI * 2)
        context.fill()
      }

      // Project narrow rings across the surface, including taps below the hull.
      context.strokeStyle = '#d6efff'
      const ring = (x: number, y: number, age: number, size: number, end = Math.PI * 2) => {
        const radius = size * (0.22 + 0.78 * age)
        context.globalAlpha = 0.31 * Math.sin(age * Math.PI) ** 2
        context.beginPath()
        context.ellipse(x, y, radius, radius * 0.082, 0, 0, end)
        context.stroke()
      }
      // Only the near half is visible. The far side is hidden by the hull.
      for (let i = 0; i < 3; i++)
        ring(width * 0.735, height * 0.647, (t / 9 + i / 3) % 1, width * 0.29, Math.PI)
      while (waves.length && time - waves[0].start > 2400) waves.shift()
      for (const wave of waves) {
        const age = (time - wave.start) / 2400
        if (age >= 0) ring(wave.x, wave.y, age, 165)
        if (age > 0.16) ring(wave.x, wave.y, age - 0.16, 165)
      }
    }

    const resize = new ResizeObserver(([entry]) => {
      width = entry.contentRect.width
      height = entry.contentRect.height
      const ratio = Math.min(window.devicePixelRatio, 1.5)
      canvas.width = width * ratio
      canvas.height = height * ratio
      context.scale(ratio, ratio)
    })
    const update = () => {
      cancelAnimationFrame(frame)
      if (inView && !reduced.matches && !document.hidden) frame = requestAnimationFrame(draw)
      else context.clearRect(0, 0, width, height)
    }
    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      update()
    })
    resize.observe(canvas)
    visibility.observe(canvas)
    reduced.addEventListener('change', update)
    document.addEventListener('visibilitychange', update)
    canvas.addEventListener('pointerdown', ripple)
    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      visibility.disconnect()
      reduced.removeEventListener('change', update)
      document.removeEventListener('visibilitychange', update)
      canvas.removeEventListener('pointerdown', ripple)
    }
  }, [])

  return <canvas ref={ref} aria-hidden="true" />
}

export function Lake() {
  const recording = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)

  function toggleSound() {
    const audio = recording.current
    if (!audio) return
    if (!audio.paused) return audio.pause()
    setFailed(false)
    audio.play().catch(error => {
      if (error.name !== 'AbortError') setFailed(true)
    })
  }

  return (
    <>
      <div className={styles.lake} aria-hidden="true">
        <Image src="/paper-boat.webp" width={1672} height={941} alt="" unoptimized preload />
        <LakeLights />
      </div>
      <audio
        ref={recording}
        loop
        preload="none"
        src="/lake.mp3"
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button
        type="button"
        className={styles.sound}
        onClick={toggleSound}
        aria-label="Lake ambience"
        aria-pressed={playing}
      >
        <span aria-hidden="true">
          {[5, 10, 17, 9, 21, 13, 6].map(height => (
            <i key={height} style={{ height }} />
          ))}
        </span>
        {failed ? 'Retry sound' : playing ? 'Sound on' : 'Sound off'}
      </button>
    </>
  )
}
