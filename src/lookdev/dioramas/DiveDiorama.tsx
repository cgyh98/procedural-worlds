import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, LineBasicMaterial, MeshBasicMaterial, PlaneGeometry, Vector3, type BufferAttribute, type Vector4 } from 'three'
import { createParticleMaterial, createSurfaceMaterial, createTentacleMaterial, STIR_N } from '../shaders'
import { noise2, seeded, useStyled } from '../useStyled'
import { DOWNWELLING, type LookStyle } from '../styles'
import { JellyfishBody, JELLY_RADIUS, type HeroPose, type JellyfishMaterials } from '../../hero/JellyfishBody'
import { createBellMaterial } from '../../hero/jellyfishShader'
import { BELL, CORE, TENTACLE_ROOT, TENTACLE_TIP } from '../../modules/disturbance/glowPalette'
import { easeAwake } from '../stillness'

// View 3 · underwater: the ACTUAL hero jellyfish (src/hero/JellyfishBody.tsx), the
// same sculpted bell, GPU pulse wave and Verlet tentacles the atlas uses, dressed in
// the gallery's styled materials. It swims a slow circle; the follow camera is the
// atlas's (4.5 behind, 1.8 above). Each contraction fires `onPulse`: the disturbance
// (a painted ring on the floor, and a boost to nearby plankton's excitation).
const CAM_BACK = 4.5, CAM_UP = 1.8
const PLANKTON = 3200 // mostly invisible until stirred, so it needs more of them
const PATH_R = 2.2, SWIM_Y = -0.4
const camPos = new Vector3(), tmp = new Vector3()

export function DiveDiorama({ style, atlasMaterials = false }: { style: LookStyle; atlasMaterials?: boolean }) {
  const floor = useStyled(() => createSurfaceMaterial(3), style, DOWNWELLING, 'sand')
  const rock = useStyled(() => createSurfaceMaterial(0), style, DOWNWELLING)
  const bell = useStyled(() => createSurfaceMaterial(0, 0.7, true, true), style, DOWNWELLING, 'living')
  const core = useStyled(() => createSurfaceMaterial(0, 2.2), style, DOWNWELLING, 'living')
  const plankton = useStyled(() => createParticleMaterial(3), style, DOWNWELLING)
  const excite = useRef(new Float32Array(PLANKTON))
  const pulsed = useRef(false)
  const ribbon = useStyled(createTentacleMaterial, style, DOWNWELLING, 'living')
  const awake = useRef(1)
  const path = useRef(0) // seconds spent swimming (stops when held still)
  const stirIndex = useRef(0)

  // The pose the hero body reads; this diorama writes it each frame (the atlas's Player does the same job there)
  const pose = useMemo<HeroPose>(() => ({ position: new Vector3(PATH_R, SWIM_Y, 0), // the path's start: the tentacles hang from here on frame one
    velocity: new Vector3(), speed: 0, heading: 0 }), [])

  // Optional: the atlas's own glow materials (membrane shader, canals, line tentacles), to compare against the styles
  const atlas = useMemo<JellyfishMaterials | null>(() => {
    if (!atlasMaterials) return null
    return {
      bell: createBellMaterial(JELLY_RADIUS, BELL, CORE),
      core: new MeshBasicMaterial({ color: CORE, toneMapped: false }),
      tentacleMode: 'lines',
      tentacles: new LineBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false }),
      tentacleColor: (f, _e, out) => out.copy(TENTACLE_ROOT).lerp(TENTACLE_TIP, f),
      arms: new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.75, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, toneMapped: false }),
      armColor: (f, e, out) => out.copy(BELL).multiplyScalar(e === 0 ? 0.35 : 0.6).lerp(TENTACLE_TIP, f * 0.8),
    }
  }, [atlasMaterials])
  useEffect(() => () => { if (atlas) for (const m of [atlas.bell, atlas.core, atlas.tentacles, atlas.arms]) m.dispose() }, [atlas])
  // Painted ribbons: the vertex colour carries (along, across) for createTentacleMaterial
  const materials = useMemo<JellyfishMaterials>(() => {
    const coords = (f: number, e: 0 | 1, out: Color) => { out.r = f; out.g = e; out.b = 0 }
    return { bell, core, arms: ribbon, tentacleMode: 'ribbons', tentacles: ribbon, tentacleColor: coords, armColor: coords }
  }, [bell, core, ribbon])

  const floorGeo = useMemo(() => {
    const g = new PlaneGeometry(34, 34, 70, 70)
    g.rotateX(-Math.PI / 2)
    const p = g.attributes.position as BufferAttribute
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i)
      p.setY(i, -2.4 + noise2(x * 0.18, z * 0.18) * 1.6 + noise2(x * 0.5 + 9, z * 0.5) * 0.5)
    }
    g.computeVertexNormals()
    return g
  }, [])
  useEffect(() => () => floorGeo.dispose(), [floorGeo])

  const rocks = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * Math.PI * 2 + 0.4, r = 3.5 + (i % 3) * 1.2
        const x = Math.cos(a) * r, z = Math.sin(a) * r
        return { pos: [x, -2.4 + noise2(x * 0.18, z * 0.18) * 1.6 + 0.1, z] as [number, number, number], s: 0.5 + ((i * 7) % 5) * 0.14 }
      }),
    [],
  )

  const planktonGeo = useMemo(() => {
    const rand = seeded(23)
    const pos = new Float32Array(PLANKTON * 3), seed = new Float32Array(PLANKTON)
    for (let i = 0; i < PLANKTON; i++) {
      pos.set([(rand() - 0.5) * 14, -1.9 + rand() * 3.6, (rand() - 0.5) * 14], i * 3)
      seed[i] = rand()
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(pos, 3))
    g.setAttribute('aSeed', new Float32BufferAttribute(seed, 1))
    g.setAttribute('aExcite', new Float32BufferAttribute(new Float32Array(PLANKTON), 1))
    return g
  }, [])

  // A contraction: the disturbance. Sonar ring on the floor and rocks, and a flag for the plankton loop.
  const onPulse = (at: Vector3) => {
    const t = floor.uniforms.uTime.value as number
    floor.uniforms.uPulse.value.set(at.x, at.y, at.z, t)
    rock.uniforms.uPulse.value.set(at.x, at.y, at.z, t)
    for (const m of [floor, rock]) (m.uniforms.uStir.value as Vector4[])[stirIndex.current % STIR_N].set(at.x, at.y, at.z, t)
    stirIndex.current++
    pulsed.current = true
  }

  // Motion runs on accumulated, clamped frame time (not the wall clock), so a slow or
  // paused frame never teleports the subject: the physics and the path stay in step
  const time = useRef(0)
  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 0.05)
    if (dt <= 0) return // nothing to advance (a paused or duplicated frame)
    time.current += dt
    awake.current = easeAwake(awake.current, dt)
    path.current += dt * awake.current
    for (const m of [bell, core, ribbon]) m.uniforms.uAwake.value = awake.current
    ribbon.uniforms.uPulsePhase.value = bell.uniforms.uPulsePhase.value
    pose.pulseRate = awake.current
    const t = path.current
    // The jellyfish drifts along a slow circle, bobbing; velocity from the path's tangent
    const a = t * 0.1
    const fx = -Math.sin(a), fz = Math.cos(a)
    pose.position.set(Math.cos(a) * PATH_R, SWIM_Y + Math.sin(t * 0.7) * 0.25, Math.sin(a) * PATH_R)
    pose.velocity.set(fx * 0.22, Math.cos(t * 0.7) * 0.18, fz * 0.22).multiplyScalar(awake.current) // the path's real speed
    pose.speed = pose.velocity.length()
    pose.heading = Math.atan2(-fx, -fz)

    // Plankton excitation: near the jellyfish, a burst at each pulse; decays every frame
    const fired = pulsed.current
    pulsed.current = false
    const pos = planktonGeo.attributes.position as BufferAttribute
    const ex = planktonGeo.attributes.aExcite as BufferAttribute
    const arr = excite.current
    const decay = Math.exp(-0.55 * dt) // the painted trail lingers a little longer
    for (let i = 0; i < PLANKTON; i++) {
      tmp.set(pos.getX(i), pos.getY(i), pos.getZ(i))
      const d = tmp.distanceTo(pose.position)
      const near = Math.max(0, 1 - d / 1.6)
      let v = arr[i] * decay + near * near * 1.2 * dt * awake.current
      if (fired && d < 2.4) v += (1 - d / 2.4) * 0.9
      arr[i] = Math.min(1.6, v)
      ex.setX(i, arr[i])
    }
    ex.needsUpdate = true

    // Follow camera: behind and above, looking at the jellyfish
    camPos.set(pose.position.x - fx * CAM_BACK, pose.position.y + CAM_UP, pose.position.z - fz * CAM_BACK)
    camera.position.lerp(camPos, 1 - Math.exp(-3 * dt))
    camera.lookAt(pose.position)
  })

  return (
    <>
      <mesh geometry={floorGeo} material={floor} />
      {rocks.map((r, i) => (
        <mesh key={i} material={rock} position={r.pos} scale={r.s} rotation={[i, i * 0.7, 0]}>
          <icosahedronGeometry args={[1, 1]} />
        </mesh>
      ))}
      <JellyfishBody pose={pose} materials={atlas ?? materials} onPulse={onPulse} />
      <points geometry={planktonGeo} material={plankton} frustumCulled={false} />
    </>
  )
}
