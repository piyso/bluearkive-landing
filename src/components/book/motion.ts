export type View = 'cover' | 'detail' | 'spread'

export type Frame = {
  opening: number
  velocity: number
  page: number
  zoom: number
  time: number
  tiltX: number
  tiltY: number
}

export function startFrame(): Frame {
  return { opening: 0, velocity: 0, page: 0, zoom: 0, time: 0, tiltX: 0, tiltY: 0 }
}

export function ease(x: number, start = 0, end = 1) {
  const t = Math.max(0, Math.min(1, (x - start) / (end - start)))
  return t * t * (3 - 2 * t)
}

// Zero velocity and acceleration at both ends of a camera move.
export function smooth(x: number, start: number, end: number) {
  const t = Math.max(0, Math.min(1, (x - start) / (end - start)))
  return t * t * t * (10 + t * (6 * t - 15))
}

export function mix(a: number, b: number, t: number) {
  return a + (b - a) * t
}

function step(value: number, target: number, increment: number) {
  return value < target ? Math.min(target, value + increment) : Math.max(target, value - increment)
}

export const openingSeconds = 3.16
const closingSeconds = 1.95

// The page geometry is a function of a single playhead. On a mid-turn reversal,
// brake before travelling in the other direction, preserving the current fold.
function travel(frame: Frame, open: number, dt: number) {
  if (!dt || frame.opening === open) return
  const target = open ? 1 / openingSeconds : -1 / closingSeconds
  const velocity = frame.opening === 0 || frame.opening === 1 ? target : frame.velocity
  const ramp = Math.min(dt, Math.abs(target - velocity) / 6)
  const next = step(velocity, target, 6 * ramp)
  const delta = ramp * (velocity + next) * 0.5 + (dt - ramp) * target
  frame.opening = Math.min(1, Math.max(0, frame.opening + delta))
  frame.velocity = frame.opening === 0 || frame.opening === 1 ? 0 : next
}

export function advance(
  frame: Frame,
  view: View,
  dt: number,
  x: number,
  y: number,
  reduced: boolean,
  page = 0
) {
  const open = Number(view === 'spread')
  const detail = Number(view === 'detail')
  const destination = open ? page : 0
  if (reduced) {
    Object.assign(frame, startFrame(), { opening: open, zoom: detail, page: destination })
    return false
  }
  // First open the case, then approach the right page, then turn the
  // full-screen leaves. Reverse the order on the way back to the forest.
  if (frame.page || (destination && frame.opening === 1)) {
    const gap = Math.abs(destination - frame.page)
    const duration = frame.page < 1 || (frame.page === 1 && !destination) ? 1.12 : 0.93
    const rate = Math.max(1, gap * 1.65 - 0.65)
    frame.page = step(frame.page, destination, (dt * rate) / duration)
    return frame.page !== destination || !open
  }
  if (!detail || !frame.opening) frame.zoom = step(frame.zoom, detail, dt / 0.85)
  if (!frame.zoom)
    travel(frame, open, dt * (destination ? Math.min(3, 1.35 + destination * 0.5) : 1))

  // Let the float run into the first beat, then take the air out of the
  // leaves as the front board picks them up. Keep the reading pose still.
  if (frame.opening < 1) frame.time += dt
  if (!frame.opening && dt) {
    const follow = 1 - Math.exp(-5 * dt)
    frame.tiltX = mix(frame.tiltX, x, follow)
    frame.tiltY = mix(frame.tiltY, y, follow)
  }
  return !(frame.opening === 1 && open && !destination)
}

const { sin, cos, PI } = Math
export const openAngle = PI - 0.066

export function pose({ opening: p, zoom, time, tiltX, tiltY }: Frame) {
  const headOn = smooth(p, 0, 0.756)
  const detail = ease(zoom)
  const phase = time * 0.91
  const gust = ((time + 6.8) % 9.4) / 2.36
  const breeze = gust < 1 ? sin(PI * gust) ** 2 * (1 - ease(p, 0.01, 0.18)) : 0
  const restingAngle = 0.072 + 0.142 * breeze
  const unfold = ease(p, 0.012, 0.492)
  // The case travels a little beyond the binding's resting angle. The cloth
  // brings it back under tension while the first leaf is still in flight.
  const flex = 0.035 * (smooth(p, 0.358, 0.495) - smooth(p, 0.495, 0.63))
  const angle = mix(restingAngle, openAngle, unfold) + flex
  const yaw = -0.591 + 0.033 * sin(phase * 0.79) + tiltX * 0.107
  const pitch = 0.714 + 0.028 * cos(phase * 0.78) + tiltY * 0.068
  const roll = -0.148 + 0.018 * sin(phase * 0.8)
  const swing = sin(PI * unfold)
  return {
    p,
    time,
    detail,
    headOn,
    breeze,
    restingAngle,
    unfold,
    angle,
    yaw: mix(mix(yaw, -0.033, headOn) + 0.087 * swing, -0.17 + tiltX * 0.17, detail),
    pitch: mix(mix(pitch, 0.136, ease(p, 0, 0.541)), 0.266 + tiltY * 0.12, detail),
    roll: mix(roll, -0.004, ease(p, 0, 0.63)) - 0.028 * swing,
    lift: (1 - headOn) * 0.014 * sin(phase),
    distance: mix(6.6, 6.15, headOn),
  }
}

export type Pose = ReturnType<typeof pose>
