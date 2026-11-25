import type { ComponentType } from 'react'

// Props every module scene receives from the app shell.
export type ModuleSceneProps = {
  // Global debug toggle. Each module decides what its debug layer shows
  // (noise values, voxel boundaries, vector arrows…).
  debug: boolean
}

// One entry in a plate's colour legend. `swatch` is any CSS background, so a
// gradient can stand for a ramp (e.g. deep → shallow).
export type LegendItem = { swatch: string; label: string }

// The contract every module (= one tab) follows.
// Adding a new class topic means: make a folder in src/modules/, export one
// of these, and add it to the list in registry.ts. Nothing else changes.
export type WorldModule = {
  id: string // used in the URL hash, e.g. "currents"
  title: string // tab label
  syllabus: number[] // which class modules this covers (shown on the tab)
  concept: string // ONE line: the idea of the plate (always visible on the concept card)
  about: string // concept card text: the idea and the algorithm, in plain words (expandable)
  // What the colours mean, shown on the concept card. `debugLegend` replaces it while
  // the debug layer is on (debug views usually recolour things to show structure).
  legend?: LegendItem[]
  debugLegend?: LegendItem[]
  // Museum-label lines on the concept card:
  real?: string // "the real thing": the place, species or process in nature
  techniques?: string // "how it's made": the techniques, e.g. 'Perlin noise · fBm · heightmap'
  // The 3D content of this tab. It renders inside the shared <Canvas>,
  // and declares its own leva sliders, so the panel only shows the active tab's controls.
  Scene: ComponentType<ModuleSceneProps>
  // Optional HTML drawn over the canvas while this plate is open (e.g. the syllabus index).
  Overlay?: ComponentType
  // Whether this module is ready to be part of the combined World tab.
  inWorld?: boolean
  // What the World draws for this module, if not the whole tab Scene. Used by layers
  // that sit on top of something another module already draws (e.g. caustics on the seafloor).
  WorldLayer?: ComponentType<ModuleSceneProps>
  // True if the module moves the camera itself (e.g. a follow camera), so the
  // shell should not add its orbit controls.
  controlsCamera?: boolean
  // Where the camera starts when this tab opens (it looks at the origin).
  camera?: [number, number, number]
  // PRESET (for recording): the clock time, in nights, this plate starts at in record
  // mode and when you press R, so every take starts on the same moon and tide.
  // e.g. 0.5 = new moon at midnight (spring low tide), 14.77 = full moon at dusk.
  night?: number
}
