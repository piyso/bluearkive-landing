import { BufferAttribute, Group, Material, Mesh, PlaneGeometry } from 'three'
import { emblem, stamp } from './emblem'
import { mix, type Pose } from './motion'
import type { Finishes } from './materials'

const { sin, cos, PI, exp, abs, max, min, sqrt } = Math

// Coordinates are in book heights. The joint runs along Y, the reader is on +Z.
// Each half has a rigid board, a flexible block of signatures and an endpaper.
export const width = 0.748
export const thickness = 0.069
const lining = 0.047
export const paperWidth = 0.731
export const paperHeight = 0.486
const corner = 0.026

const bell = (t: number) => exp(-t * t)
export const pageColumns = 60
export const pageRows = 24
export const distribute = (t: number) => (1 - cos(t * PI)) / 2

export function rounding(x: number, w: number, r: number) {
  const inside = max(0, x - w + r)
  return r - sqrt(max(0, r * r - inside * inside))
}

export function paperDepth(x: number) {
  return (
    0.0048 +
    0.017 * exp(-x * 32) -
    0.0026 * bell((x - 0.115) * 12) -
    0.0017 * sin((PI * x) / paperWidth)
  )
}

type Sample = (
  u: number,
  v: number
) => [
  x: number,
  y: number,
  z: number,
  s?: number,
  t?: number,
  light?: number | [number, number, number],
]

// All surfaces share the same winding and UV convention. Only deforming meshes
// rewrite their vertex buffers. No geometry is allocated during animation.
export function surface(
  parent: Group,
  material: Material | Material[],
  cols: number,
  rows: number,
  sample?: Sample
) {
  const geometry = new PlaneGeometry(1, 1, cols, rows)
  const { position, uv } = geometry.attributes
  const color = new BufferAttribute(new Float32Array(position.count * 3), 3)
  geometry.setAttribute('color', color)
  const mesh = new Mesh(geometry, material)
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  if (Array.isArray(material)) {
    material.forEach((_, i) => geometry.addGroup(0, cols * rows * 6, i))
  }

  function update(fn: Sample) {
    for (let j = 0, k = 0; j <= rows; j++) {
      for (let i = 0; i <= cols; i++, k++) {
        const u = i / cols,
          v = j / rows
        const [x, y, z, s = u, t = v, light = 1] = fn(u, v)
        position.setXYZ(k, x, y, z)
        uv.setXY(k, s, 1 - t)
        if (typeof light === 'number') color.setXYZ(k, light, light, light)
        else color.setXYZ(k, ...light)
      }
    }
    color.needsUpdate = position.needsUpdate = uv.needsUpdate = true
    geometry.computeVertexNormals()
  }
  if (sample) update(sample)
  else mesh.frustumCulled = false
  return { mesh, update }
}

function boardDepth(x: number, y: number) {
  const edge = min(x, width - x, 0.5 - rounding(x, width, 0.033) - abs(y))
  const roll = max(0, 1 - edge / 0.012)
  return thickness - 0.0048 * bell((x - 0.045) * 102) - 0.005 * roll * roll
}

function half(root: Group, materials: Finishes, front: boolean) {
  const side = front ? 1 : -1
  const board = new Group()
  root.add(board)
  if (front) {
    const logo = emblem(materials.enamel)
    logo.position.set(width * stamp.u, 0.5 - stamp.v, thickness)
    board.add(logo)
  }

  const extent = (x: number) => 0.5 - rounding(x, width, 0.033)
  surface(board, materials.linen, 100, 40, (u, v) => {
    const x = width * distribute(u)
    const y = (1 - 2 * distribute(v)) * extent(x)
    return [
      x,
      y,
      side * boardDepth(x, y),
      x / width,
      0.5 - y,
      (1 - 0.31 * bell((x - 0.045) * 88)) * (1 - 0.16 * x * (0.5 - y)),
    ]
  })

  surface(board, materials.inside, 64, 1, (u, v) => {
    const x = width * distribute(u)
    return [x, (1 - 2 * v) * extent(x), side * lining]
  })
  for (const end of [-1, 1]) {
    surface(board, materials.binding, 100, 6, (u, v) => {
      const x = width * distribute(u)
      const y = end * extent(x)
      return [
        x,
        y,
        side * mix(lining, boardDepth(x, y), v),
        x / width,
        v * 0.021,
        0.78 + 0.3 * sin(PI * v),
      ]
    })
  }
  surface(board, materials.binding, 6, 1, (u, v) => [
    width,
    (1 - 2 * v) * 0.467,
    side * mix(lining, thickness - 0.005, u),
    0.96 + u * 0.03,
    v,
    0.67 + 0.31 * sin(PI * u),
  ])

  // Subtle steps along the cut edge catch light at the folds between signatures.
  const relief = (v: number) => (0.00058 * sin(PI * v * 12) - 0.0014) * sin(v * PI)
  for (const end of [-1, 1]) {
    surface(board, materials.edges, 60, 32, (u, v) => {
      const x = paperWidth * distribute(u)
      const radius = max(0, (x - paperWidth + corner) / corner)
      const y =
        end *
        (paperHeight - rounding(x, paperWidth, corner) + relief(v) * sqrt(max(0, 1 - radius ** 2)))
      return [
        x + radius * relief(v),
        y,
        side * mix(paperDepth(x), lining, v),
        x / paperWidth,
        v,
        (0.59 + 0.5 * sin(PI * v)) * (1 - 0.56 * exp(-x * 25)),
      ]
    })
  }
  surface(board, materials.edges, 1, 32, (u, v) => [
    paperWidth + relief(v),
    (1 - 2 * u) * (paperHeight - corner),
    side * mix(paperDepth(paperWidth), lining, v),
    u,
    v,
    0.6 + 0.5 * sin(PI * v),
  ])

  const page = surface(
    board,
    front ? materials.ruled : materials.decision,
    pageColumns,
    pageRows,
    (u, v) => {
      const s = distribute(u),
        x = s * paperWidth
      const y = (1 - 2 * v) * (paperHeight - rounding(x, paperWidth, corner))
      return [x, y, side * paperDepth(x), s, v, 1 - 0.45 * exp(-s * 18)]
    }
  )
  return { board, page: page.mesh.geometry }
}

export function binding(root: Group, materials: Finishes) {
  const front = half(root, materials, true)
  const back = half(root, materials, false)
  const spine = surface(root, materials.binding, 64, 2)
  const gutter = surface(root, materials.gutter, 24, 1)
  const foldDepth = paperDepth(0)
  const ends = [-1, 1].map(side => ({
    side,
    cap: surface(root, materials.binding, 64, 6),
    lining: surface(root, materials.inside, 64, 4),
    seam: surface(root, materials.stitches, 64, 6),
  }))

  let previous = -1
  function update({ angle, unfold }: Pose) {
    if (angle === previous) return
    previous = angle
    front.board.rotation.y = -angle
    const arc = PI - angle
    const halfAngle = angle / 2
    const a = cos(halfAngle),
      b = sin(halfAngle)

    // A flattened cloth arc joins the outside faces tangentially. The headband
    // spans the shorter chord inside the case and folds back as it opens.
    function caseEdge(u: number, r: number) {
      const flat = 0.021 * a * sin(PI * u)
      const fold = 0.018 * unfold * sin(PI * u)
      return [-sin(u * arc) * r + flat * a, -cos(u * arc) * r + flat * b - fold]
    }

    function seamEdge(u: number, bow: number) {
      const z = (2 * u - 1) * lining * a
      const x = -lining * b - bow * sin(PI * u) * a
      return [x * a - z * b, x * b + z * a]
    }

    // Connect the two paper blocks behind the moving sheets. The length
    // visible inside the fold tends to zero as the boards flatten.
    gutter.update((u, v) => [
      -foldDepth * sin(u * arc),
      (1 - 2 * v) * paperHeight,
      -foldDepth * cos(u * arc),
      u,
      v,
      0.65 - 0.37 * sin(PI * u),
    ])
    spine.update((u, v) => {
      const [x, z] = caseEdge(u, thickness - 0.005)
      return [x, 0.5 - v, z, 0.14 + 0.19 * u, v, 0.81 + 0.2 * u]
    })
    for (const end of ends) {
      end.cap.update((u, v) => {
        const [x, z] = caseEdge(u, mix(lining, thickness - 0.005, v))
        return [x, 0.5 * end.side, z, 0.14 + 0.19 * u, v * 0.024, 0.6 + 0.45 * sin(PI * v)]
      })
      end.lining.update((u, v) => {
        const [x, z] = caseEdge(u, lining)
        const [sx, sz] = seamEdge(u, 0.021)
        return [
          mix(x, sx, v),
          end.side * mix(0.5, paperHeight, v),
          mix(z, sz, v),
          u,
          v,
          0.38 + 0.45 * v,
        ]
      })
      end.seam.update((u, v) => {
        const [x, z] = seamEdge(u, 0.022 * (1 - v))
        const rib = 0.5 - 0.5 * cos(PI * u * 32)
        const roll = sin(PI * v)
        const y = paperHeight + (0.002 + 0.0025 * rib) * roll * a
        const light = (0.55 + 0.5 * roll) * (0.44 + 0.56 * rib)
        const blue = sin(u * PI * 16) > 0
        return [
          x,
          end.side * y,
          z,
          u,
          v,
          blue ? [0.035 * light, 0.106 * light, 0.4 * light] : light,
        ]
      })
    }
  }
  return { update, front: front.page, back: back.page }
}
