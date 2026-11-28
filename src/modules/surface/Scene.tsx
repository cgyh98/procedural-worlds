import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { useControls } from 'leva'
import { Vector3, type Mesh } from 'three'
import type { ModuleSceneProps } from '../types'
import { useSeafloor, FLOOR_Y } from '../seafloor/useSeafloor'
import { SeafloorView } from '../seafloor/Scene'
import { floodFromEdges } from '../biomes/floodFill'
import { BayPlankton } from '../biomes/BayPlankton'
import { bayWater } from '../../systems/bayTerrain'
import { clock } from '../../clock/clock'
import { Kayak } from './Kayak'

// The surface level: the same bay as the Tides & flood fill view (same terrain, same
// water level and tide, same tide-borne plankton), seen from a kayak on the water at
// night. You paddle; every stroke stirs the plankton into light (the excitation rule).
export function SurfaceScene({ debug }: ModuleSceneProps) {
  const seafloor = useSeafloor('raw')
  const { heights, resolution: n, size, depth, sampler } = seafloor
  const cell = size / (n - 1)

  const ui = useControls('Kayak & glow', {
    plankton: {
      value: 14000, min: 1000, max: 30000, step: 500,
      hint: 'How many dinoflagellates float in the bay. They drift with the tidal current; the kayak stirs the ones near it into light, and the trapped ones in enclosed lagoons glow on their own.',
    },
  })

  // The water level in height units: mean + range × tide (from the clock), as in the
  // flood fill step. The flood fill re-runs when it moves a 0.01 step.
  const levelNow = () => bayWater.mean + bayWater.range * clock.tide
  const [level, setLevel] = useState(() => Math.round(levelNow() * 100) / 100)
  useFrame(() => {
    const stepped = Math.round(levelNow() * 100) / 100
    if (stepped !== level) setLevel(stepped)
  })
  const flood = useMemo(() => floodFromEdges(n, (k) => heights[k] < level, 4), [n, heights, level])
  const waterY = () => FLOOR_Y + levelNow() * depth

  // Is there water at a world point (at the current tide)? Uses the smoothed
  // (bilinear) height, the same surface the terrain mesh draws, with a small margin so
  // the kayak never sits against a slope that pokes out of the water.
  const isWater = (x: number, z: number) => {
    if (Math.abs(x) > size / 2 - 0.5 || Math.abs(z) > size / 2 - 0.5) return false
    return sampler.height(x, z) < levelNow() - 0.025
  }
  const groundY = (x: number, z: number) => sampler.worldY(x, z)

  // Start in the most open water: a distance-from-land map (multi-source BFS: start
  // from every land cell at once, spread through the water one ring at a time), then
  // the water cell inside the bay furthest from any shore. Room to paddle around.
  const start = useMemo(() => {
    const low = bayWater.mean - bayWater.range // still water at low tide
    const dist = new Int32Array(n * n).fill(-1)
    const queue = new Int32Array(n * n)
    let head = 0
    let tail = 0
    for (let k = 0; k < n * n; k++)
      if (heights[k] >= low) {
        dist[k] = 0
        queue[tail++] = k
      }
    let best = (n >> 1) * n + (n >> 1)
    while (head < tail) {
      const k = queue[head++]
      const i = k % n
      const j = (k - i) / n
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ni = i + di
        const nj = j + dj
        if (ni < 4 || nj < 4 || ni >= n - 4 || nj >= n - 4) continue // stay off the map's edge
        const nk = nj * n + ni
        if (dist[nk] >= 0) continue
        dist[nk] = dist[k] + 1
        queue[tail++] = nk
        // only inside the bay (within 12 units of the centre), not the open sea at the map's corners
        const wx = -size / 2 + ni * cell
        const wz = -size / 2 + nj * cell
        if (wx * wx + wz * wz < 144 && (dist[nk] > dist[best] || dist[best] < 0)) best = nk
      }
    }
    const i = best % n
    const j = (best - i) / n
    return new Vector3(-size / 2 + i * cell, 0, -size / 2 + j * cell)
  }, [n, heights, size, cell])

  // Downhill direction of the seafloor at a point (for "the tide carries you to deeper water")
  const downhill = (x: number, z: number, out: Vector3) => {
    const e = 0.3
    out.set(sampler.height(x - e, z) - sampler.height(x + e, z), 0, sampler.height(x, z - e) - sampler.height(x, z + e))
    return out.lengthSq() > 1e-10 ? out.normalize() : out.set(0, 0, 0)
  }

  // The water: a translucent sheet at the tide level
  const water = useRef<Mesh>(null)
  useFrame(() => {
    if (water.current) water.current.position.y = waterY()
  })

  return (
    <>
      <SeafloorView seafloor={seafloor} debug={false} />
      <mesh ref={water} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
        <planeGeometry args={[size, size]} />
        <meshStandardMaterial color="#1d4f8c" emissive="#071a3a" transparent opacity={0.55} depthWrite={false} roughness={0.2} />
      </mesh>
      <BayPlankton
        n={n}
        size={size}
        y={() => waterY() + 0.02}
        water={(k) => heights[k] < level}
        dist={flood.dist}
        count={ui.plankton}
        speed={1.5}
        debug={debug}
        excite
        layer={0}
        pointSize={0.2}
      />
      <Kayak isWater={isWater} waterY={waterY} groundY={groundY} downhill={downhill} start={start} />
    </>
  )
}
