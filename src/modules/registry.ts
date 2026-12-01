import type { WorldModule } from './types'
import { planetModule } from './planet'
import { seafloorModule } from './seafloor'
import { voxelsModule } from './voxels'
import { erosionModule } from './erosion'
import { biomesModule } from './biomes'
import { distributionsModule } from './distributions'
import { pathsModule } from './paths'
import { causticsModule } from './caustics'
import { currentsModule } from './currents'
import { disturbanceModule } from './disturbance'
import { howItsMadeModule } from './howItsMade'
import { surfaceModule } from './surface'
import { createWorldModule } from './world'

// ─────────────────────────────────────────────────────────────────────────────
// The atlas tells ONE phenomenon, following the light down from the moon:
// why the sea glows, where the glow gathers, and why the moon decides when you can
// see it (vault/claude/atlas-structure-brainstorm.md). Each chapter answers one
// question; its STEPS are the former lab tabs (each one a WorldModule), so a chapter
// is a merged plate that still shows what it contains (its steps, listed in the depth gauge).
//
// The reading order (PageDown / PageUp, the video) follows the depth gauge below.
// The syllabus numbers stay on each step as badges, and the last chapter maps the
// whole course back onto the atlas.
// ─────────────────────────────────────────────────────────────────────────────

export type Chapter = {
  id: string
  numeral: string // '' for the cover
  title: string
  question: string // the question this chapter answers (shown on every step's label)
  modules: WorldModule[] // its steps, in order
}

// Every lab step that can join the World (the World itself is built from these).
const labSteps: WorldModule[] = [
  planetModule,
  seafloorModule,
  erosionModule,
  biomesModule,
  currentsModule,
  causticsModule,
  voxelsModule,
  distributionsModule,
  pathsModule,
  disturbanceModule,
]
export const worldModule = createWorldModule(() => labSteps)

export const chapters: Chapter[] = [
  { id: 'conductor', numeral: '', title: 'The conductor', question: 'When is the sea dark enough to shine?', modules: [planetModule] },
  // (Sunday: "I · The pull", the moon moving the sea, joins here and the numerals shift.)
  { id: 'bay', numeral: 'I', title: 'The bay', question: 'Where does the light collect?', modules: [seafloorModule, erosionModule, biomesModule] },
  { id: 'water', numeral: 'II', title: 'The water', question: 'What moves the light, and what hides it?', modules: [currentsModule, causticsModule] },
  { id: 'floor', numeral: 'III', title: 'The floor', question: 'Who lives down here?', modules: [voxelsModule, distributionsModule, pathsModule] },
  { id: 'disturbance', numeral: 'IV', title: 'The disturbance', question: 'What happens when you move?', modules: [surfaceModule, disturbanceModule, worldModule] },
  { id: 'made', numeral: '✦', title: 'How it’s made', question: 'How was it made?', modules: [howItsMadeModule] },
]

// ─────────────────────────────────────────────────────────────────────────────
// The depth gauge (vault/decisions/depth-gauge-ui.md): the navigation follows SCALE,
// the journey's four levels from the moon down, and every step hangs under the level
// it happens at. The chapters still give each step its question; "Below" gathers
// three of them (the water, the floor, the disturbance) as small headings.
// ─────────────────────────────────────────────────────────────────────────────

export type GaugeGroup = { label: string; modules: WorldModule[] } // label '' = no heading
export type GaugeStop = {
  id: string
  name: string
  level: number // index in the journey's LEVELS (descent/useDescent.ts), −1 = not a level
  groups: GaugeGroup[]
}

const byId = (id: string) => chapters.find((c) => c.id === id)!
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

export const gauge: GaugeStop[] = [
  { id: 'moon', name: 'The moon', level: 0, groups: [{ label: '', modules: byId('conductor').modules }] },
  { id: 'bay', name: 'The bay', level: 1, groups: [{ label: '', modules: byId('bay').modules }] },
  { id: 'surface', name: 'The surface', level: 2, groups: [{ label: '', modules: [surfaceModule] }] },
  {
    id: 'below',
    name: 'Below',
    level: 3,
    groups: [
      { label: lower(byId('water').title), modules: byId('water').modules },
      { label: lower(byId('floor').title), modules: byId('floor').modules },
      { label: lower(byId('disturbance').title), modules: byId('disturbance').modules.filter((m) => m !== surfaceModule) },
    ],
  },
  { id: 'made', name: 'How it’s made', level: -1, groups: [{ label: '', modules: byId('made').modules }] },
]

/** The gauge stop a step hangs under. */
export const stopOf = (id: string) => gauge.find((s) => s.groups.some((g) => g.modules.some((m) => m.id === id)))

/** Every step in reading order: down the gauge (PageDown / PageUp, the video). */
export const modules: WorldModule[] = gauge.flatMap((s) => s.groups.flatMap((g) => g.modules))

/** The chapter a step belongs to. */
export const chapterOf = (id: string) => chapters.find((c) => c.modules.some((m) => m.id === id))

// Look a step up by id; unknown ids (empty hash, typo, a removed tab like "shell")
// fall back to the first step, the Ocean planet: the page you land on.
export const findModule = (id: string) => modules.find((m) => m.id === id) ?? modules[0]

/** The step `step` places away in reading order (stops at both ends). */
export function stepModule(id: string, step: number) {
  const i = modules.indexOf(findModule(id))
  return modules[Math.min(Math.max(i + step, 0), modules.length - 1)]
}
