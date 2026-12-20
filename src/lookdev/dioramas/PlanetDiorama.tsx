import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { BufferGeometry, Float32BufferAttribute, Group, Mesh } from 'three'
import { createAtmosphereMaterial, createParticleMaterial, createSurfaceMaterial } from '../shaders'
import { seeded, useStyled } from '../useStyled'
import { SUN_DIR, type LookStyle } from '../styles'
import { easeAwake } from '../stillness'

// View 1 · the planet and its moon.
// Framing matches the real planet plate at 1/5 scale: radius 1, moon orbit 2.6,
// camera (0, 0.6, 4.2) ≈ (0, 3, 21) / 5. The moon's phase comes from the angle
// between the sun direction and the moon as seen from the planet, just like the atlas.
const R = 1
const ORBIT = 2.6
const STARS = 700

export function PlanetDiorama({ style }: { style: LookStyle }) {
  const planet = useStyled(() => createSurfaceMaterial(1), style, SUN_DIR, 'ocean')
  const atmo = useStyled(createAtmosphereMaterial, style, SUN_DIR, 'ocean')
  const moon = useStyled(() => createSurfaceMaterial(2), style, SUN_DIR)
  const stars = useStyled(() => createParticleMaterial(14, 0, true), style, SUN_DIR)
  const planetRef = useRef<Mesh>(null)
  const moonRef = useRef<Group>(null)
  const awake = useRef(1)
  const orbit = useRef(0) // seconds the moon has been moving (stops when held still)

  // Stars: random points on a big sphere, with a little permanent excitation so they
  // still show although nothing stirs them.
  const starGeo = useMemo(() => {
    const rand = seeded(7)
    const pos = new Float32Array(STARS * 3), seed = new Float32Array(STARS), ex = new Float32Array(STARS)
    for (let i = 0; i < STARS; i++) {
      const u = rand() * 2 - 1, a = rand() * Math.PI * 2, r = Math.sqrt(1 - u * u)
      pos.set([r * Math.cos(a) * 80, u * 80, r * Math.sin(a) * 80], i * 3)
      seed[i] = rand()
      ex[i] = 0.08 + rand() * 0.12
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(pos, 3))
    g.setAttribute('aSeed', new Float32BufferAttribute(seed, 1))
    g.setAttribute('aExcite', new Float32BufferAttribute(ex, 1))
    return g
  }, [])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    awake.current = easeAwake(awake.current, dt)
    orbit.current += dt * awake.current
    planet.uniforms.uAwake.value = awake.current
    if (planetRef.current) planetRef.current.rotation.y = orbit.current * 0.05
    if (moonRef.current) {
      // Slightly tilted circular orbit; angle 0 = towards the sun = new moon
      const a = Math.atan2(SUN_DIR.z, SUN_DIR.x) + orbit.current * 0.25
      moonRef.current.position.set(Math.cos(a) * ORBIT, Math.sin(a) * ORBIT * 0.18, Math.sin(a) * ORBIT)
      planet.uniforms.uMoonDir.value.copy(moonRef.current.position) // the tide follows it
    }
  })

  return (
    <>
      <mesh ref={planetRef} material={planet}>
        <sphereGeometry args={[R, 64, 48]} />
      </mesh>
      {/* Atmosphere: a slightly larger shell whose colour is pure Fresnel (bright only at the limb) */}
      <mesh material={atmo} scale={1.045}>
        <sphereGeometry args={[R, 48, 32]} />
      </mesh>
      <group ref={moonRef}>
        <mesh material={moon}>
          <sphereGeometry args={[R * 0.27, 32, 24]} />
        </mesh>
      </group>
      <points geometry={starGeo} material={stars} frustumCulled={false} />
      <OrbitControls makeDefault enablePan={false} autoRotate autoRotateSpeed={0.35} minDistance={2} maxDistance={12} />
    </>
  )
}
