import type { WorldModule } from '../types'
import { DistributionsScene } from './Scene'

// Populations: distributing things over the landscape (class modules 15–16).
export const distributionsModule: WorldModule = {
  id: 'distributions',
  title: 'Kelp',
  syllabus: [15, 16],
  concept: 'Poisson disk sampling spaces the kelp naturally; the seafloor map decides where it may grow.',
  legend: [{ swatch: 'linear-gradient(90deg, #050d40, #33ffd9)', label: 'kelp, root \u2192 glowing tip' }],
  debugLegend: [{ swatch: '#ffb347', label: 'accepted point (ring = half the spacing)' }, { swatch: '#b04848', label: 'rejected: wrong depth or too steep' }],
  real: "Kelp grows only in shallow, lit water, anchored to rock by a holdfast.",
  techniques: "Poisson disk sampling · filtering by depth and slope · procedural strands",
  about:
    'Where do things go? Random points clump and leave gaps; a jittered grid puts one point per cell; ' +
    'Poisson disk sampling (Bridson) keeps every pair at least r apart, so it looks natural, like plants ' +
    'competing for space. Candidates are then filtered by the seafloor map: kelp needs light, so it grows ' +
    'only in a height band near the top, and only where the slope is gentle enough to hold on. ' +
    'Debug shows accepted (amber) and rejected (red) points, with rings of radius r/2 that never overlap ' +
    'under Poisson disk. The 2D map view shows the distribution as a map.',
  Scene: DistributionsScene,
  // Not in the World directly: it joins through Reef paths, which draws it under the network.
  camera: [0, 20, 30],
  night: 7.38, // preset: first quarter: a neutral night
}
