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
// is a merged plate that still shows what it contains (the step bar).
//
// The order here is the order of the tab bar, of PageDown / PageUp, and of the video.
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
  { id: 'conductor', numeral: '', title: 'The conductor', question: 'Who decides when the sea can glow?', modules: [planetModule] },
  // (Sunday: "I · The pull", the moon moving the sea, joins here and the numerals shift.)
  { id: 'bay', numeral: 'I', title: 'The bay', question: 'Where does the glow gather?', modules: [seafloorModule, erosionModule, biomesModule] },
  { id: 'water', numeral: 'II', title: 'The water', question: 'What carries the light, and what hides it?', modules: [surfaceModule, currentsModule, causticsModule] },
  { id: 'floor', numeral: 'III', title: 'The floor', question: 'Who lives in the glow?', modules: [voxelsModule, distributionsModule, pathsModule] },
  { id: 'disturbance', numeral: 'IV', title: 'The disturbance', question: 'What do you do to it?', modules: [disturbanceModule, worldModule] },
  { id: 'made', numeral: '✦', title: 'How it’s made', question: 'How was this atlas built?', modules: [howItsMadeModule] },
]

/** Every step in reading order. */
export const modules: WorldModule[] = chapters.flatMap((c) => c.modules)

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
