import { ExtrudeGeometry, Group, Mesh, ShaderMaterial, Shape, SphereGeometry } from 'three'

// The standalone mark from public/logo.svg, in its original 1024-unit coordinates
// around (512,512). The cloth replaces the app tile. A wider foil stroke keeps
// the arcs readable when the projected mark is only a few dozen pixels across.
const radius = 220
const halfStroke = 13
export const stamp = { u: 0.529, v: 0.475, unit: 0.000314 }

function quarter(start: number) {
  const end = start + Math.PI / 2
  const shape = new Shape()
  shape.absarc(0, 0, radius + halfStroke, start, end, false)
  shape.absarc(
    radius * Math.cos(end),
    radius * Math.sin(end),
    halfStroke,
    end,
    end + Math.PI,
    false
  )
  shape.absarc(0, 0, radius - halfStroke, end, start, true)
  shape.absarc(
    radius * Math.cos(start),
    radius * Math.sin(start),
    halfStroke,
    start + Math.PI,
    start + 2 * Math.PI,
    false
  )
  shape.closePath()
  return shape
}

export function emblem(material: ShaderMaterial) {
  const mark = new Group()
  mark.name = 'BlueArkive'
  mark.scale.setScalar(stamp.unit)
  // The positive Y axis points up. Left-to-top and right-to-bottom are
  // opposing quarter circles, each with rounded terminals.
  const arcs = new Mesh(
    new ExtrudeGeometry([quarter(Math.PI / 2), quarter(1.5 * Math.PI)], {
      depth: 3,
      bevelSize: 3,
      bevelThickness: 3,
      bevelSegments: 4,
      curveSegments: 24,
    }),
    material
  )
  const core = new Mesh(new SphereGeometry(80, 64, 32), material)
  core.scale.z = 0.18
  mark.add(arcs, core)
  return mark
}

export function enamel() {
  return new ShaderMaterial({
    vertexShader: `
      varying vec3 eye, n, local;
      void main() {
        vec4 point = modelViewMatrix * vec4(position, 1.);
        n = normalMatrix * normal;
        eye = -point.xyz;
        local = position;
        gl_Position = projectionMatrix * point;
      }
    `,
    fragmentShader: `
      varying vec3 eye, n, local;
      void main() {
        vec3 view = normalize(eye);
        vec3 normal = normalize(n);
        vec3 ray = reflect(-view, normal);
        vec2 p = local.xy;
        float angle = dot(ray, vec3(3.6, 2., .6)) + .008 * p.x + .004 * p.y;
        float glint = pow(abs(sin(angle)), 12.);
        vec3 silver = mix(vec3(.48, .64, .81), vec3(1., .99, .92), glint);

        vec3 pigment;
        if (length(p) < 100.) {
          // The displaced catchlight follows the core gradient in the app icon.
          float d = length(p - vec2(-16.,19.2)) / 99.2;
          pigment = mix(vec3(1.), vec3(.38,.9,.97), smoothstep(0.,.2,d));
          pigment = mix(pigment, vec3(.005,.376,.815), smoothstep(.2,.55,d));
          pigment = mix(pigment, vec3(.001,.14,.356), smoothstep(.55,1.,d));
          pigment += .32 * pow(max(dot(ray,normalize(vec3(-.44,.62,.71))),0.),32.);
          pigment = mix(pigment, silver, smoothstep(76.,80.,length(p)));
        } else {
          vec3 blue = mix(vec3(.0,.88,1.),vec3(.0,.117,1.),clamp(abs(p.y) / 220.,0.,1.));
          float edge = 1. - smoothstep(3.,6.,local.z);
          pigment = mix(blue, silver, .26 + .31 * glint + .43 * edge);
        }
        gl_FragColor = vec4(pigment, 1.);
        #include <colorspace_fragment>
      }
    `,
  })
}
