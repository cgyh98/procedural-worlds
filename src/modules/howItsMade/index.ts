import type { WorldModule } from '../types'
import { BackdropScene } from './Scene'
import { SyllabusIndex } from './SyllabusIndex'

// The coda: how the atlas was made. The chapters follow the phenomenon; this plate
// maps it back to the class syllabus, module by module.
export const howItsMadeModule: WorldModule = {
  id: 'made',
  title: 'The syllabus',
  syllabus: [],
  concept: 'The atlas follows the light; this index follows the course, module by module.',
  techniques: 'React + three.js (React Three Fiber) · zustand · leva · Firebase Hosting',
  about:
    'Each chapter tells part of one phenomenon, so the class modules are spread across the atlas instead of ' +
    'having a plate each. This index lists all 25, says how each shows up, and opens the step where it lives. ' +
    'Turn on the debug layer (V) on any step to see the structure behind it: noise values, voxel faces, flood ' +
    'regions, vector arrows, graphs.',
  Scene: BackdropScene,
  Overlay: SyllabusIndex,
  camera: [0, 0, 14],
  night: 0.25,
}
