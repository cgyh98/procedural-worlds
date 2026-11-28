import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useControls } from 'leva'
import { Vector3 } from 'three'
import { player, type DisturbanceShape } from '../../systems/player'
import { seafloor } from '../../systems/seafloor'
import { sea } from '../../systems/sea'
import { clampCameraToCave, resolveCaveCollision } from '../../systems/caves'
import { useDescent } from '../../descent/useDescent'
import { useKeys } from './useKeys'

const TURN_SPEED = 2.2 // radians per second
const CAMERA_DISTANCE = 4.5 // behind the player (close enough to read the character)
const CAMERA_HEIGHT = 1.8 // above the player: look down at your trail, not along it
const CAMERA_FOLLOW = 4 // how quickly the camera catches up (higher = stiffer)
const BODY_CLEARANCE = 0.9 // the player's centre stays this far above the ground (about half the hero's height)
const CAMERA_CLEARANCE = 0.6 // the camera never dips closer than this to the ground
const SURFACE_CLEARANCE = 0.8 // the player's centre stays this far below the sea surface
const CAMERA_SURFACE_CLEARANCE = 0.25 // the camera stays under the water too
// Below the sea there is no visible surface (the focus is the water around you), so
// an invisible ceiling keeps you in the water column instead.
const CEILING = 7

// Scratch vectors, reused every frame so the loop never allocates.
// Module-level is fine: there is only ever one player.
const forward = new Vector3()
const cameraTarget = new Vector3()

// The player's movement and camera: swims with the keyboard, writes the shared player
// state (systems/player.ts) and drives the camera. It draws nothing itself: the body
// is <Jellyfish> or <MoonChild>, the debug shape is <WakeDebug>. Mount it BEFORE them, so this frame's
// position is ready when they draw.
//
//   W / S      swim forward / back
//   A / D      turn left / right   (also the arrow keys)
//   E / Q      rise / sink         (Space also rises)
//   Shift      burst: swim harder (more light, but scares creatures later)
export function Player() {
  const controls = useControls('Disturbance', {
    shape: {
      value: 'wake' as DisturbanceShape,
      options: { 'Wake ellipsoid': 'wake', Sphere: 'sphere' } as Record<string, DisturbanceShape>,
      hint: 'The shape of the water you stir. Sphere: same in every direction (only distance matters). Wake: an egg stretched out behind you, longer the faster you swim, like the churned water behind a real swimmer.',
    },
    radius: {
      value: 1, min: 0.3, max: 5, step: 0.05,
      hint: 'Base size r of the disturbance (the Gaussian falloff). Debug shows the shape around you.',
    },
    wake: {
      value: 1, min: 0, max: 3, step: 0.05,
      hint: 'Wake only: how much the zone stretches behind you as you speed up. Behind size = r × (1 + wake × speed/5).',
    },
    width: {
      value: 0.8, min: 0.2, max: 2, step: 0.05,
      hint: 'Wake only: sideways size, as a fraction of r. Lower = a slimmer trail.',
    },
    strength: {
      value: 0.6, min: 0, max: 2, step: 0.01,
      hint: 'How strongly nearby plankton get excited when you pass. A plankton right in your path collects about strength × radius × 2.5 in total.',
    },
    swimForce: {
      label: 'swim force',
      value: 10, min: 1, max: 30, step: 0.5,
      hint: 'How hard you push through the water (acceleration).',
    },
    drag: {
      label: 'water drag',
      value: 2.5, min: 0.2, max: 8, step: 0.1,
      hint: 'How quickly the water slows you down. Top speed ≈ swim force ÷ drag.',
    },
    burst: {
      value: 2.5, min: 1, max: 5, step: 0.1,
      hint: 'Swim force multiplier while holding Shift. Faster = bigger burst of light.',
    },
  })

  const keys = useKeys()
  const yaw = useRef(0) // heading angle around the vertical axis
  const spawned = useRef(false) // found a deep enough spot to start in (needs the seafloor)

  // Register as the active player while this component is mounted.
  useEffect(() => {
    player.active = true
    player.position.set(0, 1, 0) // until the seafloor is known (see SPAWN below)
    spawned.current = false
    player.velocity.set(0, 0, 0)
    return () => {
      player.active = false
    }
  }, [])

  // Copy the slider values into the shared state that other systems read.
  useEffect(() => {
    player.shape = controls.shape
    player.radius = controls.radius
    player.strength = controls.strength
    player.wake = controls.wake
    player.width = controls.width
  }, [controls.shape, controls.radius, controls.strength, controls.wake, controls.width])

  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 0.05)
    const k = keys.current
    const pressed = (...codes: string[]) => (codes.some((c) => k.has(c)) ? 1 : 0)

    // ── Steering ──
    // While the journey plays on its own (the video), swim a slow, wandering path
    const auto = useDescent.getState().autoplay
    const turn = pressed('KeyA', 'ArrowLeft') - pressed('KeyD', 'ArrowRight') + (auto ? Math.sin(performance.now() * 0.0003) * 0.3 : 0)
    yaw.current += turn * TURN_SPEED * dt
    player.heading = yaw.current
    // yaw = 0 faces −z (three.js "forward"); rotating by yaw around y:
    forward.set(-Math.sin(yaw.current), 0, -Math.cos(yaw.current))

    // ── Swimming: push → velocity, drag → slow down ──
    const thrust = auto ? 0.45 : pressed('KeyW', 'ArrowUp') - pressed('KeyS', 'ArrowDown')
    const lift = pressed('KeyE', 'Space') - pressed('KeyQ')
    const force = controls.swimForce * (pressed('ShiftLeft', 'ShiftRight') ? controls.burst : 1)

    player.velocity.addScaledVector(forward, thrust * force * dt)
    player.velocity.y += lift * force * dt
    // Water drag as exponential decay: frame-rate independent, and it creates a
    // natural top speed where push and drag balance (≈ force / drag).
    player.velocity.multiplyScalar(Math.exp(-controls.drag * dt))

    player.position.addScaledVector(player.velocity, dt)

    const ground = seafloor.sampler

    // ── SPAWN: start in water deep enough to swim ──
    // The centre of the bay can be shallow (or dry at low tide), so the first frame
    // the seafloor is known, spiral out from the centre to the first spot with at
    // least 2.5 units of water, and start halfway down.
    if (ground && !spawned.current && sea.surfaceY !== Infinity) {
      spawned.current = true
      search: for (let r = 0; r < 18; r += 0.75)
        for (let a = 0; a < 16; a++) {
          const x = Math.cos((a / 16) * Math.PI * 2) * r
          const z = Math.sin((a / 16) * Math.PI * 2) * r
          const floor = ground.worldY(x, z)
          if (sea.surfaceY - floor >= 2.5) {
            player.position.set(x, (floor + sea.surfaceY) / 2, z)
            break search
          }
        }
    }

    // ── The sea surface (moves with the tide) ──
    // sea.surfaceY is Infinity when there is no surface, so this never triggers then.
    const maxY = sea.surfaceY === Infinity ? CEILING : sea.surfaceY - SURFACE_CLEARANCE
    if (player.position.y > maxY) {
      player.position.y = maxY
      if (player.velocity.y > 0) player.velocity.y = 0
    }

    // ── Solid seafloor (a heightfield collision), AFTER the surface: the ground wins ──
    // The terrain is a heightmap: one height per (x, z). So "am I inside the ground?"
    // is a single question: is my y below the ground's y right here? If so, put the
    // player back on top and cancel the downward speed (the floor pushes back).
    // Sideways speed is kept, so you glide along the slope instead of sticking.
    if (ground) {
      const floor = ground.worldY(player.position.x, player.position.z)
      const minY = floor + BODY_CLEARANCE
      if (player.position.y < minY) {
        player.position.y = minY
        if (player.velocity.y < 0) player.velocity.y = 0
      }
      // ── Too shallow? The water carries you downhill ──
      // Where the water is shallower than the body needs (the tide went out), push
      // the player along the downhill direction of the seafloor (minus its gradient),
      // harder the shallower it is, until it reaches deep enough water again.
      const need = BODY_CLEARANCE + SURFACE_CLEARANCE
      const depth = sea.surfaceY - floor
      if (depth < need) {
        const e = 0.4
        const gx = ground.worldY(player.position.x + e, player.position.z) - ground.worldY(player.position.x - e, player.position.z)
        const gz = ground.worldY(player.position.x, player.position.z + e) - ground.worldY(player.position.x, player.position.z - e)
        const len = Math.hypot(gx, gz) || 1
        const push = Math.min(need - depth, 2) * 4 // units per second²
        player.velocity.x -= (gx / len) * push * dt
        player.velocity.z -= (gz / len) * push * dt
      }
    }

    // ── The cave walls (a voxel density field): pushed out along the gradient ──
    resolveCaveCollision(player.position, player.velocity)
    player.speed = player.velocity.length()

    // During the descent (Enter) the camera belongs to the descent, not the follow cam
    if (useDescent.getState().phase !== 'idle') return

    // ── Follow camera ──
    // Target: behind (opposite of forward) and above the player.
    cameraTarget.copy(player.position).addScaledVector(forward, -CAMERA_DISTANCE)
    cameraTarget.y += CAMERA_HEIGHT
    // Move a fraction of the way there each frame. 1 − e^(−k·dt) is the frame-rate
    // independent version of "close 10% of the gap per frame": a smooth trailing camera.
    camera.position.lerp(cameraTarget, 1 - Math.exp(-CAMERA_FOLLOW * dt))
    // Keep the camera above the ground too (a ridge behind you would otherwise swallow it)
    if (ground) {
      const camMin = ground.worldY(camera.position.x, camera.position.z) + CAMERA_CLEARANCE
      if (camera.position.y < camMin) camera.position.y = camMin
    }
    camera.position.y = Math.min(camera.position.y, sea.surfaceY === Infinity ? CEILING + 2 : sea.surfaceY - CAMERA_SURFACE_CLEARANCE)
    // Inside the cave the camera comes in closer instead of sitting in the rock
    clampCameraToCave(player.position, camera.position)
    camera.lookAt(player.position)
  })

  return null
}
