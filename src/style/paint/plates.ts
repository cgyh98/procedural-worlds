import { Vector3 } from 'three'
import { moonWorld, SUN_DIR } from '../../modules/planet/sun'
import { MOON_SKY_DIR } from '../../modules/surface/sky'
import type { Rule } from './rules'

// ─────────────────────────────────────────────────────────────────────────────
// How each step (plate) is painted: which level of the journey it belongs to, where
// its light comes from, how much calm moonlight it gets. The modules say WHAT a
// material is (usePaint('dab')); the plate says how the light falls on it.
// ─────────────────────────────────────────────────────────────────────────────

export type Level = 'moon' | 'bay' | 'surface' | 'below'

export interface Plate {
  level: Level
  paint: number // above the water: 0 = the live pixel … 1 = fully painted
  rest: number // how much calm moonlight lifts the painted tones (labs need shapes readable; the dive stays dark)
  gain: number // plankton write their excitation as a colour; this turns it back into a number
  dotSize: number // plankton point size (1 = as drawn by the module)
  dotGlow: number // plankton brightness
  light: Vector3 // where the light comes from
  moonDir: Vector3 // where the moon is (moon paths, tides)
  opaque: number // water: −1 = a see-through map, 1 = a solid surface you float on
  web: number // caustics strength
  terrain: Rule // how the shared seafloor terrain is painted here
}

const LAB_LIGHT = new Vector3(0.55, 0.62, 0.4).normalize()
const BELOW: Plate = { level: 'below', paint: 1, rest: 0.28, gain: 0.9, dotSize: 1, dotGlow: 1, light: LAB_LIGHT, moonDir: LAB_LIGHT, opaque: 0, web: 0.14, terrain: 'body' }
// The bay is almost the live look (paint 0.14): the live water is darker, so the drifting
// plankton show; the dots are smaller and brighter, so they read as sparks
const BAY: Plate = { ...BELOW, level: 'bay', paint: 0.14, dotSize: 0.77, dotGlow: 1.3, rest: 1, terrain: 'contours' }

export const PLATES: Record<string, Plate> = {
  planet: { ...BELOW, level: 'moon', rest: 0.25, light: SUN_DIR, moonDir: moonWorld },
  seafloor: BAY,
  erosion: BAY,
  biomes: { ...BAY, rest: 0.5, opaque: -1, terrain: 'bay' },
  surface: { ...BELOW, level: 'surface', rest: 0.45, light: MOON_SKY_DIR, moonDir: MOON_SKY_DIR, opaque: 1 },
  currents: { ...BELOW, rest: 0.25, gain: 3.5 },
  caustics: { ...BELOW, rest: 0.45, web: 0.7 },
  voxels: { ...BELOW, rest: 1 },
  distributions: { ...BELOW, rest: 0.75 },
  paths: { ...BELOW, rest: 0.75 },
  disturbance: BELOW,
  world: BELOW,
  // 'made' (How it's made) is not painted
}
