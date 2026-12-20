import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { useControls } from 'leva'
import { Vector3, type DirectionalLight } from 'three'
import type { ModuleSceneProps } from '../types'
import { useSeafloor, FLOOR_Y } from '../seafloor/useSeafloor'
import { Terrain } from '../seafloor/Terrain'
import { floodFromEdges } from '../biomes/floodFill'
import { BayPlankton } from '../biomes/BayPlankton'
import { bayWater } from '../../systems/bayTerrain'
import { clock } from '../../clock/clock'
import { Kayak } from './Kayak'
import { KayakLight } from './KayakLight'
import { NightSky } from './NightSky'
import { MOON_SKY_DIR } from './sky'
import { BayWater } from '../seafloor/BayWater'
import { night } from '../../systems/night'
import { useWorld } from '../../store/useWorld'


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
    body: {
      value: 'sculpted',
      options: { 'drawn in light, with paddler': 'light', 'sculpted hull': 'sculpted' },
      hint: 'How the kayak is drawn. In light: translucent glowing shells and a glowing paddler, like the jellyfish below. Sculpted: a solid plank hull with a glowing edge (in the blend: drawn like the painted jellyfish, in the live colours; each stroke sends a pulse of light out from the paddler).',
    },
  }, { order: -1 })
  const KayakStyle = ui.body === 'light' ? KayakLight : Kayak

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

  // Dark island colours: deep sea-green navy (not black), the seabed under the water bluer
  const silhouette = useMemo(() => {
    const out = new Float32Array(n * n * 3)
    for (let k = 0; k < n * n; k++) {
      const land = heights[k] > bayWater.mean
      // land: a deep sea-green (the cosmos board's green, at night); seabed: blue
      const h = Math.min(Math.max((heights[k] - bayWater.mean) / 0.8, 0), 1) // 0 shore … 1 peak
      out[k * 3] = land ? 0.07 + 0.08 * h : 0.03
      out[k * 3 + 1] = land ? 0.26 + 0.2 * h : 0.1
      out[k * 3 + 2] = land ? 0.24 + 0.14 * h : 0.2
    }
    return out
  }, [n, heights])

  // Night: the landscape's resting light is dim (the moon rim-lights the islands)
  useEffect(() => {
    night.light = 0.3
    return () => {
      night.light = 1
    }
  }, [])
  const rim = useRef<DirectionalLight>(null)
  useFrame(() => {
    if (rim.current) rim.current.intensity = 0.35 + 1.1 * useWorld.getState().moonPhase
  })

  return (
    <>
      {/* Islands as near-black silhouettes against the sky (values: sky > water > land) */}
      <ambientLight intensity={0.55} color="#5a8aa0" />
      <Terrain heights={heights} resolution={n} size={size} depth={depth} relief={1} debug={false} colors={silhouette} />
      <NightSky />
      {/* moonlight from the moon's direction: silhouettes the islands with a cool rim */}
      <directionalLight ref={rim} position={MOON_SKY_DIR.clone().multiplyScalar(60).toArray()} color="#bcd0ff" intensity={0.6} />
      <BayWater size={size} y={waterY} color="#0b2350" opacity={0.82} moonDir={MOON_SKY_DIR} glint={() => 0.35 + 1.2 * useWorld.getState().moonPhase} />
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
        pointSize={0.11}
      />
      <KayakStyle isWater={isWater} waterY={waterY} groundY={groundY} downhill={downhill} start={start} />
    </>
  )
}
