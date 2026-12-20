import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute, Points, Vector3, type BufferAttribute } from 'three'
import { useSeafloor } from '../../seafloor/useSeafloor'
import { buildVoxelMesh, hash3 } from '../voxelMesh'
import { CAVE, CHAMBER, TUNNELS, generateCave, sampleDensity, voxelCentre } from './caveGrid'
import { caves } from '../../../systems/caves'
import { player } from '../../../systems/player'
import { bayWaterY } from '../../../systems/bayTerrain'
import { decayFactor, disturbance } from '../../../systems/excitation'
import { createGlowTexture } from '../../../lib/glowTexture'
import { usePaint } from '../../../style/paint/paint'
import { FlashlightFish } from './FlashlightFish'

const CAVE_LIFE = new Color(0.35, 2.0, 1.25) // sea-green life on the cave walls
const MAX_LIFE = 700

/** Where the outcrop sits in the world, and how it's turned. */
export type CavePlacement = { x: number; y: number; z: number; angle: number }

// The cave in the World: a voxel rock outcrop on the seafloor that you can swim into.
//
//   1. Placement: search the seafloor near the start for the deepest spot whose
//      footprint is fairly level, so the dome stays under the sea surface; turn it so
//      tunnel A opens towards where the player starts.
//   2. Rock: the voxel grid (caveGrid.ts), drawn with the same visible-face mesher as
//      the Caves lab.
//   3. Solid: publishes the density (in world space) to systems/caves.ts, so the
//      player and camera collide with the walls.
//   4. Covered: each frame, is there rock straight above the player? Then moonlight
//      can't reach you; the atmosphere dims the resting light (caves.covered).
//   5. Cave life: glowing spots on the inside walls, following the excitation rule.
export function CaveOutcrop({ debug }: { debug: boolean }) {
  const { sampler } = useSeafloor()
  const grid = useMemo(() => generateCave(11), [])

  // 1. Placement: the spot nearest the start where the whole chamber and tunnel A
  //    stay under water at low tide, on ground level enough for the skirt to reach.
  //    (In the bay that means the flat abyss just outside the islands.)
  const place = useMemo<CavePlacement>(() => {
    const lowWater = bayWaterY(-1) - 0.6
    let best: { x: number; z: number; base: number; d: number } | null = null
    let deepest = { x: 0, z: 0, base: Infinity, d: 0 }
    for (let x = -18; x <= 18; x += 1)
      for (let z = -18; z <= 18; z += 1) {
        let maxY = -Infinity
        let minY = Infinity
        for (let a2 = 0; a2 < 16; a2++)
          for (const r of [0, CAVE.radius * 0.45, CAVE.radius * 0.9]) {
            const y = sampler.worldY(x + Math.cos(a2) * r, z + Math.sin(a2) * r)
            maxY = Math.max(maxY, y)
            minY = Math.min(minY, y)
          }
        const base = maxY - 0.3
        const d = Math.hypot(x, z)
        if (base < deepest.base) deepest = { x, z, base, d }
        const fits = base + CHAMBER.y + CHAMBER.r < lowWater && maxY - minY < -CAVE.bottom - 0.5
        if (fits && (!best || d < best.d)) best = { x, z, base, d }
      }
    const spot = best ?? deepest // nothing fits: the deepest spot (the chamber may touch the surface)
    // Turn so local −x (tunnel A's direction) points at the origin, where you start
    const len = Math.hypot(spot.x, spot.z) || 1
    return { x: spot.x, y: spot.base, z: spot.z, angle: Math.atan2(-spot.z / len, spot.x / len) }
  }, [sampler])

  // World ↔ local (rotation about y by `angle`, then the offset)
  const toLocal = useMemo(() => {
    const c = Math.cos(place.angle), s = Math.sin(place.angle)
    return (x: number, y: number, z: number, out: Vector3) => {
      const dx = x - place.x, dz = z - place.z
      return out.set(dx * c - dz * s, y - place.y, dx * s + dz * c)
    }
  }, [place])
  const toWorld = useMemo(() => {
    const c = Math.cos(place.angle), s = Math.sin(place.angle)
    return (x: number, y: number, z: number, out: Vector3) => out.set(x * c + z * s + place.x, y + place.y, -x * s + z * c + place.z)
  }, [place])

  // 2. Rock mesh
  const geometry = useMemo(() => buildVoxelMesh(grid, CAVE.voxel, grid.ny, grid.ny).geometry, [grid])
  useEffect(() => () => geometry.dispose(), [geometry])

  // 3. Solid: the density in world space
  useEffect(() => {
    const tmp = new Vector3()
    caves.density = (x, y, z) => {
      toLocal(x, y, z, tmp)
      return sampleDensity(grid, tmp.x, tmp.y, tmp.z)
    }
    return () => {
      caves.density = null
      caves.covered = 0
    }
  }, [grid, toLocal])

  // 5. Cave life: water voxels next to rock, with rock somewhere above (inside the cave)
  const life = useMemo(() => {
    const { nx, ny, nz, solid } = grid
    const rock = (i: number, j: number, k: number) => i >= 0 && j >= 0 && k >= 0 && i < nx && j < ny && k < nz && solid[(j * nz + k) * nx + i] === 1
    const pts: number[] = []
    const w = new Vector3()
    for (let j = 1; j < ny - 1 && pts.length < MAX_LIFE * 3; j++)
      for (let k = 1; k < nz - 1; k++)
        for (let i = 1; i < nx - 1; i++) {
          if (rock(i, j, k) || hash3(i, j, k) > 0.09) continue
          const touches = rock(i + 1, j, k) || rock(i - 1, j, k) || rock(i, j + 1, k) || rock(i, j - 1, k) || rock(i, j, k + 1) || rock(i, j, k - 1)
          if (!touches) continue
          let covered = false
          for (let up = j + 1; up < ny && !covered; up++) covered = rock(i, up, k)
          if (!covered) continue
          const [x, y, z] = voxelCentre(i, j, k)
          toWorld(x, y, z, w)
          pts.push(w.x, w.y, w.z)
        }
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(pts, 3))
    geo.setAttribute('color', new Float32BufferAttribute(new Float32Array(pts.length), 3))
    return geo
  }, [grid, toWorld])
  useEffect(() => () => life.dispose(), [life])
  const excitation = useRef(new Float32Array(0))
  const lifeRef = useRef<Points>(null)
  const texture = useMemo(() => createGlowTexture(), [])

  const local = useMemo(() => new Vector3(), [])
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)

    // 4. Covered: march straight up from the player; rock above = inside the cave
    toLocal(player.position.x, player.position.y, player.position.z, local)
    let covered = 0
    if (Math.abs(local.x) < CAVE.width / 2 && Math.abs(local.z) < CAVE.width / 2)
      for (let y = local.y + 0.6; y < CAVE.top; y += 0.35)
        if (sampleDensity(grid, local.x, y, local.z) > 0) {
          covered = 1
          break
        }
    caves.covered += (covered - caves.covered) * Math.min(1, dt * 2.5)

    // 5. Cave life glow: the excitation rule
    const pts = lifeRef.current
    if (!pts) return
    const pos = pts.geometry.attributes.position as BufferAttribute
    const col = pts.geometry.attributes.color as BufferAttribute
    if (excitation.current.length !== pos.count) excitation.current = new Float32Array(pos.count)
    const exc = excitation.current
    const keep = decayFactor(0.5, dt)
    const p = pos.array as Float32Array
    const c = col.array as Float32Array
    for (let i = 0; i < pos.count; i++) {
      const e = Math.min((exc[i] + disturbance(p[i * 3] - player.position.x, p[i * 3 + 1] - player.position.y, p[i * 3 + 2] - player.position.z) * dt * 1.5) * keep, 2)
      exc[i] = e
      const b = 0.05 + e * 1.6 // barely there at rest: in the dark cave, you are the light
      c[i * 3] = CAVE_LIFE.r * b
      c[i * 3 + 1] = CAVE_LIFE.g * b
      c[i * 3 + 2] = CAVE_LIFE.b * b
    }
    col.needsUpdate = true
  })

  // Path the fish take: chamber → out through tunnel A → a spot outside the entrance
  const fishPath = useMemo(() => {
    const t = TUNNELS[0]
    const out = [t.to[0] * 1.35, t.to[1] + 0.8, t.to[2] * 1.35]
    return [[CHAMBER.x, CHAMBER.y, CHAMBER.z], t.to, out].map(([x, y, z]) => toWorld(x, y, z, new Vector3()))
  }, [toWorld])

  // The painted night: the rock as painted planes, the cave life as soft points
  const paintRock = usePaint('body')
  const paintLife = usePaint('dab')

  return (
    <>
      <group position={[place.x, place.y + CAVE.bottom, place.z]} rotation={[0, place.angle, 0]}>
        <mesh geometry={geometry}>
          <meshStandardMaterial ref={paintRock} vertexColors roughness={1} />
        </mesh>
      </group>
      <points ref={lifeRef} geometry={life} frustumCulled={false}>
        <pointsMaterial ref={paintLife} map={texture} vertexColors size={0.32} transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </points>
      <FlashlightFish path={fishPath} debug={debug} />
    </>
  )
}
