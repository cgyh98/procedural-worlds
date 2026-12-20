import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute, LineSegments, Points, type BufferAttribute } from 'three'
import { createGlowTexture } from '../../lib/glowTexture'
import { mulberry32 } from '../../lib/random'
import { clock } from '../../clock/clock'
import { decayFactor, disturbance } from '../../systems/excitation'
import { usePaint } from '../../style/paint/paint'
import { player } from '../../systems/player'

// ─────────────────────────────────────────────────────────────────────────────
// Plankton carried through the bay's mouth by the tide (why bays glow).
//
// THE CURRENT IS A VECTOR FIELD MADE FROM THE FLOOD FILL. The flood fill already
// knows, for every water cell, how many steps it is from the open sea (`dist`). The
// direction in which that distance grows points INTO the bays and lagoons; the
// opposite direction points out to sea. So:
//     velocity = tideFlow × speed × (direction of increasing distance)
//   flood tide (water rising, tideFlow > 0): plankton are pushed in through the mouths
//   ebb tide   (water falling, tideFlow < 0): pushed back out
//   slack water (high/low tide): they only drift
// Water the flood can't reach (an enclosed bay) has no current at all: whatever
// plankton are inside stay there. That's the real reason bioluminescent bays like
// Mosquito Bay glow: a narrow mouth lets the tide bring plankton in but slows them
// on the way out, so they gather. Here, plankton in enclosed water glow brighter.
// ─────────────────────────────────────────────────────────────────────────────

const OPEN = new Color(0.12, 0.3, 1.1) // plankton in the open, connected water: dim blue
const TRAPPED = new Color(0.45, 2.2, 1.4) // plankton in enclosed water: the bay glow
const STIRRED = new Color(0.3, 0.95, 1.25) // a flash when stirred (blue-white); many flash at once, so keep each one modest
const ARROW_STEP = 6 // debug arrows: one every 6 cells

type Props = {
  n: number
  size: number
  y: number | (() => number) // world height of the water surface (a function if it moves with the tide)
  water: (k: number) => boolean // is this cell underwater at the current level?
  dist: Int32Array // flood fill distance from the open sea (−1 = enclosed / not water)
  count: number
  speed: number
  debug: boolean
  excite?: boolean // react to the player (the kayak) with the shared excitation rule
  layer?: number // how deep under the surface they spread (world units)
  pointSize?: number // point size
}

export function BayPlankton({ n, size, y, water, dist, count, speed, debug, excite = false, layer = 0.9, pointSize = 0.45 }: Props) {
  const pointsRef = useRef<Points>(null)
  const arrowsRef = useRef<LineSegments>(null)
  const cell = size / (n - 1)

  // 1. The field: for every cell, the unit direction in which the distance to the
  //    open sea grows (central differences over neighbours that are also connected).
  const field = useMemo(() => {
    const dir = new Float32Array(n * n * 2)
    const d = (i: number, j: number, fallback: number) => {
      if (i < 0 || j < 0 || i >= n || j >= n) return fallback
      const v = dist[j * n + i]
      return v < 0 ? fallback : v
    }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const k = j * n + i
        const here = dist[k]
        if (here < 0) continue // land or enclosed water: no current
        // A missing neighbour counts as "here", so the edge of the water adds no push
        const gx = d(i + 1, j, here) - d(i - 1, j, here)
        const gz = d(i, j + 1, here) - d(i, j - 1, here)
        const len = Math.hypot(gx, gz)
        if (len > 0) {
          dir[k * 2] = gx / len
          dir[k * 2 + 1] = gz / len
        }
      }
    return dir
  }, [dist, n])

  // 2. The plankton: positions in the plane of the water, seeded. Kept in a ref (not a
  //    memo) because the frame loop changes them every frame; re-seeded when the count
  //    or map size changes.
  const state = useRef<{ count: number; size: number; pos: Float32Array; glow: Float32Array; rand: () => number; depth: Float32Array; exc: Float32Array } | null>(null)
  const plankton = () => {
    if (!state.current || state.current.count !== count || state.current.size !== size) {
      const rand = mulberry32(31)
      const pos = new Float32Array(count * 2)
      for (let p = 0; p < count; p++) {
        pos[p * 2] = (rand() - 0.5) * size
        pos[p * 2 + 1] = (rand() - 0.5) * size
      }
      // each plankton floats at its own depth just under the surface (a layer, not a sheet)
      const depth = new Float32Array(count)
      for (let p = 0; p < count; p++) depth[p] = rand() * rand() * layer
      state.current = { count, size, pos, glow: new Float32Array(count), rand, depth, exc: new Float32Array(count) }
    }
    return state.current
  }

  const geometry = useMemo(() => {
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(new Float32Array(count * 3), 3))
    geo.setAttribute('color', new Float32BufferAttribute(new Float32Array(count * 3), 3))
    return geo
  }, [count])
  useEffect(() => () => geometry.dispose(), [geometry])

  const arrowGeometry = useMemo(() => {
    const m = Math.ceil(n / ARROW_STEP)
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(new Float32Array(m * m * 2 * 3), 3))
    return geo
  }, [n])
  useEffect(() => () => arrowGeometry.dispose(), [arrowGeometry])

  const texture = useMemo(() => createGlowTexture(), [])

  const cellOf = (x: number, z: number) => {
    const i = Math.round((x + size / 2) / cell)
    const j = Math.round((z + size / 2) / cell)
    if (i < 0 || j < 0 || i >= n || j >= n) return -1
    return j * n + i
  }

  useFrame((_, delta) => {
    const pts = pointsRef.current
    if (!pts) return
    const dt = Math.min(delta, 0.05)
    const { pos, glow, rand, depth, exc } = plankton()
    const keep = decayFactor(0.8, dt)
    const flow = clock.tideFlow * speed // + in, − out
    const surfaceY = typeof y === 'function' ? y() : y
    const drift = 0.35 // random wander, in world units per second
    const posAttr = pts.geometry.attributes.position as BufferAttribute
    const colAttr = pts.geometry.attributes.color as BufferAttribute
    const out = posAttr.array as Float32Array
    const col = colAttr.array as Float32Array

    for (let p = 0; p < count; p++) {
      let x = pos[p * 2]
      let z = pos[p * 2 + 1]
      let k = cellOf(x, z)
      // Off the map or on land (the tide went out from under it): reappear somewhere in the water
      if (k < 0 || !water(k)) {
        for (let tries = 0; tries < 20; tries++) {
          x = (rand() - 0.5) * size
          z = (rand() - 0.5) * size
          k = cellOf(x, z)
          if (k >= 0 && water(k)) break
        }
        glow[p] = 0
        if (k < 0 || !water(k)) continue // no water found this frame: try again next frame
      }
      // Advection along the tidal current + a little random drift
      const vx = field[k * 2] * flow + (rand() - 0.5) * 2 * drift
      const vz = field[k * 2 + 1] * flow + (rand() - 0.5) * 2 * drift
      const nx = x + vx * dt
      const nz = z + vz * dt
      // Only move into water. Blocked by the shore? Try sliding along it (only x, then
      // only z), so plankton follow the coastline instead of piling up in a line on it.
      for (const [tx, tz] of [[nx, nz], [nx, z], [x, nz]]) {
        const tk = cellOf(tx, tz)
        if (tk >= 0 && water(tk)) {
          x = tx
          z = tz
          k = tk
          break
        }
      }
      pos[p * 2] = x
      pos[p * 2 + 1] = z

      // Glow eases towards "trapped" in enclosed water, "open" elsewhere
      const target = dist[k] < 0 ? 1 : 0
      glow[p] += (target - glow[p]) * Math.min(1, dt * 1.5)
      const g = glow[p]
      // Fade out towards the map's border, so the field has no hard square edge
      const edge = Math.min(size / 2 - Math.abs(x), size / 2 - Math.abs(z)) / (size * 0.22)
      const fadeEdge = Math.min(Math.max(edge, 0), 1)
      out[p * 3] = x
      out[p * 3 + 1] = surfaceY - depth[p]
      out[p * 3 + 2] = z
      // Stirred by the player (the kayak's strokes): the one excitation rule
      let e = 0
      if (excite) {
        e = Math.min((exc[p] + disturbance(x - player.position.x, surfaceY - depth[p] - player.position.y, z - player.position.z) * dt * 1.2) * keep, 1.2)
        exc[p] = e
      }
      col[p * 3] = ((OPEN.r + (TRAPPED.r - OPEN.r) * g) * (excite ? 0.35 : 1) + STIRRED.r * e) * fadeEdge
      col[p * 3 + 1] = ((OPEN.g + (TRAPPED.g - OPEN.g) * g) * (excite ? 0.35 : 1) + STIRRED.g * e) * fadeEdge
      col[p * 3 + 2] = ((OPEN.b + (TRAPPED.b - OPEN.b) * g) * (excite ? 0.35 : 1) + STIRRED.b * e) * fadeEdge
    }
    posAttr.needsUpdate = true
    colAttr.needsUpdate = true

    // Debug: the current as arrows, scaled by how hard the tide is flowing right now
    const arrows = arrowsRef.current
    if (arrows) {
      const a = arrows.geometry.attributes.position as BufferAttribute
      const arr = a.array as Float32Array
      let v = 0
      const len = cell * ARROW_STEP * 0.8 * clock.tideFlow
      for (let j = 0; j < n; j += ARROW_STEP)
        for (let i = 0; i < n; i += ARROW_STEP) {
          const kk = j * n + i
          const x0 = -size / 2 + i * cell
          const z0 = -size / 2 + j * cell
          const on = dist[kk] >= 0 ? 1 : 0
          arr.set([x0, surfaceY + 0.03, z0, x0 + field[kk * 2] * len * on, surfaceY + 0.03, z0 + field[kk * 2 + 1] * len * on], v)
          v += 6
        }
      a.needsUpdate = true
    }
  })

  const paintDots = usePaint('dab') // the painted night: each plankton a soft point, coloured by how stirred it is

  return (
    <>
      <points ref={pointsRef} geometry={geometry} frustumCulled={false}>
        <pointsMaterial ref={paintDots} map={texture} vertexColors size={pointSize} transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </points>
      {debug && (
        <lineSegments ref={arrowsRef} geometry={arrowGeometry} frustumCulled={false}>
          <lineBasicMaterial color="#ffb347" transparent opacity={0.8} />
        </lineSegments>
      )}
    </>
  )
}
