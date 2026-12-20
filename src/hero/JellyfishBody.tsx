import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, Group, LineSegments, Material, Mesh, Quaternion, ShaderMaterial, Vector3 } from 'three'
import { buildBellGeometry } from './jellyfishGeometry'
import { createChainLines, createChainRibbons, createChains, stepChains, updateChainLines, updateChainRibbons } from './chains'

// ─────────────────────────────────────────────────────────────────────────────
// The jellyfish body: a hero asset that only DRAWS. It reads a pose (position,
// velocity, speed) that something else writes each frame (the atlas's Player, the
// look-dev gallery's idle path) and never touches controls or stores, so the same
// body can be mounted anywhere.
//
//   BELL: the sculpted scalloped dome (jellyfishGeometry.ts). It tilts towards the
//   swim direction (bell-first) and pulses: the pulse phase is written into every
//   material that has a `uPulsePhase` uniform, and the vertex wave (bellWave.ts)
//   does the squeezing on the GPU. Faster swimming = faster pulsing.
//
//   TENTACLES (many, thin, long) and ORAL ARMS (four, frilly, short) are Verlet
//   chains (chains.ts): they lag and drag behind when the bell turns or pulses.
//   Tentacles hang from the bell's margin, arms from under its centre. Each chain's
//   root follows the squeeze, so a pulse ripples down the tentacles too.
//
// Materials are passed in, so the atlas picks the glow or painted look and the
// look-dev gallery passes its styled materials. `onPulse` fires at the start of
// each contraction: the disturbance.
// ─────────────────────────────────────────────────────────────────────────────

export interface HeroPose {
  position: Vector3
  velocity: Vector3
  speed: number
  heading: number
  pulseRate?: number // multiplies the pulse speed; 0 = resting (default 1)
}

export interface JellyfishMaterials {
  bell: Material
  outline?: Material // painted style: the ink outline, drawn on the same geometry
  core: Material
  tentacleMode: 'lines' | 'ribbons'
  tentacles: Material // LineBasicMaterial for lines, a mesh material for ribbons
  tentacleColor: (f: number, edge: 0 | 1, out: Color) => void // f = 0 root … 1 tip
  arms: Material
  armColor: (f: number, edge: 0 | 1, out: Color) => void
}

interface Props {
  pose: HeroPose
  materials: JellyfishMaterials
  radius?: number
  onPulse?: (position: Vector3) => void
}

export const JELLY_RADIUS = 0.28
const TENTACLES = 12, TENTACLE_POINTS = 16, TENTACLE_SEGMENT = 0.085
const ARMS = 4, ARM_POINTS = 11, ARM_SEGMENT = 0.055
const RIBBON_WIDTH = 0.022
const ARM_WIDTH = 0.034

const UP = new Vector3(0, 1, 0)
const dir = new Vector3(), targetQuat = new Quaternion(), down = new Vector3(), tmp = new Vector3()

/** Write a uniform if the material has it (ShaderMaterials only; others ignore it). */
function setUniform(mat: Material | undefined, name: string, value: number) {
  const u = (mat as ShaderMaterial | undefined)?.uniforms
  if (u && u[name]) u[name].value = value
}

export function JellyfishBody({ pose, materials, radius = JELLY_RADIUS, onPulse }: Props) {
  const bellRef = useRef<Group>(null)
  const coreRef = useRef<Mesh>(null)
  const tentacleRef = useRef<LineSegments | Mesh>(null)
  const armRef = useRef<Mesh>(null)
  const phase = useRef(0)

  const bellGeo = useMemo(() => buildBellGeometry(radius), [radius])
  const tentacles = useMemo(() => createChains(TENTACLES, TENTACLE_POINTS, TENTACLE_SEGMENT), [])
  const arms = useMemo(() => createChains(ARMS, ARM_POINTS, ARM_SEGMENT), [])
  const tentacleGeo = useMemo(() => {
    if (materials.tentacleMode === 'lines') {
      const root = new Color(), tip = new Color()
      materials.tentacleColor(0, 1, root)
      materials.tentacleColor(1, 1, tip)
      return createChainLines(tentacles, root, tip)
    }
    return createChainRibbons(tentacles, materials.tentacleColor)
  }, [materials, tentacles])
  const armGeo = useMemo(() => createChainRibbons(arms, materials.armColor), [materials, arms])
  useEffect(() => () => { bellGeo.dispose(); tentacleGeo.dispose(); armGeo.dispose() }, [bellGeo, tentacleGeo, armGeo])

  // Where the chains attach, in the bell's local space (before the squeeze)
  const tentacleAnchors = useMemo(
    () => Array.from({ length: TENTACLES }, (_, i) => { const a = (i / TENTACLES) * Math.PI * 2; return new Vector3(Math.cos(a) * radius * 0.92, -0.01, Math.sin(a) * radius * 0.92) }),
    [radius],
  )
  const armAnchors = useMemo(
    () => Array.from({ length: ARMS }, (_, i) => { const a = (i / ARMS) * Math.PI * 2 + 0.4; return new Vector3(Math.cos(a) * radius * 0.22, radius * 0.1, Math.sin(a) * radius * 0.22) }),
    [radius],
  )
  const tentacleWorld = useMemo(() => tentacleAnchors.map(() => new Vector3()), [tentacleAnchors])
  const armWorld = useMemo(() => armAnchors.map(() => new Vector3()), [armAnchors])

  useFrame(({ clock, camera }, delta) => {
    const bell = bellRef.current
    if (!bell) return
    const dt = Math.min(delta, 0.05)
    const t = clock.elapsedTime

    // ── Bell: follow, tilt bell-first, pulse ──
    bell.position.copy(pose.position)
    const tilt = Math.min(pose.speed / 3, 1) * 0.85
    if (pose.speed > 0.05) dir.copy(pose.velocity).divideScalar(pose.speed)
    else dir.copy(UP)
    dir.lerp(UP, 1 - tilt).normalize()
    targetQuat.setFromUnitVectors(UP, dir)
    bell.quaternion.slerp(targetQuat, 1 - Math.exp(-4 * dt))

    const before = phase.current
    phase.current += dt * (1.2 + pose.speed * 0.6) * Math.PI * (pose.pulseRate ?? 1)
    if (Math.floor(before / (Math.PI * 2)) !== Math.floor(phase.current / (Math.PI * 2))) onPulse?.(bell.position)
    const contraction = Math.max(0, Math.sin(phase.current))
    const excite = Math.min(1, pose.speed / 3)
    for (const m of [materials.bell, materials.outline]) {
      setUniform(m, 'uPulsePhase', phase.current)
      setUniform(m, 'uTime', t)
      setUniform(m, 'uExcite', excite)
    }
    if (coreRef.current) coreRef.current.scale.setScalar(0.8 + 0.4 * contraction)

    // ── Chains: anchors follow the bell (and the rim's squeeze), then Verlet step ──
    const delay = ((materials.bell as ShaderMaterial).uniforms?.uPulseDelay?.value as number | undefined) ?? 1.6
    const amount = ((materials.bell as ShaderMaterial).uniforms?.uPulseAmount?.value as number | undefined) ?? 0.22
    const rimSqueeze = 1 - amount * Math.max(0, Math.sin(phase.current - delay))
    down.set(0, -1, 0).applyQuaternion(bell.quaternion)
    for (let i = 0; i < TENTACLES; i++) {
      tmp.copy(tentacleAnchors[i])
      tmp.x *= rimSqueeze; tmp.z *= rimSqueeze
      tentacleWorld[i].copy(tmp.applyQuaternion(bell.quaternion).add(bell.position))
    }
    for (let i = 0; i < ARMS; i++) armWorld[i].copy(tmp.copy(armAnchors[i]).applyQuaternion(bell.quaternion).add(bell.position))
    // Drag: a contraction pushes water past the tentacles, so they drag more during the squeeze
    stepChains(tentacles, tentacleWorld, down, dt, t, 0.1 + 0.08 * contraction, 0.25, 0.6)
    stepChains(arms, armWorld, down, dt, t + 3, 0.14, 0.12, 0.5)

    if (tentacleRef.current) {
      if (materials.tentacleMode === 'lines') updateChainLines(tentacleGeo, tentacles)
      else updateChainRibbons(tentacleGeo, tentacles, camera.position, (f) => RIBBON_WIDTH * Math.pow(1 - f, 0.7))
    }
    // Oral arms: frilly: the width ripples along the arm and tapers to the tip
    if (armRef.current) updateChainRibbons(armGeo, arms, camera.position, (f) => ARM_WIDTH * (1 - f * 0.8) * (0.7 + 0.3 * Math.sin(f * 18 + t * 3)))
  })

  return (
    <>
      <group ref={bellRef}>
        <mesh geometry={bellGeo} material={materials.bell} frustumCulled={false} />
        {materials.outline && <mesh geometry={bellGeo} material={materials.outline} frustumCulled={false} />}
        {/* The core: the animal's glowing heart, flashing with the pulse */}
        <mesh ref={coreRef} position={[0, radius * 0.38, 0]} material={materials.core}>
          <sphereGeometry args={[radius * 0.2, 16, 12]} />
        </mesh>
      </group>
      {/* Chains live in world space and move every frame, so culling is off */}
      {materials.tentacleMode === 'lines' ? (
        <lineSegments ref={tentacleRef as React.RefObject<LineSegments>} geometry={tentacleGeo} material={materials.tentacles} frustumCulled={false} />
      ) : (
        <mesh ref={tentacleRef as React.RefObject<Mesh>} geometry={tentacleGeo} material={materials.tentacles} frustumCulled={false} />
      )}
      <mesh ref={armRef} geometry={armGeo} material={materials.arms} frustumCulled={false} />
    </>
  )
}
