import type { WorldModule } from '../types'
import { VoxelScene } from './Scene'
import { CaveWorldLayer } from './cave/CaveWorldLayer'

// Voxel structures (class modules 7–8).
export const voxelsModule: WorldModule = {
  id: 'voxels',
  title: 'Caves',
  syllabus: [7, 8],
  concept: "A 3D grid of rock and water holds the caves a heightmap can't; in the World you can swim inside one.",
  legend: [{ swatch: 'linear-gradient(90deg, #0a1c4a, #4fa3d8)', label: 'rock, low \u2192 high' }, { swatch: '#66f0b0', label: 'life glowing in the caves' }],
  debugLegend: [{ swatch: '#ffb347', label: 'voxel grid and slice' }],
  real: "Flashlight fish hide in reef caves by day and on bright moonlit nights, and come out on dark nights, blinking light organs full of glowing bacteria. Inside a cave no moonlight reaches, so the glow always wins.",
  techniques: "Voxel grid · density function · visible-face meshing",
  about:
    'A voxel is a 3D pixel: one cube in a 3D grid that stores rock or water. A heightmap has one height per ' +
    'spot, so it can only make hills; voxels can stack rock above water above rock, which caves, tunnels and ' +
    'arches need. A density function decides each voxel: here solid ground minus 3D noise. To draw it, only ' +
    'faces between rock and water are built; faces touching other rock are buried and skipped (debug shows ' +
    'how many). Use the build animation to watch the grid fill layer by layer, and slice to look inside the caves.',
  Scene: VoxelScene,
  // In the World: a voxel cave you can swim into, with flashlight fish
  WorldLayer: CaveWorldLayer,
  inWorld: true,
  camera: [18, 10, 22],
  night: 7.38, // preset: first quarter: a neutral night
}
