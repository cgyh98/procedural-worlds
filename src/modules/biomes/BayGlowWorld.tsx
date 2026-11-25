import { useMemo, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import type { ModuleSceneProps } from '../types'
import { useSeafloor } from '../seafloor/useSeafloor'
import { floodFromEdges } from './floodFill'
import { BayPlankton } from './BayPlankton'
import { bayWater, bayWaterY } from '../../systems/bayTerrain'
import { sea } from '../../systems/sea'
import { clock } from '../../clock/clock'

// What the Tides & flood fill step adds to the World: the same flood fill on the same
// bay, at the same tide, with the plankton riding the current through the mouths.
// They float at the real sea surface, so from below you see the trapped glow of the
// lagoons overhead, and from above (the descent) the bays light up.
export function BayGlowWorld({ debug }: ModuleSceneProps) {
  const { trueHeights: h, resolution: n, size } = useSeafloor()

  // The water level in height units, rounded to 0.01 steps (the flood fill re-runs
  // only when the water has moved a step, as in the lab)
  const [level, setLevel] = useState(bayWater.mean)
  useFrame(() => {
    const stepped = Math.round((bayWater.mean + bayWater.range * clock.tide) * 100) / 100
    if (stepped !== level) setLevel(stepped)
  })
  const flood = useMemo(() => floodFromEdges(n, (k) => h[k] < level, 4), [n, h, level])

  return (
    <BayPlankton
      n={n}
      size={size}
      y={() => (sea.surfaceY === Infinity ? bayWaterY(clock.tide) : sea.surfaceY) - 0.08}
      water={(k) => h[k] < level}
      dist={flood.dist}
      count={3500}
      speed={3}
      debug={debug}
    />
  )
}
