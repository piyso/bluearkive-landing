import { BufferAttribute, DynamicDrawUsage, type PlaneGeometry } from 'three'
import type { Pose } from './motion'

// Facing points have the same coordinates in the cut sheet. Estimate the
// loss of skylight between them from their separation and facing normals.
// A leaf has two exposures: closing the gap on one side lights the other.
export function paperContact(pages: PlaneGeometry[]) {
  const layers = pages.map(page => {
    const { position, normal } = page.attributes
    const contact = new BufferAttribute(new Float32Array(position.count * 2), 2)
    contact.setUsage(DynamicDrawUsage)
    page.setAttribute('contact', contact)
    return { position, normal, contact }
  })

  let previous = -1
  return ({ angle, p, breeze }: Pose) => {
    if (previous === p && !breeze) return
    previous = breeze ? -1 : p
    for (let j = 1; j < layers.length; j++) {
      const a = layers[j - 1]
      const b = layers[j]
      // The front endpaper is in the moving board's local coordinates.
      const board = j === layers.length - 1
      const c = board ? Math.cos(angle) : 1
      const s = board ? Math.sin(angle) : 0
      for (let i = 0; i < a.position.count; i++) {
        const x = b.position.getX(i)
        const z = b.position.getZ(i)
        const dx = x * c - z * s - a.position.getX(i)
        const dz = x * s + z * c - a.position.getZ(i)
        const distance = Math.sqrt(dx * dx + dz * dz + 0.00001)
        const shade = 0.56 / (distance * (1 + 10 * distance))
        const face = dx * a.normal.getX(i) + dz * a.normal.getZ(i)
        const reverse = (dx * c + dz * s) * b.normal.getX(i) + (dz * c - dx * s) * b.normal.getZ(i)
        a.contact.setX(i, Math.max(0, face) * shade)
        const shadow = Math.max(0, reverse) * shade
        if (board) b.contact.setX(i, shadow)
        else b.contact.setY(i, shadow)
      }
    }
    for (const layer of layers) layer.contact.needsUpdate = true
  }
}
