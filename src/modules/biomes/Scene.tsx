import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { button, useControls } from 'leva'
import { AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute, PointsMaterial } from 'three'
import type { ModuleSceneProps } from '../types'
import { useSeafloor, FLOOR_Y, createSampler } from '../seafloor/useSeafloor'
import { Terrain } from '../seafloor/Terrain'
import { createGlowTexture } from '../../lib/glowTexture'
import { classify, HABITATS, ZONES, type Classifier } from './classify'
import { floodFromEdges, labelComponents, type Connectivity } from './floodFill'
import { hash3 } from '../voxels/voxelMesh'
import { clock as worldClock } from '../../clock/clock'
import { bayTerrain, bayWater } from '../../systems/bayTerrain'
import { erodeFully, DEFAULT_FLOWS } from '../erosion/erosion'
import { mulberry32 } from '../../lib/random'
import { BayPlankton } from './BayPlankton'

const BAY = new Color('#7ff0c0') // enclosed water: where the bioluminescent bays glow
const UNFLOODED = new Color('#05070d') // during the flood animation: water not reached yet
const FRONTIER = new Color('#e6f4ff') // the flood's advancing edge
const BAY_GLOW = new Color(0.4, 2.2, 1.3)

export function BiomesScene({ debug }: ModuleSceneProps) {
  const seafloor = useSeafloor('raw') // step 3 erodes/floods it itself (raw ↔ eroded dropdown)
  const { heights: rawHeights, resolution: n, size, depth, is2D, key } = seafloor

  // ── The bay pipeline: which terrain this step floods ──
  const source = useControls('Terrain (from steps 1–2)', {
    terrain: {
      value: 'eroded',
      options: { 'Eroded (step 2)': 'eroded', 'Raw noise (step 1)': 'raw' },
      hint: 'The bay is built in steps: noise terrain (step 1) → erosion carves channels (step 2) → this step floods it. Eroded uses the terrain the Erosion step carved (or carves it here with the default settings if you skipped that step). Raw floods the uncarved noise: compare how erosion opens channels and changes which bays stay enclosed.',
    },
  })
  const { heights, terrainNote } = useMemo(() => {
    if (source.terrain === 'raw') return { heights: rawHeights, terrainNote: 'raw noise (step 1)' }
    if (bayTerrain.key === key && bayTerrain.heights && bayTerrain.flows > 0)
      return { heights: bayTerrain.heights.slice(), terrainNote: `eroded in step 2 (${bayTerrain.flows.toLocaleString()} flows)` }
    // Erosion step not run for this terrain: carve it here, same settings and seed as its first run
    return { heights: erodeFully(rawHeights, n, mulberry32(12345)), terrainNote: `eroded here (${DEFAULT_FLOWS.toLocaleString()} flows, default settings)` }
  }, [source.terrain, rawHeights, key, n])
  const sampler = useMemo(() => createSampler(heights, n, size, depth), [heights, n, size, depth])

  const currents = useControls('Currents through the mouth', {
    plankton: {
      value: 2500, min: 0, max: 8000, step: 100,
      hint: 'How many plankton float in the water. The tide carries them: in through the bay mouths while the water rises, out while it falls. Enclosed water has no current, so plankton that get in stay and glow (debug: the current as arrows).',
    },
    speed: {
      value: 3, min: 0, max: 10, step: 0.1,
      hint: 'Strongest tidal current (world units per second), reached halfway between low and high water. The current follows the flood fill\'s distance from the open sea: inwards on the flood, outwards on the ebb.',
    },
  })

  const bio = useControls('Biomes', {
    classifier: {
      value: 'habitats' as Classifier,
      options: { 'Habitats (depth + slope + vents)': 'habitats', 'Depth zones': 'zones' } as Record<string, Classifier>,
      hint: 'How each cell gets its biome. Depth zones: thresholds on depth only (sunlit, twilight, midnight, abyss, hadal). Habitats: depth + slope + a Worley vent field (reef, kelp forest, cliff, slope, abyssal plain, vent field).',
    },
  })

  const [floodRequest, setFloodRequest] = useState(0)
  const tide = useControls('Tide & flood fill', {
    follow: {
      label: 'follow clock',
      value: true,
      hint: 'On: the tide comes from the clock (timeline), so the water rises and falls once a night (twice a real day: the clock skips daytime) and swings furthest at new and full moon. The flood fill re-runs every time the water moves a step, and bays open and close on their own. Off: the level is just the slider.',
    },
    level: {
      label: 'mean level',
      value: -0.25, min: -1, max: 1, step: 0.01,
      hint: 'The water surface (−1 = deepest point, 1 = highest ridge). Ground above it becomes islands. With "follow clock" on, this is the middle the tide swings around. Lower water: bays close off from the ocean.',
    },
    range: {
      label: 'tidal range',
      value: 0.12, min: 0, max: 0.5, step: 0.01,
      hint: 'How far the clock\'s tide moves the water above and below the mean level at a spring tide (in the same −1 … 1 height units). Neap tides move it about a third of that.',
    },
    connectivity: {
      value: 4 as Connectivity,
      options: { '4 neighbours': 4, '8 neighbours (diagonals)': 8 } as Record<string, Connectivity>,
      hint: 'Which neighbours the flood can spread to. With 8, water leaks diagonally between two land cells, so fewer bays stay enclosed.',
    },
    'animate flood': button(() => setFloodRequest((r) => r + 1)),
    floodSeconds: {
      label: 'flood duration',
      value: 4, min: 1, max: 12, step: 0.5,
      hint: 'How long the flood animation takes to spread from the map edges across all reachable water.',
    },
  })

  // The water level actually used. Following the clock, it's mean + range × tide,
  // ROUNDED to steps of 0.01: the flood fill is too heavy to re-run every frame,
  // so it re-runs only when the water has moved a whole step (a few times a second).
  const [clockLevel, setClockLevel] = useState(tide.level)
  useFrame(() => {
    if (!tide.follow) return
    const stepped = Math.round((tide.level + tide.range * worldClock.tide) * 100) / 100
    if (stepped !== clockLevel) setClockLevel(stepped)
  })
  const level = tide.follow ? clockLevel : tide.level
  // This step owns the bay's water level: the dive and the World read it (bayWater)
  useEffect(() => {
    bayWater.mean = tide.level
    bayWater.range = tide.range
  }, [tide.level, tide.range])

  // 1. Biome per cell
  const biomes = useMemo(() => classify(bio.classifier, heights, n, size, sampler, 3), [bio.classifier, heights, n, size, sampler])
  const palette = bio.classifier === 'zones' ? ZONES : HABITATS

  // 2. Water = below the tide. Flood from the map edges through water = open ocean.
  //    Water the flood never reaches is enclosed: a bay.
  const flood = useMemo(
    () => floodFromEdges(n, (k) => heights[k] < level, tide.connectivity),
    [n, heights, level, tide.connectivity],
  )

  // 3. Counting things with connected-component labeling (flood fill from every cell)
  const counts = useMemo(() => {
    const kind = (k: number) => (heights[k] >= level ? 0 : flood.order[k] < 0 ? 1 : 2) // land / bay / ocean
    const geo = labelComponents(n, kind, tide.connectivity)
    const kindOf = new Map<number, number>()
    for (let k = 0; k < n * n; k++) kindOf.set(geo.labels[k], kind(k))
    let islands = 0
    let bays = 0
    for (const v of kindOf.values()) {
      if (v === 0) islands++
      else if (v === 1) bays++
    }
    const regions = labelComponents(n, (k) => biomes[k], tide.connectivity)
    const perBiome = new Array(palette.length).fill(0)
    const seen = new Set<number>()
    for (let k = 0; k < n * n; k++)
      if (!seen.has(regions.labels[k])) {
        seen.add(regions.labels[k])
        perBiome[biomes[k]]++
      }
    return { islands, bays, regions, perBiome }
  }, [n, heights, level, tide.connectivity, flood, biomes, palette.length])

  const [, setStats] = useControls('Biome stats', () => ({
    terrain: { value: '—', editable: false, hint: 'Which terrain this step floods (see Terrain, steps 1–2).' },
    water: { value: '—', editable: false, hint: 'Islands and enclosed bays at the current tide (counted by flood-fill labeling).' },
    regions: { value: '—', editable: false, hint: 'How many separate connected patches of each biome there are.' },
  }))
  useEffect(() => {
    setStats({
      terrain: terrainNote,
      water: `${counts.islands} islands · ${counts.bays} ${counts.bays === 1 ? "bay" : "bays"}`,
      regions: palette.map((b, i) => `${b.name} ${counts.perBiome[i]}`).join(' · '),
    })
  }, [counts, palette, setStats, terrainNote])

  // 4. Flood animation: reveal cells in the order the flood reached them
  const [shown, setShown] = useState<number | null>(null) // null = no animation running
  const animStart = useRef<number | null>(null)
  useEffect(() => {
    if (floodRequest > 0) animStart.current = -1
  }, [floodRequest])
  const lastSet = useRef(0)
  useFrame(({ clock }) => {
    if (animStart.current === null) return
    if (animStart.current < 0) animStart.current = clock.elapsedTime
    const f = (clock.elapsedTime - animStart.current) / tide.floodSeconds
    if (f >= 1) {
      animStart.current = null
      setShown(null)
    } else if (clock.elapsedTime - lastSet.current > 0.08) {
      lastSet.current = clock.elapsedTime
      setShown(Math.floor(f * flood.reached))
    }
  })

  // 5. Colours per vertex
  const colors = useMemo(() => {
    const out = new Float32Array(n * n * 3)
    const c = new Color()
    const frontierWidth = Math.max(1, Math.floor(flood.reached / 60))
    for (let k = 0; k < n * n; k++) {
      if (debug) {
        // Debug: every connected biome region in its own colour. Hue steps by the golden
        // ratio (0.618… of a turn) per label, so consecutive labels never look alike.
        const label = counts.regions.labels[k]
        c.setHSL((label * 0.618034) % 1, 0.75, 0.55)
      } else {
        c.copy(palette[biomes[k]].color)
        if (heights[k] < level && flood.order[k] < 0) c.copy(BAY) // enclosed water: a bay
        if (shown !== null && flood.order[k] >= 0) {
          if (flood.order[k] >= shown) c.copy(UNFLOODED)
          else if (flood.order[k] >= shown - frontierWidth) c.copy(FRONTIER)
        }
      }
      out[k * 3] = c.r
      out[k * 3 + 1] = c.g
      out[k * 3 + 2] = c.b
    }
    return out
  }, [n, debug, counts, palette, biomes, flood, shown, heights, level])

  // 6. Bioluminescent bays: sparkles over the enclosed water
  const sparkles = useMemo(() => {
    const pts: number[] = []
    const cell = size / (n - 1)
    const y = FLOOR_Y + level * depth + 0.05
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const k = j * n + i
        if (heights[k] < level && flood.order[k] < 0 && hash3(i, j, 5) < 0.35)
          pts.push(-size / 2 + i * cell, y, -size / 2 + j * cell)
      }
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(pts, 3))
    return geo
  }, [n, size, depth, heights, level, flood])
  useEffect(() => () => sparkles.dispose(), [sparkles])

  const texture = useMemo(() => createGlowTexture(), [])
  const sparkleMat = useRef<PointsMaterial>(null)
  useFrame(({ clock }) => {
    if (sparkleMat.current) sparkleMat.current.opacity = 0.65 + 0.35 * Math.sin(clock.elapsedTime * 2.2) // a gentle pulse
  })

  const waterY = FLOOR_Y + level * depth

  return (
    <>
      <directionalLight position={[12, 20, 6]} intensity={1.6} color="#b8c8ff" />
      <ambientLight intensity={0.35} color="#3a5a80" />
      <Terrain heights={heights} resolution={n} size={size} depth={depth} relief={is2D ? 0 : 1} debug={false} colors={colors} />
      {!is2D && (
        <>
          {/* The sea surface at the tide level: a translucent sheet; islands poke through it.
              Hidden while the flood animates and in debug, so the colours underneath read clearly. */}
          <mesh position={[0, waterY, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={!debug && shown === null}>
            <planeGeometry args={[size, size]} />
            <meshStandardMaterial color="#2a6fb8" emissive="#0b2a5c" transparent opacity={0.62} depthWrite={false} roughness={0.15} metalness={0.1} />
          </mesh>
          <BayPlankton
            n={n}
            size={size}
            y={waterY + 0.04}
            water={(k) => heights[k] < level}
            dist={flood.dist}
            count={currents.plankton}
            speed={currents.speed}
            debug={debug}
          />
          <points geometry={sparkles}>
            <pointsMaterial
              ref={sparkleMat}
              map={texture}
              color={BAY_GLOW}
              size={0.6}
              transparent
              depthWrite={false}
              blending={AdditiveBlending}
              toneMapped={false}
            />
          </points>
        </>
      )}
    </>
  )
}
