import { useEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, ShaderMaterial } from 'three'
import { useFrame } from '@react-three/fiber'
import { SUN_DIR } from './sun'
import { useWorld } from '../../store/useWorld'

// ─────────────────────────────────────────────────────────────────────────────
// Glowing coasts on the planet's NIGHT side: tiny cyan points in the shallow water
// along the coasts, where real bioluminescent bays are. Like city lights in satellite
// photos of Earth at night, but bioluminescence. Visible only where the sun isn't
// (and dimmer under a bright moon, which washes the glow out): the phenomenon, seen
// from orbit.
//
// The mask is computed per point in the shader: the point's outward direction (its
// position on the sphere, rotated with the planet) against the sun's direction.
// ─────────────────────────────────────────────────────────────────────────────

type Props = {
  unit: Float32Array // unit-sphere positions of the mesh (triangle soup)
  heights: Float32Array // height per vertex (−1 … 1)
  seaLevel: number
  radius: number
  visible: boolean
}

export function CoastGlow({ unit, heights, seaLevel, radius, visible }: Props) {
  const geometry = useMemo(() => {
    const seen = new Set<string>()
    const pos: number[] = []
    const glow: number[] = []
    for (let i = 0; i < heights.length; i++) {
      const d = seaLevel - heights[i] // > 0 underwater
      if (d <= 0 || d > 0.09) continue // shallow coastal water only
      const key = `${Math.round(unit[i * 3] * 1e3)},${Math.round(unit[i * 3 + 1] * 1e3)},${Math.round(unit[i * 3 + 2] * 1e3)}`
      if (seen.has(key)) continue
      seen.add(key)
      const r = radius * 1.004
      pos.push(unit[i * 3] * r, unit[i * 3 + 1] * r, unit[i * 3 + 2] * r)
      glow.push(1 - d / 0.09) // brightest right at the shore
    }
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(pos, 3))
    geo.setAttribute('aGlow', new Float32BufferAttribute(glow, 1))
    return geo
  }, [unit, heights, seaLevel, radius])
  useEffect(() => () => geometry.dispose(), [geometry])

  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { uSun: { value: SUN_DIR.clone() }, uStrength: { value: 1 } },
        vertexShader: /* glsl */ `
          attribute float aGlow;
          uniform vec3 uSun;
          varying float vA;
          void main() {
            vec3 n = normalize(mat3(modelMatrix) * position);
            float night = smoothstep(0.05, -0.3, dot(n, uSun)); // 0 day … 1 night
            vA = night * aGlow;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = (1.5 + 2.5 * aGlow) * (40.0 / -mv.z);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uStrength;
          varying float vA;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            float a = smoothstep(0.5, 0.0, d) * vA * uStrength;
            gl_FragColor = vec4(vec3(0.35, 1.0, 0.85) * a * 1.6, a);
          }
        `,
      }),
    [],
  )
  useEffect(() => () => material.dispose(), [material])
  const ref = useRef<import('three').Points>(null)
  useFrame(() => {
    const m = ref.current?.material as ShaderMaterial | undefined
    // a bright moon washes the glow out (but it never disappears completely)
    if (m) m.uniforms.uStrength.value = 1 - 0.6 * useWorld.getState().moonPhase
  })

  return <points ref={ref} geometry={geometry} material={material} visible={visible} frustumCulled={false} />
}
