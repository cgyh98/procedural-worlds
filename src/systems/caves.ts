import { Vector3 } from 'three'

// Shared cave state: the dive's voxel cave as solid rock (like systems/seafloor.ts for
// the terrain). Written by <CaveOutcrop> in the World; read by the player (collision),
// the camera (don't end up inside rock) and the atmosphere (moonlight can't reach in).
//
//   density(x, y, z)  world position → > 0 inside rock (blended between voxels)
//   covered           0 … 1, eased: how much rock is above the player right now.
//                     1 = deep in the cave, where no moonlight reaches.
export const caves: {
  density: ((x: number, y: number, z: number) => number) | null
  covered: number
} = {
  density: null,
  covered: 0,
}

const n = new Vector3()
const BODY = 0.45 // the player's collision radius
const PROBES = [
  [0, 0, 0], [BODY, 0, 0], [-BODY, 0, 0], [0, BODY, 0], [0, -BODY, 0], [0, 0, BODY], [0, 0, -BODY],
] as const

// The density's gradient points towards denser rock; its opposite is "out of the wall".
function gradient(d: (x: number, y: number, z: number) => number, p: Vector3, out: Vector3) {
  const e = 0.12
  out.set(
    d(p.x + e, p.y, p.z) - d(p.x - e, p.y, p.z),
    d(p.x, p.y + e, p.z) - d(p.x, p.y - e, p.z),
    d(p.x, p.y, p.z + e) - d(p.x, p.y, p.z - e),
  )
  return out.lengthSq() > 1e-12 ? out.normalize() : out.set(0, 1, 0)
}

/**
 * Keep a body out of the rock. If the centre or any of 6 points around it (at the body
 * radius) is inside rock, push it a little way out along the gradient, and cancel the
 * part of its velocity that points into the wall, so you slide along the cave wall
 * instead of sticking. Repeats a few times for corners.
 */
export function resolveCaveCollision(p: Vector3, v: Vector3) {
  const d = caves.density
  if (!d) return
  for (let iter = 0; iter < 8; iter++) {
    let worst = -Infinity
    for (const [ox, oy, oz] of PROBES) worst = Math.max(worst, d(p.x + ox, p.y + oy, p.z + oz))
    if (worst <= 0) return
    gradient(d, p, n)
    p.addScaledVector(n, -0.1)
    const into = v.dot(n)
    if (into > 0) v.addScaledVector(n, -into)
  }
}

/**
 * Spring arm for the follow camera: walk from the player towards where the camera
 * wants to be; stop just before the first rock, so the camera never sits inside the
 * cave walls (it comes in closer behind you instead).
 */
export function clampCameraToCave(player: Vector3, camera: Vector3) {
  const d = caves.density
  if (!d) return
  const dx = camera.x - player.x, dy = camera.y - player.y, dz = camera.z - player.z
  const len = Math.hypot(dx, dy, dz)
  const steps = Math.ceil(len / 0.15)
  for (let s = 1; s <= steps; s++) {
    const t = s / steps
    if (d(player.x + dx * t, player.y + dy * t, player.z + dz * t) > -0.15) {
      const back = Math.max(0, (s - 1.5) / steps)
      camera.set(player.x + dx * back, player.y + dy * back, player.z + dz * back)
      return
    }
  }
}
