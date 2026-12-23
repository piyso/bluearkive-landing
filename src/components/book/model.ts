import {
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  PerspectiveCamera,
  Scene,
  Vector3,
} from 'three'
import { binding, width as coverWidth, thickness } from './binding'
import { paperContact } from './contact'
import { stamp } from './emblem'
import { leaves } from './leaves'
import type { Finishes } from './materials'
import { ease, mix, pose, smooth, type Frame } from './motion'

// Smooth the change in silhouette when a corner takes over from the spine.
function upper(a: number, b: number) {
  return (a + b + Math.hypot(a - b, 0.056)) / 2
}

export function notebook(materials: Finishes) {
  const scene = new Scene()
  const camera = new PerspectiveCamera(14, 1, 0.5, 15)
  const focus = new Vector3()
  const book = new Group()
  const bind = binding(book, materials)
  const turn = leaves(book, materials)
  const contact = paperContact([bind.back, ...turn.pages, bind.front])

  const sky = new HemisphereLight(0xf1f8ff, 0xffefdb, 1.65)
  const key = new DirectionalLight(0xfffcf5, 2.04)
  key.position.set(-2.35, 3.25, 4.1)
  key.castShadow = true
  Object.assign(key.shadow.camera, { left: -1, right: 1, top: 1, bottom: -1, near: 4, far: 8 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.bias = -0.00078
  key.shadow.normalBias = 0.0012
  key.shadow.radius = 2.75
  key.shadow.intensity = 0.64
  const rim = new DirectionalLight(0xc6e1ff, 1.65)
  rim.position.set(-2.6, 1.1, -2.4)
  scene.add(book, sky, key, rim)

  function update(frame: Frame, width: number, height: number) {
    const state = pose(frame)
    const { p, detail, distance } = state
    bind.update(state)
    turn.update(state)
    contact(state)
    materials.stroke.value = ease(p, 0.855, 0.993)

    // Measure the closed pose once per frame for the moving start point.
    // The dolly tracks the spine, independent of which page is nearest the lens.
    const closed = p === 0 ? state : pose({ ...frame, opening: 0 })
    const { angle, lift } = closed
    book.rotation.set(-closed.pitch, closed.yaw, -closed.roll, 'ZYX')
    let top = -2,
      bottom = -2,
      left = -2,
      right = -2
    for (const front of [false, true]) {
      const c = front ? Math.cos(angle) : 1
      const s = front ? Math.sin(angle) : 0
      const z = front ? thickness : -thickness
      for (const x of [0, coverWidth]) {
        for (const y of [-0.5, 0.5]) {
          focus.set(x * c - z * s, y, x * s + z * c).applyQuaternion(book.quaternion)
          const ratio = closed.distance / (closed.distance - focus.z)
          top = upper(top, focus.y * ratio)
          bottom = upper(bottom, -focus.y * ratio)
          left = upper(left, -focus.x * ratio)
          right = upper(right, focus.x * ratio)
        }
      }
    }
    const initial = 0.741 / (top + bottom)
    const pullBack = smooth(p, 0, 0.197)
    const pushIn = smooth(p, 0.36, 0.877)
    const pan = smooth(p, 0.045, 0.459)
    const heightScale =
      mix(initial, 0.56, pullBack) + 0.059 * smooth(p, 0.202, 0.4) + 0.138 * pushIn
    const spineX = mix(initial * (right - left) * 0.5, 0.001, pan)
    const spineY =
      mix(0.046 - lift - initial * (top - bottom) * 0.5, -0.051, pullBack) +
      0.053 * smooth(p, 0.184, 0.423) +
      0.03 * smooth(p, 0.455, 0.7)

    const stampX = coverWidth * stamp.u * Math.cos(angle) - thickness * Math.sin(angle)
    const stampZ = coverWidth * stamp.u * Math.sin(angle) + thickness * Math.cos(angle)
    focus.set(stampX, 0.5 - stamp.v, stampZ).applyQuaternion(book.quaternion)
    const perspective = distance / (distance - focus.z)
    const aspect = mix(1.04, 1.43, smooth(p, 0.18, 0.61))
    const fit = Math.min(1, width / (aspect * height))
    const scale = mix(heightScale, 2.36, detail) * fit
    const dx = mix(spineX, 2.36 * focus.x * perspective, detail) * fit
    const dy =
      mix(spineY, -2.36 * focus.y * perspective, detail) * fit +
      (1 - fit) * (1 - detail) * (mix(0.046, 0.022, state.headOn) - lift)

    // Track a point on the right page as it expands into the HTML reading surface.
    const approach = smooth(frame.page, 0, 1)
    const tilt = 1 - approach
    const magnification = mix(scale, Math.max(1.1, width / (height * 0.685)), approach)
    book.rotation.set(-state.pitch * tilt, state.yaw * tilt, -state.roll * tilt, 'ZYX')
    camera.position.z = distance
    camera.fov = (2 * Math.atan(0.5 / (distance * magnification)) * 180) / Math.PI
    camera.setViewOffset(
      width,
      height,
      height * mix(dx, magnification * 0.365, approach),
      height * dy * tilt,
      width,
      height
    )
  }

  return {
    scene,
    camera,
    update,
    dispose() {
      book.traverse(node => {
        if (node instanceof Mesh) node.geometry.dispose()
      })
      materials.dispose()
      key.shadow.dispose()
    },
  }
}
