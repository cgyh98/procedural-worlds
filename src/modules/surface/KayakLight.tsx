import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Points, Vector3, type BufferAttribute } from 'three'
import { createGlowTexture } from '../../lib/glowTexture'
import { mulberry32 } from '../../lib/random'
import { useKeys } from '../disturbance/useKeys'
import { player } from '../../systems/player'
import { useDescent } from '../../descent/useDescent'
import { MOON_SKY_DIR } from './sky'
import { kayakCameraPose } from './kayakCamera'
import { BELL, CORE, TENTACLE_ROOT, TENTACLE_TIP } from '../disturbance/glowPalette'

// ─────────────────────────────────────────────────────────────────────────────
// The kayak: the disturbance at the surface (the human scale between the bay and the
// jellyfish). In real bioluminescent bays, night kayak tours leave trails of light:
// every stroke makes the dinoflagellates flash.
//
// It moves on the water plane only (y = the water level). It writes the shared
// player state, so the SAME excitation rule that lights plankton around the
// jellyfish lights the surface plankton around the kayak.
// Drawn in light, in the same language as the glow jellyfish (below the surface):
// translucent additive shells like its bell, a small bright core like its heart, and
// lines of light in its tentacle gradient (sea-green → deep blue). Same colours.
//   W / S  paddle forward / back     A / D  turn
// ─────────────────────────────────────────────────────────────────────────────

const TURN = 1.6 // radians per second
const PUSH = 3.2 // acceleration
const DRAG = 1.8
const camLook = new Vector3()
const forward = new Vector3()
const target = new Vector3()
const blade = new Vector3()
const SPARKS = 420 // pool of paddle sparks
const SPARK_LIFE = 1.3 // seconds
const drift = new Vector3()

// Autopilot: when the kayak paddles itself (the journey, or the page opened with
// ?autopilot to record the video), it looks ahead along a fan of headings and turns
// toward the most open water, so it keeps paddling around the bay instead of nosing
// into the shore. Clearance = how far you can go along a heading before hitting land.
const AUTOPILOT = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('autopilot')
const LOOK = 2.5 // how far ahead it looks (about 2 s at cruising speed)
const LOOK_STEP = 0.25
const FAN = [-1.2, -0.6, 0, 0.6, 1.2] // headings to compare, radians from straight ahead
function clearance(isWater: (x: number, z: number) => boolean, x: number, z: number, heading: number) {
  for (let d = LOOK_STEP; d <= LOOK; d += LOOK_STEP) if (!isWater(x - Math.sin(heading) * d, z - Math.cos(heading) * d)) return d - LOOK_STEP
  return LOOK
}

type Props = {
  isWater: (x: number, z: number) => boolean // is there water at this point (at the current tide)?
  waterY: () => number // world height of the water surface right now
  groundY: (x: number, z: number) => number // world height of the terrain (keeps the camera out of the hills)
  downhill: (x: number, z: number, out: Vector3) => Vector3 // direction to deeper water
  start: Vector3 // where the kayak starts (in a lagoon)
}

// The version on the live site: the kayak AND its paddler drawn in light.
// Kayak.tsx is the sculpted hull; 'body' in Kayak & glow switches between them.
export function KayakLight({ isWater, waterY, groundY, downhill, start }: Props) {
  const group = useRef<Group>(null)
  const paddle = useRef<Group>(null)
  const keys = useKeys()
  // Start turned a little left of the moon: it hangs in the upper right third of the frame
  const yaw = useRef(Math.atan2(-MOON_SKY_DIR.x, -MOON_SKY_DIR.z) + 0.32)
  const stroke = useRef(0) // paddle phase (advances with speed)
  const velRef = useRef(new Vector3())
  const posRef = useRef<Vector3 | null>(null)

  // Paddle sparks: when a blade dips in, a little burst of flashing dinoflagellates
  // that spreads and fades (a pool of points reused round-robin)
  const sparksRef = useRef<Points>(null)
  const sparkState = useRef({ vel: new Float32Array(SPARKS * 3), age: new Float32Array(SPARKS).fill(SPARK_LIFE), next: 0, rand: mulberry32(5), lastSide: 0 })
  const sparkGeometry = useMemo(() => {
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(new Float32Array(SPARKS * 3), 3))
    geo.setAttribute('color', new Float32BufferAttribute(new Float32Array(SPARKS * 3), 3))
    return geo
  }, [])
  useEffect(() => () => sparkGeometry.dispose(), [sparkGeometry])
  const glow = useMemo(() => createGlowTexture(), [])
  // Drawn in light, like the glow jellyfish: lines in the tentacle gradient
  // (sea-green → deep blue), built once: the gunwale (the hull's rim) as an ellipse,
  // a keel line, and the paddle shaft
  const lines = useMemo(() => {
    const pos: number[] = []
    const col: number[] = []
    const seg = (a: number[], b: number[], ca: Color, cb: Color) => {
      pos.push(...a, ...b)
      col.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b)
    }
    const N = 28
    const rim = (i: number) => {
      const t = (i / N) * Math.PI * 2
      return [Math.sin(t) * 0.12, 0.035, Math.cos(t) * 0.48]
    }
    const along = (i: number) => (Math.cos((i / N) * Math.PI * 2) + 1) / 2 // 1 bow … 0 stern
    const c1 = new Color()
    const c2 = new Color()
    for (let i = 0; i < N; i++) {
      c1.copy(TENTACLE_TIP).lerp(TENTACLE_ROOT, 0.35 + 0.65 * along(i))
      c2.copy(TENTACLE_TIP).lerp(TENTACLE_ROOT, 0.35 + 0.65 * along(i + 1))
      seg(rim(i), rim(i + 1), c1, c2)
    }
    seg([0, -0.045, 0.46], [0, -0.045, -0.46], TENTACLE_ROOT, TENTACLE_TIP) // keel
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(pos, 3))
    geo.setAttribute('color', new Float32BufferAttribute(col, 3))
    return geo
  }, [])
  const paddleLine = useMemo(() => {
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute([-0.36, 0, 0, 0, 0, 0, 0, 0, 0, 0.36, 0, 0], 3))
    const r = TENTACLE_ROOT
    const t = TENTACLE_TIP
    geo.setAttribute('color', new Float32BufferAttribute([t.r, t.g, t.b, r.r, r.g, r.b, r.r, r.g, r.b, t.r, t.g, t.b], 3))
    return geo
  }, [])
  useEffect(() => () => (lines.dispose(), paddleLine.dispose()), [lines, paddleLine])

  // Be the player while the kayak is on the water: the plankton react to it
  useEffect(() => {
    player.active = true
    player.radius = 0.55 // a paddle stirs a smaller patch than the jellyfish's wake
    player.strength = 0.8
    player.shape = 'wake'
    return () => {
      player.active = false
    }
  }, [])

  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 0.05)
    if (!posRef.current) posRef.current = start.clone()
    const pos = posRef.current
    const vel = velRef.current
    const k = keys.current
    const pressed = (...codes: string[]) => (codes.some((c) => k.has(c)) ? 1 : 0)
    // While the journey plays on its own (the video), the kayak paddles a gentle curve,
    // steering away from the shore when open water ahead runs short
    const auto = useDescent.getState().autoplay || AUTOPILOT
    let autoTurn = 0
    let ahead = LOOK
    if (auto) {
      ahead = clearance(isWater, pos.x, pos.z, yaw.current)
      if (ahead < LOOK * 0.8) {
        let best = 0
        let bestScore = -Infinity
        for (const a of FAN) {
          const score = clearance(isWater, pos.x, pos.z, yaw.current + a) - Math.abs(a) * 0.2 // prefer small turns
          if (score > bestScore) {
            bestScore = score
            best = a
          }
        }
        autoTurn = Math.sign(best) * Math.min(1, Math.abs(best) / 0.6)
      } else autoTurn = Math.sin(performance.now() * 0.0004) * 0.35
    }
    yaw.current += (pressed('KeyA', 'ArrowLeft') - pressed('KeyD', 'ArrowRight') + autoTurn) * TURN * dt
    forward.set(-Math.sin(yaw.current), 0, -Math.cos(yaw.current))
    const thrust = auto ? (ahead < 0.6 ? 0.25 : 0.7) : pressed('KeyW', 'ArrowUp') - pressed('KeyS', 'ArrowDown') // ease off to turn near the shore
    vel.addScaledVector(forward, thrust * PUSH * dt)
    vel.multiplyScalar(Math.exp(-DRAG * dt))

    // Only into water: try the full step, then sliding along the shore (x only, z only)
    const nx = pos.x + vel.x * dt
    const nz = pos.z + vel.z * dt
    if (isWater(nx, nz)) pos.set(nx, pos.y, nz)
    else if (isWater(nx, pos.z)) {
      pos.x = nx
      vel.z *= 0.5
    } else if (isWater(pos.x, nz)) {
      pos.z = nz
      vel.x *= 0.5
    } else vel.multiplyScalar(-0.3) // bumped the shore
    // The tide went out from under the kayak? It drifts downhill to deeper water.
    if (!isWater(pos.x, pos.z)) pos.addScaledVector(downhill(pos.x, pos.z, drift), dt * 1.5)
    pos.y = waterY()

    const speed = vel.length()
    player.position.set(pos.x, pos.y - 0.05, pos.z)
    player.velocity.copy(vel)
    player.speed = speed
    player.heading = yaw.current

    // The body: float on the water, bob a little, face the heading
    const g = group.current
    if (g) {
      g.position.set(pos.x, pos.y + 0.02 + Math.sin(performance.now() * 0.002) * 0.01, pos.z)
      g.rotation.set(0, yaw.current, Math.sin(stroke.current) * 0.06)
    }
    // Paddle: alternate strokes, faster the faster you go
    stroke.current += dt * (1.5 + speed * 5)
    if (paddle.current) paddle.current.rotation.set(Math.sin(stroke.current) * 0.5, 0, Math.sin(stroke.current) * 0.9)

    // ── Paddle sparks: a burst each time a blade dips (the stroke changes side) ──
    const sp = sparksRef.current
    if (sp && paddle.current) {
      const st = sparkState.current
      const side = Math.sign(Math.sin(stroke.current))
      const sPos = sp.geometry.attributes.position as BufferAttribute
      const sCol = sp.geometry.attributes.color as BufferAttribute
      if (side !== st.lastSide && speed > 0.15) {
        blade.set(0.36 * side, 0, 0)
        paddle.current.localToWorld(blade)
        for (let b = 0; b < 16; b++) {
          const i = st.next
          st.next = (st.next + 1) % SPARKS
          st.age[i] = 0
          const a = st.rand() * Math.PI * 2
          const r = 0.2 + st.rand() * 0.5
          sPos.setXYZ(i, blade.x + Math.cos(a) * 0.05, pos.y + 0.01, blade.z + Math.sin(a) * 0.05)
          st.vel[i * 3] = Math.cos(a) * r
          st.vel[i * 3 + 1] = 0
          st.vel[i * 3 + 2] = Math.sin(a) * r
        }
      }
      st.lastSide = side
      for (let i = 0; i < SPARKS; i++) {
        if (st.age[i] >= SPARK_LIFE) {
          sCol.setXYZ(i, 0, 0, 0)
          continue
        }
        st.age[i] += dt
        const life = 1 - st.age[i] / SPARK_LIFE
        sPos.setXYZ(i, sPos.getX(i) + st.vel[i * 3] * dt * life, pos.y + 0.01, sPos.getZ(i) + st.vel[i * 3 + 2] * dt * life)
        const b = life * life * 2.2
        sCol.setXYZ(i, 0.55 * b, 1.7 * b, 2.2 * b)
      }
      sPos.needsUpdate = true
      sCol.needsUpdate = true
    }

    // Follow camera, low over the water (the descent/journey owns it while moving between levels)
    if (useDescent.getState().phase !== 'idle') return
    kayakCameraPose(pos, yaw.current, target, camLook)
    camera.position.lerp(target, 1 - Math.exp(-3 * dt))
    camera.position.y = Math.max(camera.position.y, groundY(camera.position.x, camera.position.z) + 0.6, pos.y + 0.5)
    camera.lookAt(camLook)
  })

  // Parts, in the glow jellyfish's language: translucent additive shells (like its
  // bell), a small bright core (like its heart), lines of light (like its tentacles)
  const shell = (scale: [number, number, number], position: [number, number, number] = [0, 0, 0], opacity = 0.32) => (
    <mesh position={position} scale={scale}>
      <sphereGeometry args={[1, 20, 12]} />
      <meshBasicMaterial color={BELL} transparent opacity={opacity} side={DoubleSide} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
    </mesh>
  )
  const lineMat = <lineBasicMaterial vertexColors transparent blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
  return (
    <>
    <points ref={sparksRef} geometry={sparkGeometry} frustumCulled={false}>
      <pointsMaterial map={glow} vertexColors size={0.09} transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
    </points>
    <group ref={group}>
      {shell([0.12, 0.05, 0.48], [0, 0, 0], 0.22)}
      <lineSegments geometry={lines}>{lineMat}</lineSegments>
      {shell([0.07, 0.11, 0.07], [0, 0.1, 0.04])}
      {shell([0.045, 0.045, 0.045], [0, 0.23, 0.04], 0.4)}
      {/* the paddler's heart: a small core of light, like the jellyfish's */}
      <mesh position={[0, 0.12, 0.04]}>
        <sphereGeometry args={[0.018, 10, 8]} />
        <meshBasicMaterial color={CORE} toneMapped={false} />
      </mesh>
      <group ref={paddle} position={[0, 0.14, 0.02]}>
        <lineSegments geometry={paddleLine}>{lineMat}</lineSegments>
        {shell([0.03, 0.005, 0.06], [0.36, 0, 0], 0.5)}
        {shell([0.03, 0.005, 0.06], [-0.36, 0, 0], 0.5)}
      </group>
    </group>
    </>
  )
}
