// The class syllabus, and where each module lives in this atlas.
// The atlas is told by the phenomenon (moon → bay → water → floor → you), not by the
// syllabus, so this table is the bridge back: module number → the step that shows it.
//
//   status  'here'     clearly shown on that step
//           'partly'   present, but as a part of something else
//           'planned'  coming before the final
//           'not'      not in this atlas
export type SyllabusRow = {
  n: number
  topic: string
  status: 'here' | 'partly' | 'planned' | 'not'
  step?: string // module id of the step to open (click the row)
  where?: string // for modules with no single step (e.g. 'every step')
  how: string // one line: how it shows up
}

export const SYLLABUS: SyllabusRow[] = [
  { n: 1, where: 'every step', topic: 'HTML, CSS, JavaScript', status: 'here', how: 'The page itself: the depth gauge, labels and timeline are HTML and CSS over the canvas.' },
  { n: 2, where: 'every step', topic: 'React', status: 'here', how: 'Every step is a React component, swapped into the same page.' },
  { n: 3, where: 'every step', topic: 'three.js', status: 'here', how: 'One shared 3D canvas (React Three Fiber) with fog and bloom for every step.' },
  { n: 4, where: 'the live site', topic: 'Backend: Firebase / Supabase', status: 'partly', how: 'Firebase Hosting: the atlas is live on the web.' },
  { n: 5, topic: 'Perlin noise, heightmaps', status: 'here', step: 'seafloor', how: 'The terrain under the bay: noise stacked in octaves (fBm).' },
  { n: 6, topic: 'Spherical mapping', status: 'here', step: 'planet', how: 'The ocean planet: four sphere constructions, the map wrapped onto it.' },
  { n: 7, topic: 'Voxel structures', status: 'here', step: 'voxels', how: 'The caves: a 3D grid of rock and water; in the World (Cave → show the cave), a voxel cave you can swim into.' },
  { n: 8, topic: 'Voxel terrain over a sphere', status: 'partly', step: 'voxels', how: 'Voxel terrain with caves and overhangs, on flat ground: not wrapped onto the planet.' },
  { n: 9, topic: '2D maps', status: 'here', step: 'seafloor', how: 'The terrain switches between a 2D map and 3D relief.' },
  { n: 10, topic: 'Particle erosion', status: 'here', step: 'erosion', how: 'Sediment flows carve the channels around the bay.' },
  { n: 11, topic: 'Biomes, flood fill', status: 'here', step: 'biomes', how: 'Flood fill from the open sea finds the enclosed bays that glow.' },
  { n: 12, topic: 'Vector fields', status: 'here', step: 'currents', how: 'Plankton follow a field of arrows.' },
  { n: 13, topic: 'Atmospheric systems', status: 'not', how: 'Not in this atlas: clouds on a wind field were planned but not built.' },
  { n: 14, topic: 'Ocean systems', status: 'here', step: 'currents', how: 'Currents carry the glowing plankton.' },
  { n: 15, topic: 'Population distribution', status: 'here', step: 'distributions', how: 'Kelp spaced by Poisson disk sampling.' },
  { n: 16, topic: 'Distribution over custom maps', status: 'here', step: 'distributions', how: 'Kelp only where depth and slope allow.' },
  { n: 17, topic: 'Foliage generation', status: 'partly', step: 'distributions', how: 'Each kelp strand is generated and sways on its own.' },
  { n: 18, topic: 'Sampling foliage', status: 'partly', step: 'distributions', how: 'Strands vary in length and phase from seeded samples.' },
  { n: 19, topic: 'Species', status: 'here', step: 'disturbance', how: 'The procedural jellyfish (you), and a school of flashlight fish with blinking light organs (in the World).' },
  { n: 20, topic: 'Schedules', status: 'here', step: 'world', how: 'The lunar clock drives the moon and the tides; flashlight fish leave their cave after dusk on dark nights and stay in on bright ones (World → show the cave).' },
  { n: 21, topic: 'Networks: nodes and paths', status: 'here', step: 'paths', how: 'Reefs are nodes; A* finds the routes between them.' },
  { n: 22, topic: 'Town networks', status: 'here', step: 'paths', how: 'A graph rule (MST, Gabriel, k-nearest) links the reef colonies.' },
  { n: 23, topic: 'LOD', status: 'not', how: 'Not in this atlas.' },
  { n: 24, topic: 'Data streaming', status: 'partly', step: 'disturbance', how: 'The plankton box follows you and wraps around, so the water never ends.' },
  { n: 25, topic: 'Line of sight, fog', status: 'here', step: 'disturbance', how: 'Depth fog and your own light: you only see what is near and lit.' },
]
