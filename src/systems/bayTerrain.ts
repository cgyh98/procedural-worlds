import { SEA_LEVEL } from './sea'

// ─────────────────────────────────────────────────────────────────────────────
// The bay: one place for the whole atlas
//
// The bay chapter builds it: 1 Terrain → 2 Erosion → 3 Tides & flood fill. Every
// later chapter (the floor, the dive, the World) happens IN that bay: same eroded
// terrain, same water level, same tide.
//
// bayTerrain: the Erosion step publishes the terrain it is carving here (updated as
//   it carves), tagged with the key of the terrain it started from.
// bayWater:  the water level in normalized height units (the flood fill step's
//   "mean level" and "tidal range" sliders write it).
// ─────────────────────────────────────────────────────────────────────────────

export const bayTerrain: { key: string; heights: Float32Array | null; flows: number } = {
  key: '',
  heights: null,
  flows: 0,
}

export const bayWater = {
  mean: -0.25, // mean sea level, normalized height (−1 trench … 1 ridge)
  range: 0.12, // the tide moves the level ± this much at a spring tide
}

// ─────────────────────────────────────────────────────────────────────────────
// BATHYMETRIC EXAGGERATION: normalized height → world y, for swimming in the bay
//
// The real bay is shallow (the big lagoon is 0.15 height units deep: less than a
// jellyfish at a uniform scale) and the deep water is a steep slope. Ocean maps solve
// the same problem by exaggerating depth. So two scales, joined at the waterline:
//   above the mean water level   y = SEA_LEVEL + (h − mean) × LAND          (×4: low islands)
//   below it                     y = SEA_LEVEL − DEEP·K·(1 − e^(−(mean − h)/K))
// Near the shore the underwater part is stretched ×DEEP (room to swim in a lagoon);
// further out the exponential eases it off, so the open ocean flattens out at about
// DEEP·K below the surface (a level abyss where the cave can sit).
// The mapping is continuous and always increasing, so "below the water" stays exactly
// the same cells as in the flood fill: the tide floods the same bays.
// ─────────────────────────────────────────────────────────────────────────────
const LAND = 4
const DEEP = 28
const K = 0.35

export function bayY(h: number, mean = bayWater.mean) {
  if (h >= mean) return SEA_LEVEL + (h - mean) * LAND
  return SEA_LEVEL - DEEP * K * (1 - Math.exp(-(mean - h) / K))
}

/** World y of the water surface for a tide value (−1 … 1, from the clock). */
export const bayWaterY = (tide: number) => bayY(bayWater.mean + bayWater.range * tide)
