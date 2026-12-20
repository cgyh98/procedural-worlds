import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, Points, Vector3, type BufferAttribute } from 'three'
import { createGlowTexture } from '../../lib/glowTexture'
import { mulberry32 } from '../../lib/random'
import { useKeys } from '../disturbance/useKeys'
import { player } from '../../systems/player'
import { useDescent } from '../../descent/useDescent'
import { MOON_SKY_DIR } from './sky'
import { kayakCameraPose } from './kayakCamera'
import { useWorld } from '../../store/useWorld'
import { exposure } from '../atmosphere/moonLight'
import { usePaint } from '../../style/paint/paint'
import { KayakBody, type KayakPose } from '../../hero/KayakBody'

// ─────────────────────────────────────────────────────────────────────────────
// The kayak: the disturbance at the surface (the human scale between the bay and the
// jellyfish). In real bioluminescent bays, night kayak tours leave trails of light:
// every stroke makes the dinoflagellates flash.
//
// It moves on the water plane only (y = the water level). It writes the shared
// player state, so the SAME excitation rule that lights plankton around the
// jellyfish lights the surface plankton around the kayak.
// This file is the CONTROLLER (keys, autopilot, shore collision, camera, paddle
// swirls). The boat itself (lofted hull, pitching, banking, the paddle stroke) is
// the hero asset in src/hero/KayakBody.tsx: it reads the pose written here.
//   W / S  paddle forward / back     A / D  turn
// ─────────────────────────────────────────────────────────────────────────────

const TURN = 1.6 // radians per second
const PUSH = 3.2 // acceleration
const DRAG = 1.8
const camLook = new Vector3()
const forward = new Vector3()
const target = new Vector3()
const SPARKS = 480 // pool of paddle sparks
const SPARK_LIFE = 1.4 // seconds
const swirlTangent = new Vector3()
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

export function Kayak({ isWater, waterY, groundY, downhill, start }: Props) {
  const keys = useKeys()
  // The pose the hero body reads (position on the water, heading, speed, paddling or not)
  const pose = useMemo<KayakPose>(() => ({ position: new Vector3(), yaw: 0, speed: 0, paddling: false }), [])
  // Start turned a little left of the moon: it hangs in the upper right third of the frame
  const yaw = useRef(Math.atan2(-MOON_SKY_DIR.x, -MOON_SKY_DIR.z) + 0.32)
  const velRef = useRef(new Vector3())
  const posRef = useRef<Vector3 | null>(null)

  // Paddle sparks: when a blade dips in, a little burst of flashing dinoflagellates
  // that spreads and fades (a pool of points reused round-robin)
  const sparksRef = useRef<Points>(null)
  const sparkState = useRef({ vel: new Float32Array(SPARKS * 3), spin: new Float32Array(SPARKS), age: new Float32Array(SPARKS).fill(SPARK_LIFE), next: 0, rand: mulberry32(5) })
  const sparkGeometry = useMemo(() => {
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(new Float32Array(SPARKS * 3), 3))
    geo.setAttribute('color', new Float32BufferAttribute(new Float32Array(SPARKS * 3), 3))
    return geo
  }, [])
  useEffect(() => () => sparkGeometry.dispose(), [sparkGeometry])
  const glow = useMemo(() => createGlowTexture(), [])
  const paintSparks = usePaint('dab') // the painted night: the swirls glow in the same colours as the plankton they stir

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

    // The body reads this pose (the hero asset floats, pitches, banks and paddles itself)
    pose.position.copy(pos)
    pose.yaw = yaw.current
    pose.speed = speed
    pose.paddling = thrust !== 0 || speed > 0.25

    // ── Paddle swirls: advance the pool (new swirls are spawned by the body's onDip) ──
    const sp = sparksRef.current
    if (sp) {
      const st = sparkState.current
      const sPos = sp.geometry.attributes.position as BufferAttribute
      const sCol = sp.geometry.attributes.color as BufferAttribute
      for (let i = 0; i < SPARKS; i++) {
        if (st.age[i] >= SPARK_LIFE) {
          sCol.setXYZ(i, 0, 0, 0)
          continue
        }
        st.age[i] += dt
        const life = 1 - st.age[i] / SPARK_LIFE
        // Swirl: the velocity turns a little every frame (the sign = which side dipped),
        // so each burst curls into a small eddy instead of spreading straight out
        const turn = st.spin[i] * 2.4 * dt
        const vx = st.vel[i * 3], vz = st.vel[i * 3 + 2]
        st.vel[i * 3] = vx * Math.cos(turn) - vz * Math.sin(turn)
        st.vel[i * 3 + 2] = vx * Math.sin(turn) + vz * Math.cos(turn)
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

  // A blade dips: a burst of flashing dinoflagellates that curls into an eddy,
  // clockwise on one side and anticlockwise on the other (alternating with the stroke)
  const onDip = (side: 1 | -1, at: Vector3) => {
    const st = sparkState.current
    if (pose.speed < 0.15) return
    swirlTangent.set(-Math.sin(pose.yaw), 0, -Math.cos(pose.yaw)) // the boat's forward
    const sPos = sparkGeometry.attributes.position as BufferAttribute
    for (let b = 0; b < 18; b++) {
      const i = st.next
      st.next = (st.next + 1) % SPARKS
      st.age[i] = 0
      st.spin[i] = side
      const a = st.rand() * Math.PI * 2
      const r = 0.15 + st.rand() * 0.45
      sPos.setXYZ(i, at.x + Math.cos(a) * 0.05, at.y, at.z + Math.sin(a) * 0.05)
      // Outward from the blade, with a push backwards along the boat (the stroke's pull)
      st.vel[i * 3] = Math.cos(a) * r - swirlTangent.x * 0.35
      st.vel[i * 3 + 1] = 0
      st.vel[i * 3 + 2] = Math.sin(a) * r - swirlTangent.z * 0.35
    }
  }

  return (
    <>
      <points ref={sparksRef} geometry={sparkGeometry} frustumCulled={false}>
        <pointsMaterial ref={paintSparks} map={glow} vertexColors size={0.09} transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </points>
      {/* The hero asset: the moon sets how lit the hull is; the gunwale glows more the faster you paddle */}
      <KayakBody pose={pose} onDip={onDip} exposure={() => exposure(useWorld.getState().moonPhase)} excite={() => Math.min(1, pose.speed / 2)} />
    </>
  )
}
