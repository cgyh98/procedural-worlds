import type { WorldModule } from '../types'
import { PlanetScene } from './Scene'

// The ocean planet: spherical mapping (class module 6) and the atlas cover.
export const planetModule: WorldModule = {
  id: 'planet',
  title: 'Ocean planet',
  syllabus: [6],
  concept: 'A sphere is made of triangles; how you lay them out decides where a flat map stretches.',
  legend: [{ swatch: 'linear-gradient(90deg, #03061a, #1f64a8)', label: 'ocean, deep \u2192 shallow' }, { swatch: 'linear-gradient(90deg, #2f9f8c, #8fd1b8)', label: 'land, low \u2192 high' }, { swatch: '#c9cdd6', label: 'the moon' }],
  debugLegend: [{ swatch: '#2f6bff', label: 'smaller triangle than average' }, { swatch: '#d8dde8', label: 'average' }, { swatch: '#ffb347', label: 'larger: stretched' }],
  real: "Bioluminescent bays glow brightest on new-moon nights; a full moon washes the glow out.",
  techniques: "Sphere meshes (UV · cube · ico · Fibonacci) · lon/lat mapping · the lunar clock",
  about:
    'The atlas cover: an ocean planet and its moon. A sphere is drawn as triangles, and the layout matters: ' +
    'a UV sphere pinches at the poles, a cube sphere shrinks at the corners, an icosphere is the most even, ' +
    'a Fibonacci sphere spirals points by the golden angle (debug colours triangles by size). Heights come ' +
    'from 3D noise sampled on the sphere, or from the 2D seafloor map wrapped by longitude/latitude, which ' +
    'shows a seam and pole stretching. Switch the view to unwrap the planet into a flat map. The moon orbits in ' +
    'step with the clock (timeline below); its phase, the sun–planet–moon angle, is the global moon phase every other system uses. ' +
    'Modules 1–3 (HTML/CSS/JS, React, three.js) are the atlas itself: every plate is a React component drawing three.js inside one shared canvas.',
  Scene: PlanetScene,
  camera: [0, 3, 21],
  night: 11, // preset: waxing gibbous: the moon is clearly lit beside the planet
}
