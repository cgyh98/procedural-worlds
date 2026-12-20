import { Color, Vector3 } from 'three'
import { PALETTE } from '../style/palette'

// ─────────────────────────────────────────────────────────────────────────────
// Velvet Painted Night: one look, several palettes, all as DATA.
//
// The shading never changes: flat painted bands, and light is earned by disturbance.
// Only the colours do. Each MATERIAL has its own three tones (shadow → mid → lit), because
// that is what makes a palette feel natural: sea, land, sand and wood are different things.
// With one shared blue for everything, the planet read as a graphic instead of as Earth.
// ─────────────────────────────────────────────────────────────────────────────

/** Shadow, middle and lit tone: the painted bands step through these. */
export type Tones = [string, string, string]
export type Role = 'ocean' | 'land' | 'stone' | 'sand' | 'hull' | 'living'
export type PaletteId = 'natural' | 'night' | 'lagoon' | 'pigment' | 'blue' | 'turquoise'
export const PALETTE_IDS: PaletteId[] = ['natural', 'night', 'lagoon', 'pigment', 'blue', 'turquoise']

export interface VelvetPalette {
  name: string
  idea: string
  space: string // behind the planet
  sky: string // zenith above the lagoon
  horizon: string
  water: string // the calm lagoon surface
  deep: string // underwater background + fog
  tones: Record<Role, Tones>
  moon: string
  moonShade: string // the moon's unlit side
  /** Excitation colours: faint → stirred → strong → the rare maximum */
  ramp: [string, string, string, string]
  /** How much sunlight the planet's day side gets. 0 = the whole planet stays in the dark. */
  day: number
}

// ACES tone mapping darkens and over-saturates deep colours, so painted tones are pre-lifted:
// what reaches the screen is then close to the hex written here. Glow colours are left alone.
const lift = (hex: string, gain: number, soften = 0, towards = '#9aa6e8') =>
  '#' + new Color(hex).lerp(new Color(towards), soften).multiplyScalar(gain).getHexString()
const tones = (a: string, b: string, c: string): Tones => [lift(a, 1.3), lift(b, 1.6), lift(c, 1.4)]
const same = (t: Tones, land: string): Record<Role, Tones> => ({ ocean: t, land: [land, t[1], t[2]], stone: t, sand: t, hull: t, living: t })

const blueTones: Tones = [lift(PALETTE.navy, 1.35, 0.01), lift(PALETTE.ultramarine, 1.7, 0.1), lift(PALETTE.periwinkle, 1.3, 0.1)]
const turquoiseTones: Tones = [lift('#0f1648', 1.3, 0.01), lift('#2b3a85', 1.4, 0.1), lift('#4a5aa6', 1.5, 0.1)]

export const PALETTES: Record<PaletteId, VelvetPalette> = {
  natural: {
    name: 'Natural Earth',
    idea: 'The colours the atlas planet already has: night-blue sea, sea-green land, a silver moon and black space. The glow is sea-green, warming to pale gold.',
    space: '#020308', sky: lift('#081226', 1.2), horizon: lift('#17304a', 1.3), water: lift('#0b2038', 1.3), deep: lift('#06172a', 1.2),
    tones: {
      ocean: tones('#06101f', '#1b3f69', '#34719a'), // like Scene.tsx's OCEAN_DEEP → OCEAN_SHALLOW, a little greyer
      land: tones('#0c1d20', '#356f60', '#93c2ac'), // like LAND_LOW → LAND_HIGH
      stone: tones('#0a1722', '#2b4c5c', '#7099a0'),
      sand: tones('#0b1c2a', '#3a6570', '#9cc0b0'),
      hull: tones('#14171c', '#70492f', '#c48f60'),
      living: tones('#0c2032', '#2b5568', '#8fd8e0'),
    },
    moon: '#d9dde4', moonShade: '#12151d', ramp: ['#35cdb6', '#a5f2da', '#f2edc0', '#ffc272'], day: 1,
  },
  night: {
    name: 'True night',
    idea: 'Closest to a real bioluminescent bay: grey rock, olive land, a red kayak, and one single glow colour. Dinoflagellates emit blue light near 475 nm and never turn warm.',
    space: '#010203', sky: lift('#070b12', 1.2), horizon: lift('#18222c', 1.3), water: lift('#0a141c', 1.3), deep: lift('#050e16', 1.2),
    tones: {
      ocean: tones('#040a12', '#0f3a58', '#2c7890'),
      land: tones('#0f120e', '#4c5636', '#a09a6c'),
      stone: tones('#0b0f12', '#363f44', '#7d8586'),
      sand: tones('#0d1114', '#4d4f48', '#aaa38c'),
      hull: tones('#150e0d', '#80301f', '#cc6a50'),
      living: tones('#0b1520', '#2d5674', '#9cc4d8'),
    },
    moon: '#e0ddd4', moonShade: '#101113', ramp: ['#1c86e6', '#48bcff', '#b0e8ff', '#f0fbff'], day: 1,
  },
  lagoon: {
    name: 'Mangrove lagoon',
    idea: 'A warm, green bay: petrol water, moss and pale sand under a cream moon. The glow runs from jade to amber.',
    space: '#020807', sky: lift('#06191c', 1.2), horizon: lift('#19403e', 1.2), water: lift('#08272a', 1.3), deep: lift('#052022', 1.2),
    tones: {
      ocean: tones('#05191c', '#0f5c60', '#3ba594'),
      land: tones('#111f16', '#4d6b36', '#aebc6c'),
      stone: tones('#0c2020', '#3b5a50', '#8fa888'),
      sand: tones('#10231f', '#6b7a58', '#d6c894'),
      hull: tones('#1a1710', '#8a5a24', '#dca050'),
      living: tones('#0c2828', '#2f8078', '#a4dcc0'),
    },
    moon: '#f3ebcf', moonShade: '#141a16', ramp: ['#44d6a4', '#c4f5ca', '#ffdf8c', '#ffae48'], day: 1,
  },
  pigment: {
    name: 'Earth pigments',
    idea: 'As if painted with real pigments: indigo sea, terracotta land, ochre sand, plum shadows. The warm ground makes the cool glow stand out.',
    space: '#07060c', sky: lift('#141026', 1.2), horizon: lift('#3a2a44', 1.2), water: lift('#15183a', 1.3), deep: lift('#100f26', 1.2),
    tones: {
      ocean: tones('#0d1028', '#283c74', '#6484ac'),
      land: tones('#241519', '#9a5236', '#dca060'),
      stone: tones('#191222', '#59425c', '#a88c90'),
      sand: tones('#1d1524', '#7a5648', '#d0a27a'),
      hull: tones('#1d1216', '#8c3f2c', '#d88a58'),
      living: tones('#171734', '#46608e', '#b8c8cc'),
    },
    moon: '#f2e2c6', moonShade: '#1a141c', ramp: ['#62c4c2', '#d6ecd4', '#f6bd90', '#ff9450'], day: 1,
  },
  blue: {
    name: 'Painted blue',
    idea: 'The previous sample (palette C), kept as the reference: one blue family for everything, with amber for the strongest disturbance. Here to compare against.',
    space: lift(PALETTE.navy, 1.1, 0.01), sky: lift(PALETTE.navy, 1.1, 0.01), horizon: lift('#141f63', 1.15, 0.02), water: blueTones[0], deep: lift(PALETTE.navy, 1.1, 0.01),
    tones: same(blueTones, lift(PALETTE.ultramarine, 0.75, 0.05)),
    moon: '#e3ebff', moonShade: lift(PALETTE.ultramarine, 0.85, 0.1), ramp: [PALETTE.cyan, PALETTE.paleAqua, PALETTE.peach, '#ffb257'], day: 0,
  },
  turquoise: {
    name: 'First velvet',
    idea: 'The colours of the very first Velvet row (palette B): navy, turquoise and amber.',
    space: lift('#0b1240', 1.1, 0.01), sky: lift('#0b1240', 1.1, 0.01), horizon: lift('#1c2d6b', 1, 0.02), water: turquoiseTones[0], deep: lift('#0b1240', 1.1, 0.01),
    tones: same(turquoiseTones, lift('#2b3a85', 0.8)),
    moon: '#f6e6b8', moonShade: lift('#2b3a85', 0.7, 0.1), ramp: ['#57d6c8', '#c4f0de', '#ffb257', '#ff9838'], day: 0,
  },
}

/** The panel's sliders: how the light behaves, the same for every palette. */
export interface VelvetSettings {
  day: number
  rest: number
  lift: number
  bands: number
  warmth: number
  moon: number
  grain: number
  bloom: number
}
export const VELVET_DEFAULTS: VelvetSettings = { day: 1, rest: 0.25, lift: 0.9, bands: 3, warmth: 0.6, moon: 0.35, grain: 0.14, bloom: 0.8 }

/** What the dioramas and shaders read: a palette plus the slider values. */
export interface LookStyle {
  palette: VelvetPalette
  settings: VelvetSettings
}

export const TECHNIQUES = [
  'Band lift: shade = bands(N·L × rest + excitation × lift), so the toon bands are the excitation scale',
  'Three tones per material: calm things are nearly black, and a disturbance is what reveals their real colour',
  'The glow colour says how hard the water was stirred; light fades by dropping bands, not by dimming',
  'Planet: the sun paints the day side, and the glow lives on the night side where the moon raises the tide',
]

// Light directions shared by the dioramas
export const SUN_DIR = new Vector3(1, 0.25, 0.35).normalize() // planet view: lights planet + moon
export const MOON_SKY_DIR = new Vector3(-0.42, 0.09, -0.9).normalize() // surface: the moon above the horizon
export const DOWNWELLING = new Vector3(0.2, 1, 0.1).normalize() // dive: moonlight from above
