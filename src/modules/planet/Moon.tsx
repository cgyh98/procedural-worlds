import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Color, Group, IcosahedronGeometry, Vector3, type Sprite } from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { createGlowTexture } from '../../lib/glowTexture'
import { createPerlin3D } from '../../lib/noise'
import { useWorld } from '../../store/useWorld'
import { SUN_DIR, moonWorld } from './sun'
import { useClock } from '../../clock/useClock'
import { clock, isWaxing, orbitAngleFromT } from '../../clock/clock'

const ORBIT = 13
const moonDir = new Vector3()

// The moon: a grey cratered ball orbiting the planet. Its PHASE (how much of it looks
// lit from the planet) comes from geometry:
//   full moon = the moon is on the far side of the planet from the sun (opposite)
//   new moon  = between the planet and the sun (same direction)
//   lit fraction = (1 − cos θ) / 2, θ = angle between "towards the sun" and
//   "towards the moon"; cos θ is just their dot product.
// In MANUAL mode (timeline) this orbit writes the global `moonPhase` (0 = new,
// 1 = full) that other systems read. In CLOCK mode the clock owns the phase: the
// moon's orbit angle is read from the clock instead, so the moon you see on the
// planet always matches the night the clock is on.
export function Moon({ speed, visible, onPhase }: { speed: number; visible: boolean; onPhase: (phase: number, waxing: boolean) => void }) {
  const groupRef = useRef<Group>(null)
  const angle = useRef(Math.PI * 0.8)
  const lastReport = useRef(0)
  const halo = useMemo(() => createGlowTexture(), [])
  const haloRef = useRef<Sprite>(null)

  // Surface: an icosphere with craters pushed in where 3D noise is high
  const geometry = useMemo(() => {
    // mergeVertices: the icosahedron comes as separate triangles; merging the shared
    // corners lets computeVertexNormals average them, so the moon shades smoothly
    const base = new IcosahedronGeometry(1.3, 12)
    base.deleteAttribute('normal')
    base.deleteAttribute('uv')
    const geo = mergeVertices(base)
    base.dispose()
    const noise = createPerlin3D(77)
    const p = geo.attributes.position
    const v = new Vector3()
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize()
      const n = noise(v.x * 3, v.y * 3, v.z * 3) + 0.5 * noise(v.x * 7, v.y * 7, v.z * 7)
      v.multiplyScalar(1.3 * (1 - 0.04 * Math.max(0, n))) // dents, never bumps
      p.setXYZ(i, v.x, v.y, v.z)
    }
    geo.computeVertexNormals()
    return geo
  }, [])

  useFrame(({ clock: frameClock }, delta) => {
    const elapsed = frameClock.elapsedTime
    const g = groupRef.current
    if (!g) return
    const clockMode = useClock.getState().mode === 'clock'
    if (clockMode) {
      // New moon = the moon towards the sun: angle 0 at the sun's direction in the orbit plane
      angle.current = Math.atan2(SUN_DIR.z, SUN_DIR.x) + orbitAngleFromT(clock.t)
    } else {
      angle.current += Math.min(delta, 0.05) * speed
    }
    // A slightly tilted circular orbit
    g.position.set(Math.cos(angle.current) * ORBIT, Math.sin(angle.current) * ORBIT * 0.18, Math.sin(angle.current) * ORBIT)
    g.rotation.y = -angle.current // keeps the same face towards the planet (tidal locking)
    g.getWorldPosition(moonWorld)

    moonDir.copy(g.position).normalize()
    const phase = clockMode ? clock.phase : (1 - moonDir.dot(SUN_DIR)) / 2
    if (haloRef.current) haloRef.current.material.opacity = 0.04 + 0.16 * phase
    // Waxing = growing towards full: the moon is moving away from the sun's side
    const waxing = clockMode ? isWaxing(clock.t) : Math.sin(angle.current - Math.atan2(SUN_DIR.z, SUN_DIR.x)) > 0
    if (elapsed - lastReport.current > 0.25) {
      lastReport.current = elapsed
      if (!clockMode) useWorld.getState().setMoonPhase(phase) // the ClockDriver writes it otherwise
      onPhase(phase, waxing)
    }
  })

  return (
    <group ref={groupRef} visible={visible}>
      <mesh geometry={geometry}>
        <meshStandardMaterial color={new Color('#c9cdd6')} roughness={1} />
      </mesh>
      {/* A soft halo: the conductor glows a little, more the fuller it is */}
      <sprite ref={haloRef} scale={[4.6, 4.6, 1]}>
        <spriteMaterial map={halo} color="#cfdcff" transparent opacity={0.25} depthWrite={false} blending={AdditiveBlending} fog={false} />
      </sprite>
    </group>
  )
}
