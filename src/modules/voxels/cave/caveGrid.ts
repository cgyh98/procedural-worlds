import { createPerlin3D } from '../../../lib/noise'
import type { VoxelGrid } from '../voxelGrid'

// ─────────────────────────────────────────────────────────────────────────────
// The dive's cave: a voxel rock outcrop you can swim into (modules 7–8 in the World)
//
// Same idea as the Caves lab: a DENSITY FUNCTION gives every point a number; rock
// wherever it's above 0. Here the function is built from three parts:
//   mound   1 − (distance from the centre in "ellipsoid units"): a rock dome
//   noise   3D fBm, so the walls are rough instead of a perfect dome
//   carve   tunnels and a chamber subtracted from it. They are carved on purpose
//           (capsules along line segments), so they are always wide enough to swim
//           through; pure noise caves can pinch shut.
// Everything is in the outcrop's LOCAL space: x/z centred, y = 0 at its base.
// ─────────────────────────────────────────────────────────────────────────────

export const CAVE = {
  width: 14, // x and z extent of the grid, world units
  bottom: -4, // the grid starts below the base (a skirt that sinks into the seafloor)
  top: 7,
  voxel: 0.25, // voxel size
  radius: 6.3, // dome radius (x/z)
  height: 6, // dome height
}

/** The chamber in the middle, and the two tunnels out of it (local space). */
export const CHAMBER = { x: 0, y: 2.4, z: 0, r: 2.4 }
export const TUNNELS = [
  // Tunnel A opens towards −x (where the player starts): the fish use this one
  { from: [CHAMBER.x, CHAMBER.y, CHAMBER.z], to: [-7.4, 1.6, 1.0], r: 1.35 },
  // Tunnel B leaves higher up, towards −z
  { from: [CHAMBER.x, CHAMBER.y + 0.4, CHAMBER.z], to: [-1.5, 3.4, -7.4], r: 1.25 },
] as const

export type CaveGrid = VoxelGrid & {
  density: Float32Array // density at each voxel centre (> 0 = rock)
}

// Distance from point p to the segment a→b (for the capsule tunnels)
function segmentDistance(px: number, py: number, pz: number, a: readonly number[], b: readonly number[]) {
  const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2]
  const apx = px - a[0], apy = py - a[1], apz = pz - a[2]
  const t = Math.max(0, Math.min(1, (apx * abx + apy * aby + apz * abz) / (abx * abx + aby * aby + abz * abz)))
  return Math.hypot(apx - abx * t, apy - aby * t, apz - abz * t)
}

/** The density at a local point: > 0 is rock. */
export function caveDensity(noise: (x: number, y: number, z: number) => number, x: number, y: number, z: number) {
  const { radius: R, height: H } = CAVE
  // Mound: an ellipsoid dome above the base; below it, a straight skirt into the ground
  const horiz = Math.hypot(x / R, z / R)
  const mound = y >= 0 ? 1 - Math.hypot(horiz, y / H) : 1 - horiz
  // Rough walls: 3 octaves of 3D noise
  const f = 0.45
  const rough = (noise(x * f, y * f, z * f) + 0.5 * noise(x * f * 2, y * f * 2, z * f * 2) + 0.25 * noise(x * f * 4, y * f * 4, z * f * 4)) / 1.75
  // Carve: how far inside the chamber or a tunnel (1 at its axis, 0 at its wall)
  let carve = 1 - Math.hypot(x - CHAMBER.x, y - CHAMBER.y, z - CHAMBER.z) / CHAMBER.r
  for (const t of TUNNELS) carve = Math.max(carve, 1 - segmentDistance(x, y, z, t.from, t.to) / (t.r * (1 + 0.25 * rough)))
  // Inside a carved space the density drops well below 0 (water), whatever the mound says
  return mound + 0.3 * rough - (carve > 0 ? 1.5 + 2 * carve : 0)
}

export function generateCave(seed: number): CaveGrid {
  const noise = createPerlin3D(seed)
  const nx = Math.round(CAVE.width / CAVE.voxel)
  const nz = nx
  const ny = Math.round((CAVE.top - CAVE.bottom) / CAVE.voxel)
  const density = new Float32Array(nx * ny * nz)
  const solid = new Uint8Array(nx * ny * nz)
  for (let j = 0; j < ny; j++)
    for (let k = 0; k < nz; k++)
      for (let i = 0; i < nx; i++) {
        const [x, y, z] = voxelCentre(i, j, k)
        const d = caveDensity(noise, x, y, z)
        const idx = (j * nz + k) * nx + i
        density[idx] = d
        solid[idx] = d > 0 ? 1 : 0
      }
  return { nx, ny, nz, solid, density }
}

/** Local position of a voxel's centre. */
export function voxelCentre(i: number, j: number, k: number): [number, number, number] {
  const v = CAVE.voxel
  return [-CAVE.width / 2 + (i + 0.5) * v, CAVE.bottom + (j + 0.5) * v, -CAVE.width / 2 + (k + 0.5) * v]
}

/**
 * Density at any local point, blended between the 8 surrounding voxel centres
 * (trilinear interpolation: the 3D version of the seafloor's bilinear sampling).
 * Outside the grid it's water (−1).
 */
export function sampleDensity(g: CaveGrid, x: number, y: number, z: number) {
  const v = CAVE.voxel
  const u = (x + CAVE.width / 2) / v - 0.5
  const w = (y - CAVE.bottom) / v - 0.5
  const s = (z + CAVE.width / 2) / v - 0.5
  if (u < 0 || w < 0 || s < 0 || u > g.nx - 1 || w > g.ny - 1 || s > g.nz - 1) return -1
  const i = Math.min(Math.floor(u), g.nx - 2)
  const j = Math.min(Math.floor(w), g.ny - 2)
  const k = Math.min(Math.floor(s), g.nz - 2)
  const fu = u - i, fw = w - j, fs = s - k
  const at = (a: number, b: number, c: number) => g.density[((j + b) * g.nz + (k + c)) * g.nx + (i + a)]
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t
  const c00 = lerp(at(0, 0, 0), at(1, 0, 0), fu)
  const c10 = lerp(at(0, 1, 0), at(1, 1, 0), fu)
  const c01 = lerp(at(0, 0, 1), at(1, 0, 1), fu)
  const c11 = lerp(at(0, 1, 1), at(1, 1, 1), fu)
  return lerp(lerp(c00, c10, fw), lerp(c01, c11, fw), fs)
}
