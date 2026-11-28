import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Group, Vector3 } from 'three'
import { useKeys } from '../disturbance/useKeys'
import { createHeroMaterial, createOutlineMaterial } from '../disturbance/heroShader'
import { player } from '../../systems/player'
import { useDescent } from '../../descent/useDescent'

// ─────────────────────────────────────────────────────────────────────────────
// The kayak: the disturbance at the surface (the human scale between the bay and the
// jellyfish). In real bioluminescent bays, night kayak tours leave trails of light:
// every stroke makes the dinoflagellates flash.
//
// It moves on the water plane only (y = the water level). It writes the shared
// player state, so the SAME excitation rule that lights plankton around the
// jellyfish lights the surface plankton around the kayak.
// Drawn "sketched": the painted toon shader + an ink outline (inverted hull), like the
// painted jellyfish.
//   W / S  paddle forward / back     A / D  turn
// ─────────────────────────────────────────────────────────────────────────────

const TURN = 1.6 // radians per second
const PUSH = 3.2 // acceleration
const DRAG = 1.8
// The follow camera (the journey's hand-off uses the same numbers)
export const KAYAK_CAM_BACK = 3.4
export const KAYAK_CAM_UP = 1.6
const forward = new Vector3()
const target = new Vector3()
const drift = new Vector3()

type Props = {
  isWater: (x: number, z: number) => boolean // is there water at this point (at the current tide)?
  waterY: () => number // world height of the water surface right now
  groundY: (x: number, z: number) => number // world height of the terrain (keeps the camera out of the hills)
  downhill: (x: number, z: number, out: Vector3) => Vector3 // direction to deeper water
  start: Vector3 // where the kayak starts (in a lagoon)
}

export function Kayak({ isWater, waterY, groundY, downhill, start }: Props) {
  const group = useRef<Group>(null)
  const paddle = useRef<Group>(null)
  const keys = useKeys()
  const yaw = useRef(0)
  const stroke = useRef(0) // paddle phase (advances with speed)
  const velRef = useRef(new Vector3())
  const posRef = useRef<Vector3 | null>(null)

  const paint = useMemo(() => createHeroMaterial(), [])
  const ink = useMemo(() => createOutlineMaterial(), [])
  useEffect(() => () => (paint.dispose(), ink.dispose()), [paint, ink])

  // Be the player while the kayak is on the water: the plankton react to it
  useEffect(() => {
    player.active = true
    player.radius = 0.55 // a paddle stirs a smaller patch than the jellyfish's wake
    player.strength = 1.2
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
    yaw.current += (pressed('KeyA', 'ArrowLeft') - pressed('KeyD', 'ArrowRight')) * TURN * dt
    forward.set(-Math.sin(yaw.current), 0, -Math.cos(yaw.current))
    const thrust = pressed('KeyW', 'ArrowUp') - pressed('KeyS', 'ArrowDown')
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

    // Follow camera, low over the water (the descent/journey owns it while moving between levels)
    if (useDescent.getState().phase !== 'idle') return
    target.copy(pos).addScaledVector(forward, -KAYAK_CAM_BACK)
    target.y = pos.y + KAYAK_CAM_UP
    camera.position.lerp(target, 1 - Math.exp(-3 * dt))
    camera.position.y = Math.max(camera.position.y, groundY(camera.position.x, camera.position.z) + 0.6, pos.y + 0.5)
    camera.lookAt(pos.x, pos.y + 0.15, pos.z)
  })

  // Parts: hull (long squashed ellipsoid), paddler (a small rounded body + head), paddle
  const part = (scale: [number, number, number], position: [number, number, number] = [0, 0, 0]) => (
    <group position={position}>
      <mesh material={paint} scale={scale}>
        <sphereGeometry args={[1, 20, 12]} />
      </mesh>
      <mesh material={ink} scale={scale}>
        <sphereGeometry args={[1, 20, 12]} />
      </mesh>
    </group>
  )
  return (
    <group ref={group}>
      {part([0.12, 0.05, 0.48])}
      {part([0.07, 0.11, 0.07], [0, 0.1, 0.04])}
      {part([0.045, 0.045, 0.045], [0, 0.23, 0.04])}
      <group ref={paddle} position={[0, 0.14, 0.02]}>
        {part([0.36, 0.008, 0.008])}
        {part([0.03, 0.005, 0.06], [0.36, 0, 0])}
        {part([0.03, 0.005, 0.06], [-0.36, 0, 0])}
      </group>
    </group>
  )
}
