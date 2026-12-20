import { Color, Vector4, type IUniform } from 'three'
import { DIP_N, TRAIL_N } from './glsl'

// ─────────────────────────────────────────────────────────────────────────────
// Values every painted material shares (the same objects, so one update reaches all):
// the palette, and what changes each frame (time, the player's trail, the jellyfish's
// pulse, the water level). PaintDriver.tsx and a few modules write them.
// ─────────────────────────────────────────────────────────────────────────────

/** The painted night's palette ("First velvet": navy, turquoise and amber) */
export const PAINT_COLOURS = {
  sky: '#141b48',
  horizon: '#24336f',
  water: '#1a2156',
  deep: '#141b48', // the water colour below the surface (background + fog)
  tones: ['#1a2156', '#4e5cab', '#697ad1'], // shadow → mid → lit
  moon: '#f6e6b8',
  moonShade: '#37417d',
  ramp: ['#57d6c8', '#c4f0de', '#ffb257', '#ff9838'], // glow: turquoise → pale → amber → deep amber
} as const

const col = (hex: string) => ({ value: new Color(hex) })

export const shared: Record<string, IUniform> = {
  vpSky: col(PAINT_COLOURS.sky),
  vpHorizon: col(PAINT_COLOURS.horizon),
  vpWater: col(PAINT_COLOURS.water),
  vpShadow: col(PAINT_COLOURS.tones[0]),
  vpMid: col(PAINT_COLOURS.tones[1]),
  vpLit: col(PAINT_COLOURS.tones[2]),
  vpMoon: col(PAINT_COLOURS.moon),
  vpMoonShade: col(PAINT_COLOURS.moonShade),
  vpRamp: { value: PAINT_COLOURS.ramp.map((h) => new Color(h)) },
  vpMoonAmt: { value: 0.5 }, // how much the moon rims things
  vpTime: { value: 0 },
  vpPulse: { value: 0 }, // the jellyfish's pulse phase (written by Jellyfish.tsx)
  vpLevel: { value: -99 }, // world height of the bay's water (written by BayWater.tsx; −99 = none)
  vpDebug: { value: 0 },
  // The player's recent path (xyz + time) and the kayak's paddle dips (PaintDriver.tsx)
  vpTrail: { value: Array.from({ length: TRAIL_N }, () => new Vector4(0, -99, 0, -100)) },
  vpDip: { value: Array.from({ length: DIP_N }, () => new Vector4(0, -99, 0, -100)) },
}
