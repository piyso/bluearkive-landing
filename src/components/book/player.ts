import { PCFShadowMap, WebGLRenderer } from 'three'
import { finishes, loadStock } from './materials'
import { notebook } from './model'
import { advance, startFrame, type View } from './motion'

export type Playback = { view: View; paused: boolean; replay: number; page: number }
export type State = 'loading' | 'fallback' | 'active' | 'reading' | 'inside' | 'reduced'

export function mount(
  canvas: HTMLCanvasElement,
  notify: (state: State) => void,
  onProgress: (opening: number, page: number, zoom: number) => void
) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!context) {
    notify('fallback')
    return
  }

  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const frame = startFrame()
  let model: ReturnType<typeof notebook> | undefined
  let playback: Playback = { view: 'cover', paused: false, replay: 0, page: 0 }
  let visible = true,
    disposed = false,
    lost = false
  let width = 0,
    height = 0,
    request = 0,
    previous = 0
  let pointerX = 0,
    pointerY = 0
  let state: State = 'loading'
  let lastOpening = -1,
    lastPage = -1,
    lastZoom = -1
  let rewinding = false
  let slowFrames = 0,
    pixelBudget = 2900000

  function report(next: State) {
    if (state === next) return
    state = next
    notify(next)
  }

  function stop() {
    cancelAnimationFrame(request)
    previous = request = 0
  }

  function draw(now: number) {
    request = 0
    if (!model || !width || !height || !visible || document.hidden || disposed || lost) return
    const { view, paused } = playback
    const idle =
      !frame.opening &&
      view === 'cover' &&
      !frame.zoom &&
      Math.abs(pointerX - frame.tiltX) + Math.abs(pointerY - frame.tiltY) < 0.01
    // The slow float needs fewer draws than the page turn or pointer response.
    const elapsed = previous ? now - previous : 0
    const turning = frame.opening > 0 || view === 'spread'
    if (previous && !turning && elapsed < (idle ? 31 : 15)) {
      request = requestAnimationFrame(draw)
      return
    }
    previous = now
    const dt = paused ? 0 : Math.min(0.1, elapsed / 1000)
    if (reduced.matches) rewinding = false
    const moving = advance(
      frame,
      rewinding ? 'cover' : view,
      dt,
      pointerX,
      pointerY,
      reduced.matches,
      playback.page
    )
    if (!frame.opening) rewinding = false

    // Only reduce resolution after sustained frame pressure. The settled pages
    // and paused close-ups always use the full reading resolution.
    slowFrames = elapsed > 47 ? slowFrames + 1 : 0
    if (slowFrames === 8) {
      pixelBudget = Math.max(1100000, pixelBudget * 0.68)
      slowFrames = 0
    }
    const maxPixels = moving && !paused ? pixelBudget : 4600000
    const density = Math.min(2, window.devicePixelRatio, Math.sqrt(maxPixels / (width * height)))
    const w = Math.round(width * density),
      h = Math.round(height * density)
    if (frame.page < 1) {
      if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false)
      model.update(frame, width, height)
      renderer.render(model.scene, model.camera)
    }
    if (frame.opening !== lastOpening || frame.page !== lastPage || frame.zoom !== lastZoom) {
      lastOpening = frame.opening
      lastPage = frame.page
      lastZoom = frame.zoom
      onProgress(frame.opening, frame.page, frame.zoom)
    }
    report(reduced.matches ? 'reduced' : moving ? 'active' : frame.page ? 'inside' : 'reading')
    if (moving && !paused) request = requestAnimationFrame(draw)
  }

  function refresh() {
    stop()
    if (!disposed && !lost && visible && !document.hidden) request = requestAnimationFrame(draw)
  }

  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    if (!width || !height) return
    pixelBudget = 2900000
    refresh()
  }

  function pointer(event: PointerEvent) {
    if (reduced.matches || playback.paused || frame.opening > 0) return
    const box = canvas.getBoundingClientRect()
    pointerX = ((event.clientX - box.left) * 2) / box.width - 1
    pointerY = ((event.clientY - box.top) * 2) / box.height - 1
  }

  function center() {
    pointerX = pointerY = 0
  }

  function contextLost(event: Event) {
    event.preventDefault()
    lost = true
    stop()
    report('fallback')
  }

  function restored() {
    lost = false
    resize()
  }

  const area = canvas.parentElement!
  const size = new ResizeObserver(resize)
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    refresh()
  })
  size.observe(canvas)
  intersection.observe(canvas)
  reduced.addEventListener('change', refresh)
  document.addEventListener('visibilitychange', refresh)
  canvas.addEventListener('webglcontextlost', contextLost)
  canvas.addEventListener('webglcontextrestored', restored)
  area.addEventListener('pointermove', pointer)
  area.addEventListener('pointerleave', center)

  function dispose() {
    if (disposed) return
    disposed = true
    stop()
    size.disconnect()
    intersection.disconnect()
    reduced.removeEventListener('change', refresh)
    document.removeEventListener('visibilitychange', refresh)
    area.removeEventListener('pointermove', pointer)
    area.removeEventListener('pointerleave', center)
    canvas.removeEventListener('webglcontextlost', contextLost)
    canvas.removeEventListener('webglcontextrestored', restored)
    model?.dispose()
    renderer.dispose()
  }

  loadStock(renderer.capabilities.getMaxAnisotropy())
    .then(stock => {
      if (disposed) {
        Object.values(stock).forEach(texture => texture.dispose())
        return
      }
      model = notebook(finishes(stock))
      // A click on the loading poster should play the whole opening.
      resize()
    })
    .catch(() => {
      if (!disposed) report('fallback')
      dispose()
    })

  return {
    set(next: Playback) {
      if (next.view !== 'spread' || next.page || reduced.matches) rewinding = false
      else if (next.replay !== playback.replay) rewinding = true
      playback = next
      refresh()
    },
    dispose,
  }
}
