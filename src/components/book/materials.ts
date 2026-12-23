import {
  BackSide,
  DoubleSide,
  FrontSide,
  MeshPhongMaterial,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  type MeshPhongMaterialParameters,
  type WebGLProgramParametersWithUniforms,
} from 'three'

import { enamel } from './emblem'

const names = [
  'linen',
  'relief',
  'foredge',
  'silk',
  'meeting',
  'decision',
  'grid',
  'ruled',
  'spacing',
] as const
type Stock = Record<(typeof names)[number], Texture>

export async function loadStock(anisotropy: number): Promise<Stock> {
  const loader = new TextureLoader()
  const textures: Texture[] = []
  try {
    const entries = await Promise.all(
      names.map(async name => {
        const texture = await loader.loadAsync('/book/' + name + '.webp')
        textures.push(texture)
        if (name !== 'relief') texture.colorSpace = SRGBColorSpace
        texture.anisotropy = Math.min(4, anisotropy)
        return [name, texture] as const
      })
    )
    return Object.fromEntries(entries) as Stock
  } catch (error) {
    textures.forEach(t => t.dispose())
    throw error
  }
}

function finish(map: Texture | null, options: MeshPhongMaterialParameters = {}) {
  return new MeshPhongMaterial({
    map,
    side: DoubleSide,
    shadowSide: DoubleSide,
    vertexColors: true,
    shininess: 10,
    specular: 0x080808,
    ...options,
  })
}

function contactLight(shader: WebGLProgramParametersWithUniforms) {
  shader.vertexShader =
    'attribute vec2 contact;\n' +
    shader.vertexShader.replace(
      '#include <color_vertex>',
      `#include <color_vertex>
     #ifdef FLIP_SIDED
       vColor.rgb *= 1. - contact.y;
     #else
       vColor.rgb *= 1. - contact.x;
     #endif`
    )
}

export function finishes(stock: Stock) {
  const textures = new Set(Object.values(stock))
  function paper(map: Texture, verso: Texture, back: boolean) {
    const side = back ? BackSide : FrontSide
    const material = finish(map, { side, shadowSide: side })
    material.onBeforeCompile = shader => {
      contactLight(shader)
      shader.uniforms.verso = { value: verso }
      shader.fragmentShader =
        'uniform sampler2D verso;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `// A trace of the reverse impression shows through when backlit.
        float lightBehind = max(0., -dot(normal, normalize(vec3(-2.35, 3.25, 4.1))));
        float grazing = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
        vec2 reverseUV = vec2(1. - vMapUv.x, vMapUv.y);
        vec3 impression = texture2D(verso, reverseUV, 1.65).rgb;
        outgoingLight += diffuseColor.rgb * vec3(.095, .082, .057) * lightBehind;
        outgoingLight *= 1. - .12 * lightBehind * (1. - impression);
        outgoingLight *= 1. - .13 * grazing * grazing;
        #include <opaque_fragment>`
        )
    }
    return material
  }

  function leaf(front: Texture, back: Texture) {
    const reverse = back.clone()
    reverse.repeat.x = -1
    reverse.offset.x = 1
    textures.add(reverse)
    return [paper(front, back, false), paper(reverse, front, true)]
  }

  const decision = finish(stock.decision)
  const stroke = { value: 0 }
  // Multiply the ink into the page in UV space. Nothing floats above the
  // paper and the printed letters keep their contrast under the marker.
  decision.onBeforeCompile = shader => {
    contactLight(shader)
    shader.uniforms.underline = stroke
    shader.fragmentShader =
      'uniform float underline;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float x = vMapUv.x;
        float d = abs(0.75 - vMapUv.y + 0.005 * x + 0.001 * sin(17. * x));
        float edge = 0.033 + 0.002 * cos(x * 134.);
        float mark = (1. - smoothstep(edge - 0.002, edge + 0.002, d))
          * smoothstep(0.100, 0.106, x) * (1. - smoothstep(0.098, 0.104, x - 0.814 * underline));
        diffuseColor.rgb *= mix(vec3(1.), vec3(0.44, 0.655, 1.04), mark);
      `
      )
  }

  const linen = finish(stock.linen, {
    bumpMap: stock.relief,
    bumpScale: 1.35,
    specular: 0x1a273c,
    shininess: 24,
  })
  // Grazing skylight catches the rolled lip and the raised warp of the linen.
  linen.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 view = normalize(vViewPosition);
      float grazing = pow(1. - clamp(dot(normal, view), 0., 1.), 3.);
      float shoulder = exp(-16. * vMapUv.x) * (0.36 + 0.64 * vMapUv.y);
      float nap = 0.5 + 0.5 * dot(normal, normalize(vec3(-0.7, 0.65, 0.3)));
      outgoingLight += vec3(.24, .38, .55) * nap * (grazing * .65 + shoulder * .28);
      #include <opaque_fragment>
    `
    )
  }
  const binding = finish(stock.linen, { color: 0xbed1e9, specular: 0x172437, shininess: 16 })
  const inside = finish(null, { color: 0x102545 })
  const stitches = finish(null, { color: 0xf5ebd5, specular: 0x252628 })
  const silk = finish(stock.silk, { specular: 0x485d81, shininess: 32 })
  const edges = finish(stock.foredge, { specular: 0x050403 })
  const gutter = finish(null, { color: 0xe4d6ba })
  const ruled = finish(stock.ruled)
  ruled.onBeforeCompile = contactLight
  const sheets = [
    leaf(stock.grid, stock.meeting),
    leaf(stock.spacing, stock.ruled),
    leaf(stock.ruled, stock.grid),
  ]
  const foil = enamel()

  return {
    linen,
    binding,
    inside,
    stitches,
    edges,
    silk,
    ruled,
    gutter,
    decision,
    enamel: foil,
    stroke,
    sheets,
    dispose() {
      textures.forEach(t => t.dispose())
      for (const m of [
        linen,
        binding,
        inside,
        stitches,
        edges,
        silk,
        ruled,
        gutter,
        decision,
        foil,
        ...sheets.flat(),
      ])
        m.dispose()
    },
  }
}

export type Finishes = ReturnType<typeof finishes>
