import type { ModuleSceneProps } from '../../types'
import { CaveOutcrop } from './CaveOutcrop'

// What the Caves step adds to the World: the swimmable cave outcrop (and its fish).
export function CaveWorldLayer({ debug }: ModuleSceneProps) {
  return <CaveOutcrop debug={debug} />
}
