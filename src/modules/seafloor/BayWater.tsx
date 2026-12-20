import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { paint, usePlate } from '../../style/paint/paint'
import { shared } from '../../style/paint/shared'
import { Color, Mesh, ShaderMaterial, UniformsLib, UniformsUtils, Vector3 } from 'three'

// ─────────────────────────────────────────────────────────────────────────────
// The bay's water, seen from above (the bay map and the kayak level).
//
//   RIPPLES   a few crossing sine waves tilt the surface normal (a normal map made of
//             maths), so reflections shimmer.
//   MOON PATH the view ray reflected off the rippled surface; where it points at the
//             moon, a bright glint. Many ripples → a glittering path towards the moon,
//             as on real water at night (specular reflection).
//   FRESNEL   water reflects more the flatter you look at it: brighter towards the horizon.
//   RADIAL FADE the sheet is much bigger than the map and fades out with distance from
//             the centre, so the bay has no square edge: it melts into the night sea.
// ─────────────────────────────────────────────────────────────────────────────

type Props = {
  size: number // the map's size (the sheet is 4× that)
  y: number | (() => number) // water height (a function if it moves with the tide)
  color?: string
  opacity?: number
  glint?: number | (() => number) // moonlight path strength
  moonDir?: Vector3 // direction towards the moon
  visible?: boolean
}

const DEFAULT_MOON = new Vector3(-0.42, 0.38, -0.82).normalize()
const level = new Vector3()

export function BayWater({ size, y, color = '#1f5aa0', opacity = 0.6, glint = 0.5, moonDir = DEFAULT_MOON, visible = true }: Props) {
  const ref = useRef<Mesh>(null)
  const plate = usePlate()
  // The painted night ('water' rule): ripples and moon path stay; the wake is painted as brushed light
  const material = useMemo(
    () =>
      paint(new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        fog: true,
        uniforms: UniformsUtils.merge([
          UniformsLib.fog,
          {
            uColor: { value: new Color() },
            uOpacity: { value: 0.6 },
            uGlint: { value: 0.5 },
            uMoonDir: { value: new Vector3() },
            uTime: { value: 0 },
            uFadeStart: { value: 20 },
            uFadeEnd: { value: 50 },
          },
        ]),
        vertexShader: /* glsl */ `
          #include <fog_pars_vertex>
          varying vec3 vWorld;
          void main() {
            vec4 world = modelMatrix * vec4(position, 1.0);
            vWorld = world.xyz;
            vec4 mvPosition = viewMatrix * world;
            gl_Position = projectionMatrix * mvPosition;
            #include <fog_vertex>
          }
        `,
        fragmentShader: /* glsl */ `
          #include <fog_pars_fragment>
          uniform vec3 uColor, uMoonDir;
          uniform float uOpacity, uGlint, uTime, uFadeStart, uFadeEnd;
          varying vec3 vWorld;
          void main() {
            vec3 V = normalize(vWorld - cameraPosition);
            // ripples: slopes of three crossing waves
            vec2 p = vWorld.xz;
            vec2 s = 0.50 * cos(dot(p, vec2(0.9, 0.4)) * 2.1 + uTime * 1.1) * vec2(0.9, 0.4)
                   + 0.35 * cos(dot(p, vec2(-0.5, 0.8)) * 3.3 + uTime * 1.6) * vec2(-0.5, 0.8)
                   + 0.20 * cos(dot(p, vec2(0.2, -1.0)) * 5.7 + uTime * 2.2) * vec2(0.2, -1.0);
            vec3 N = normalize(vec3(-s.x * 0.12, 1.0, -s.y * 0.12));
            vec3 R = reflect(V, N);
            float spec = pow(max(dot(R, uMoonDir), 0.0), 140.0) * uGlint;
            float fresnel = pow(1.0 - max(dot(-V, N), 0.0), 4.0);
            float fade = 1.0 - smoothstep(uFadeStart, uFadeEnd, length(vWorld.xz));
            vec3 col = uColor * (1.0 + fresnel * 0.8) + vec3(0.82, 0.9, 1.0) * spec * 2.5;
            gl_FragColor = vec4(col, (uOpacity + spec) * fade);
            #include <colorspace_fragment>
            #include <fog_fragment>
          }
        `,
      }), plate && plate.opaque < 0 ? 'waterMap' : 'water', plate), // a map from above, or water you paddle on
    [plate],
  )
  useEffect(() => () => material.dispose(), [material])

  useFrame(({ clock }) => {
    const m = ref.current
    if (!m) return
    m.position.y = typeof y === 'function' ? y() : y
    const u = (m.material as ShaderMaterial).uniforms
    u.uColor.value.set(color)
    u.uOpacity.value = opacity
    u.uGlint.value = typeof glint === 'function' ? glint() : glint
    u.uMoonDir.value.copy(moonDir)
    u.uTime.value = clock.elapsedTime
    u.uFadeStart.value = size * 0.5
    u.uFadeEnd.value = size * 1.5
    // The water's height, for the 'bay' paint rule (shallows and lagoons are measured from it)
    if (ref.current) shared.vpLevel.value = ref.current.getWorldPosition(level).y
  })
  useEffect(() => () => void (shared.vpLevel.value = -99), [])

  return (
    <mesh ref={ref} material={material} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2} visible={visible} frustumCulled={false}>
      <planeGeometry args={[size * 4, size * 4]} />
    </mesh>
  )
}
