import { useId } from 'react'
import { ease, mix } from './motion'

// The printed face stays live HTML. The moving boundary is a bowed crease,
// sampled at the same points for the clipped face, verso and cast shadow.
export function paintPages(deck: HTMLElement, position: number) {
  const sheets = deck.children
  const count = sheets.length - 1
  const page = Math.max(0, Math.min(count - 1, position - 1))
  const index = Math.floor(page)
  const t = ease(page - index)
  for (let i = 0; i < count; i++) {
    const sheet = sheets[i] as HTMLElement
    const visible = i === index || (i === index + 1 && t > 0)
    sheet.style.visibility = visible ? 'visible' : 'hidden'
    if (!visible || i !== index || !t) sheet.style.clipPath = ''
  }

  const curl = sheets[count] as SVGSVGElement
  curl.style.visibility = t ? 'visible' : 'hidden'
  if (!t) return
  const lift = Math.sin(Math.PI * t)
  const center = 1000 * (1 - t)
  const tilt = lift * (134 - 95 * t)
  const radius = Math.min(365 * lift, 875 * t)
  const rim: string[] = []
  const back: string[] = []
  const shadow: string[] = []
  const cut = ['0% 0%']
  for (let j = 0; j <= 28; j++) {
    const y = j / 28
    const x = center + tilt * (1 - 2 * y) + lift * Math.sin(Math.PI * y) * 42
    const width = radius * (0.7 + 0.5 * y) * ease(t + y * 0.14, 0.02, 0.25)
    rim.push(x + ' ' + y * 1000)
    back.unshift(x - width + ' ' + (y * 1000 - lift * 152 * y ** 5))
    shadow.unshift(x + lift * 152 + ' ' + y * 1000)
    cut.push(x / 10 + '% ' + y * 100 + '%')
  }
  cut.push('0% 100%')
  const surface = sheets[index] as HTMLElement
  surface.style.clipPath = 'polygon(' + cut.join(',') + ')'
  const paths = curl.querySelectorAll('path')
  const line = 'M' + rim.join(' L')
  paths[0].setAttribute('d', line + ' L' + shadow.join(' L') + ' Z')
  paths[1].setAttribute('d', line + ' L' + back.join(' L') + ' Z')
  paths[2].setAttribute('d', line)
  const gradients = curl.querySelectorAll('linearGradient')
  for (let i = 0; i < gradients.length; i++) {
    const span = i ? radius : 152 * lift
    const start = center + 27 - (i ? span : 0)
    gradients[i].setAttribute('x1', String(start))
    gradients[i].setAttribute('x2', String(start + span))
    gradients[i].setAttribute('y2', String(500 + (2 * tilt * span) / 1000))
  }
  curl.style.opacity = String(mix(0, 1, ease(lift, 0, 0.15)))
}

export function PageCurl() {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  return (
    <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={id + 'shadow'} y1="500" gradientUnits="userSpaceOnUse">
          <stop stopColor="#21190f" stopOpacity=".36" />
          <stop offset=".36" stopColor="#322511" stopOpacity=".14" />
          <stop offset="1" stopColor="#352c1d" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id + 'paper'} y1="500" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ede8da" />
          <stop offset=".23" stopColor="#fcf9ee" />
          <stop offset=".52" stopColor="#fffef6" />
          <stop offset=".76" stopColor="#eee8d8" />
          <stop offset=".94" stopColor="#cdc7b9" />
          <stop offset="1" stopColor="#afa798" />
        </linearGradient>
      </defs>
      <path fill={'url(#' + id + 'shadow)'} />
      <path fill={'url(#' + id + 'paper)'} stroke="#a4987b" strokeOpacity=".18" />
      <path fill="none" stroke="#fffcef" strokeWidth="1.3" />
    </svg>
  )
}
