import { Group } from 'three'
import {
  distribute,
  pageColumns as columns,
  pageRows as rows,
  paperDepth,
  paperHeight,
  paperWidth,
  rounding,
  surface,
} from './binding'
import type { Finishes } from './materials'
import { ease, mix, type Pose } from './motion'

const { sin, cos, PI, exp } = Math

// In stack order, starting with the sheet carrying the meeting notes.
// Offsets are fractions of the entire opening, including the ink reveal.
const turns = [
  { release: 0.386, duration: 0.355, drag: 0.208, skew: 0.061 },
  { release: 0.242, duration: 0.347, drag: 0.184, skew: -0.052 },
  { release: 0.114, duration: 0.371, drag: 0.166, skew: 0.044 },
]

export function leaves(root: Group, materials: Finishes) {
  const sheets = materials.sheets.map((pair, i) => {
    const sheet = surface(root, pair, columns, rows)
    sheet.mesh.name = 'Leaf ' + (i + 1)
    const { release, duration, drag, skew } = turns[i]
    const layer = turns.length - i
    const width = paperWidth - 0.0055 * layer
    const profile = Array.from({ length: columns + 1 }, (_, j) => {
      const u = distribute(j / columns)
      const x = u * width
      return {
        u,
        step: j ? x - width * distribute((j - 1) / columns) : 0,
        length: paperHeight - 0.002 * layer - rounding(x, width, 0.026),
        depth: paperDepth(x) - layer * (0.0014 + 0.0009 * sin(PI * u)),
        lag: drag * cos(PI * u),
        corner: u ** 3.6,
        shade: 1 - 0.5 * exp(-u * 18),
        attach: ease(u, 0, 0.07),
      }
    })

    // A moving bend travels from the gutter to the free edge. At the crest the
    // inside of the page is already falling while the outside is still rising.
    let previous = -1
    function turn({ p, time, restingAngle, breeze, angle: cover }: Pose) {
      const clock = Math.max(0, Math.min(1.5, (p - release) / duration))
      if (clock === previous && !breeze) return
      previous = breeze ? -1 : clock
      const drift = sin(time * 5 - i * 0.93)
      const start = (restingAngle * (i + 1)) / 4 + 0.014 * drift * breeze
      const flutter = 0.086 * breeze * (0.7 + 0.3 * drift)
      const travelling = ease(clock, 0, 0.47)
      const peel = ease(clock, 0, 0.21) * (1 - ease(clock, 0.21, 0.55))
      const landing = ease(clock, 0.3, 1)
      let x = 0,
        z = 0,
        last = 0
      let twist = 0,
        cornerLift = 0,
        recoil = 0

      sheet.update((column, v) => {
        const section = profile[Math.round(column * columns)]
        const { u, step } = section
        if (!u) {
          x = z = 0
          twist = skew * (0.5 - v)
          const leading = skew > 0 ? 1 - v : v
          cornerLift = flutter * (1 - v) ** 3.75 + peel * (0.19 + 0.43 * leading ** 2)
          // The outer corner springs off the air cushion once after contact.
          const after = (clock - (1 + drag - twist)) / 0.218
          recoil = after > 0 && after < 1 ? 0.043 * sin(PI * after) ** 2 : 0
        }

        const q = ease(clock + travelling * (section.lag + twist * u))
        const curl = (cornerLift - recoil) * section.corner
        const angle =
          mix(start, cover, q) +
          (curl > 0 ? (cover - start) * (1 - q) * Math.tanh(curl / (cover - start)) : curl)

        // Integrate unit tangents at segment midpoints. A printed line keeps
        // its length as the sheet rolls through vertical and turns face down.
        if (u) {
          const mid = 0.5 * (last + angle)
          x += step * cos(mid)
          z += step * sin(mid)
        }
        last = angle
        const offset = mix(0.0014 * (i - 1), section.depth, landing)
        return [
          x - sin(angle) * offset * section.attach,
          (1 - 2 * v) * section.length,
          z + cos(angle) * offset,
          u,
          v,
          section.shade - 0.11 * section.corner * (1 - q),
        ]
      })
    }
    return { turn, geometry: sheet.mesh.geometry }
  })
  const tail = surface(root, materials.silk, 6, 48)
  tail.mesh.name = 'Bookmark'

  function update(state: Pose) {
    for (const sheet of sheets) sheet.turn(state)
    const { p, time } = state
    // The loose end of the silk follows the movement at the joint a beat later.
    const shift = ease(p, 0.13, 0.82)
    tail.update((u, v) => {
      const delayed = p - 0.071 * v
      const late = ease(delayed, 0.18, 0.87)
      // The binding pulls the silk to the right. Inertia briefly leaves the
      // free end behind, then it swings past and settles below the gutter.
      const trailing = ease(delayed, 0.045, 0.18) - ease(delayed, 0.18, 0.31)
      const swing = ease(delayed, 0.28, 0.411) - ease(delayed, 0.411, 0.619)
      const sway = (0.031 * swing - 0.06 * trailing) * v
      const breeze = sin(4.5 * v - 1.36 * time) * 0.032 * (1 - late)
      const twist =
        -0.36 +
        0.44 * sin(4.8 * v - 1.04 + sin(1.28 * time) * 0.48 * (1 - shift)) +
        0.31 * sin(PI * late) +
        5 * sway
      const across = (u - 0.5) * 0.041
      const x =
        mix(0.096, 0.008, shift) +
        (mix(0.04, -0.07, late) + breeze) * v +
        0.06 * sin(PI * late) * v +
        0.015 * sin(5.5 * v) +
        sway
      const y = -0.458 - mix(0.21, 0.103, shift) * v - 0.012 * (u - 0.5) * v ** 6
      const z = -0.029 - 0.022 * v + 0.046 * sin(PI * v + late * 0.8) * v - 0.041 * shift * (1 - v)
      // Preserve the weave scale as the book draws the ribbon back in.
      const silkV = mix(v, 1, shift * 0.51)
      return [
        x + across * cos(twist),
        y,
        z + across * sin(twist),
        u,
        silkV,
        0.95 - 0.68 * exp(-v * 9),
      ]
    })
  }
  return { update, pages: sheets.map(sheet => sheet.geometry) }
}
