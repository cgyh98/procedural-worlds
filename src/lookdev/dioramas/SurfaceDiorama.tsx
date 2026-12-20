import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BufferGeometry, Float32BufferAttribute, Group, Vector3, type BufferAttribute, type Vector4 } from 'three'
import { KayakBody, type KayakMaterials, type KayakPose } from '../../hero/KayakBody'
import { createParticleMaterial, createSkyMaterial, createSurfaceMaterial, createWaterMaterial, TRAIL_N, WAKE_N } from '../shaders'
import { seeded, useStyled } from '../useStyled'
import { MOON_SKY_DIR, type LookStyle } from '../styles'
import { easeAwake } from '../stillness'

// View 2 · the lagoon surface with the ACTUAL hero kayak (src/hero/KayakBody.tsx):
// the lofted hull, pitching, banking and the paddle stroke are the atlas's, dressed
// in the gallery's styled materials. Each blade dip (`onDip`) starts a wake ring at
// the blade, alternating left / right, and excites the sparkles there.
// The kayak paddles slowly towards the moon on a lazy S-curve (as in the atlas, it
// starts facing the moon); the camera uses the atlas's follow pose (3.4 back, 1.6 up,
// 0.9 to the right, looking 3 ahead). Every 0.6 s the kayak's position is added
// to the water shader's brush stroke, and the sparkles near it get excitation
// (the one rule), which decays each frame. Sparkles that fall far behind wrap ahead,
// the atlas's modulo trick for an endless field at no cost.
const CAM_BACK = 3.4, CAM_UP = 1.6, CAM_SIDE = 0.9, LOOK_AHEAD = 3
const SPEED = 0.3 // units per second towards the moon
const FIELD = 50 // how long the sparkle field is along the path
const SPARKS = 700
const camPos = new Vector3(), camLook = new Vector3(), kayakPos = new Vector3(), tmp = new Vector3()
// The moon's own lighting: lit from the viewer's side, so we see its bright face (a gibbous moon)
const MOON_FACE = MOON_SKY_DIR.clone().negate().add(new Vector3(0.5, 0.3, 0)).normalize()

export function SurfaceDiorama({ style, atlasMaterials = false }: { style: LookStyle; atlasMaterials?: boolean }) {
  const sky = useStyled(createSkyMaterial, style, MOON_SKY_DIR)
  const water = useStyled(createWaterMaterial, style, MOON_SKY_DIR)
  const hull = useStyled(() => createSurfaceMaterial(0, 0.02), style, MOON_SKY_DIR, 'hull')
  const accent = useStyled(() => createSurfaceMaterial(0, 2.4), style, MOON_SKY_DIR, 'living')
  const kayakMaterials = useMemo<KayakMaterials>(() => ({ hull, paddle: hull, accent }), [hull, accent])
  const pose = useMemo<KayakPose>(() => ({ position: new Vector3(), yaw: 0, speed: SPEED, paddling: true }), [])
  const moon = useStyled(() => createSurfaceMaterial(2, 0.25, false), style, MOON_FACE)
  const sparks = useStyled(() => createParticleMaterial(4, 0.35), style, MOON_SKY_DIR)
  const worldRef = useRef<Group>(null)
  const wakeIndex = useRef(0)
  const excite = useRef(new Float32Array(SPARKS))
  const awake = useRef(1)
  const path = useRef(0) // seconds spent paddling (stops when held still)
  const kick = useRef(0) // the hull catches the light of each dip, then fades
  const lastTrail = useRef(0)

  // Sparkles: a band of plankton along the kayak's path, floating at the surface
  const sparkGeo = useMemo(() => {
    const rand = seeded(11)
    const pos = new Float32Array(SPARKS * 3), seed = new Float32Array(SPARKS)
    for (let i = 0; i < SPARKS; i++) {
      pos.set([(rand() - 0.5) * 9, 0.03, 5 - rand() * FIELD], i * 3)
      seed[i] = rand()
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(pos, 3))
    g.setAttribute('aSeed', new Float32BufferAttribute(seed, 1))
    g.setAttribute('aExcite', new Float32BufferAttribute(new Float32Array(SPARKS), 1))
    return g
  }, [])

  // A blade dips: a wake ring is born at the blade (left / right alternate with the stroke)
  // and the sparkles right there get a kick of excitation
  const onDip = (_side: 1 | -1, at: Vector3) => {
    const t = water.uniforms.uTime.value as number
    const w = water.uniforms.uWake.value as { set: (x: number, y: number, z: number, w: number) => void }[]
    w[wakeIndex.current % WAKE_N].set(at.x, 0, at.z, t)
    wakeIndex.current++
    kick.current = 0.5
    const pos = sparkGeo.attributes.position as BufferAttribute
    const arr = excite.current
    for (let i = 0; i < SPARKS; i++) {
      const dx = pos.getX(i) - at.x, dz = pos.getZ(i) - at.z
      const d = Math.sqrt(dx * dx + dz * dz)
      if (d < 0.6) arr[i] = Math.min(1.5, arr[i] + (1 - d / 0.6) * 1.2)
    }
  }

  // Motion runs on accumulated, clamped frame time (not the wall clock), so a slow or
  // paused frame never teleports the subject: the physics and the path stay in step
  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 0.05)
    if (dt <= 0) return // nothing to advance (a paused or duplicated frame)
    awake.current = easeAwake(awake.current, dt)
    path.current += dt * awake.current
    kick.current *= Math.exp(-1.5 * dt)
    accent.uniforms.uAwake.value = awake.current
    const along = path.current
    // Kayak on a lazy S-curve heading -z (towards the moon); yaw from the path's tangent
    kayakPos.set(Math.sin(along * 0.18) * 1.4, 0, -along * SPEED)
    const fx = Math.cos(along * 0.18) * 1.4 * 0.18, fz = -SPEED
    const yaw = Math.atan2(-fx, -fz)
    if (worldRef.current) worldRef.current.position.set(kayakPos.x, 0, kayakPos.z)
    pose.position.copy(kayakPos)
    pose.yaw = yaw
    pose.speed = SPEED * awake.current
    pose.paddling = awake.current > 0.3

    // The brush stroke: point 0 rides with the kayak; every 0.6 s it is laid down and the
    // rest shift back. Held still, nothing is refreshed, so the stroke simply ages away.
    if (awake.current > 0.15) {
      const now = water.uniforms.uTime.value as number
      const trail = water.uniforms.uTrail.value as Vector4[]
      if (now - lastTrail.current > 0.6) {
        lastTrail.current = now
        for (let i = TRAIL_N - 1; i > 0; i--) trail[i].copy(trail[i - 1])
      }
      trail[0].set(kayakPos.x, 0, kayakPos.z, now)
    }

    // Excitation: boosted near the moving kayak, decays towards 0 (brightness = excitation)
    const pos = sparkGeo.attributes.position as BufferAttribute
    const ex = sparkGeo.attributes.aExcite as BufferAttribute
    const arr = excite.current
    const decay = Math.exp(-1.6 * dt)
    for (let i = 0; i < SPARKS; i++) {
      // Wrap: a sparkle more than 6 units behind the kayak jumps FIELD units ahead
      if (pos.getZ(i) > kayakPos.z + 6) { pos.setZ(i, pos.getZ(i) - FIELD); pos.needsUpdate = true; arr[i] = 0 }
      tmp.set(pos.getX(i), 0, pos.getZ(i))
      const d = tmp.distanceTo(kayakPos)
      const boost = Math.max(0, 1 - d / 1.1)
      arr[i] = Math.min(1.5, arr[i] * decay + boost * boost * 2.5 * dt * awake.current)
      ex.setX(i, arr[i])
    }
    ex.needsUpdate = true

    // Follow camera (the atlas's kayak pose)
    const rx = Math.cos(yaw), rz = -Math.sin(yaw)
    const ffx = -Math.sin(yaw), ffz = -Math.cos(yaw)
    camPos.set(kayakPos.x - ffx * CAM_BACK + rx * CAM_SIDE, CAM_UP, kayakPos.z - ffz * CAM_BACK + rz * CAM_SIDE)
    camLook.set(kayakPos.x + ffx * LOOK_AHEAD + rx * CAM_SIDE, 0.5, kayakPos.z + ffz * LOOK_AHEAD + rz * CAM_SIDE)
    camera.position.lerp(camPos, 1 - Math.exp(-3 * dt))
    camera.lookAt(camLook)
  })

  const moonPos = MOON_SKY_DIR.clone().multiplyScalar(120)
  return (
    <>
      {/* Sky dome and water follow the kayak, so neither ever shows an edge; the water's far side melts into fog */}
      <group ref={worldRef}>
        <mesh material={sky}>
          <sphereGeometry args={[150, 32, 16]} />
        </mesh>
        <mesh material={water} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[240, 240, 120, 120]} />
        </mesh>
        {/* The moon low over the horizon, in frame from the kayak (a fixed direction, so it moves with the group) */}
        <mesh material={moon} position={moonPos}>
          <sphereGeometry args={[4.5, 32, 24]} />
        </mesh>
      </group>
      <KayakBody pose={pose} materials={atlasMaterials ? undefined : kayakMaterials} onDip={onDip} excite={() => kick.current} />
      <points geometry={sparkGeo} material={sparks} frustumCulled={false} />
    </>
  )
}
