import type { WorldModule } from '../types'
import { PathsScene } from './Scene'

// Networks: nodes and paths between them (class modules 21–22).
export const pathsModule: WorldModule = {
  id: 'paths',
  title: 'Reef routes',
  syllabus: [21, 22],
  concept: 'Reefs are nodes; A* finds migration routes that bend around the ridges.',
  legend: [{ swatch: '#66ffcc', label: 'reef colony (node)' }, { swatch: '#4dbfff', label: 'migration route' }, { swatch: '#c8f6ff', label: 'migrating spark' }],
  debugLegend: [{ swatch: '#ffb347', label: 'raw graph edges and explored cells' }],
  real: "Reefs are linked: larvae and fish travel between them along currents and valleys.",
  techniques: "Graphs (MST · Gabriel · k-nearest) · A* / Dijkstra on a cost grid",
  about:
    'Reef colonies are the nodes (placed with Poisson disk sampling). A graph rule decides which reefs connect: ' +
    'minimum spanning tree, Gabriel graph or k nearest neighbours. Each connection becomes a migration route ' +
    'found on a grid over the seafloor, where every step costs its distance plus a penalty for climbing, so ' +
    'routes bend around ridges and follow valleys. Dijkstra explores outward evenly; A* adds the distance to ' +
    'the goal as a guide and finds the same route exploring fewer cells. Debug shows the raw graph and every ' +
    'explored cell. Sparks travel the routes: creatures migrating between reefs.',
  Scene: PathsScene,
  inWorld: true,
  camera: [0, 24, 30],
  night: 7.38, // preset: first quarter: a neutral night
}
