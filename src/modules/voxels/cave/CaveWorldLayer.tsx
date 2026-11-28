import { useControls } from 'leva'
import type { ModuleSceneProps } from '../../types'
import { CaveOutcrop } from './CaveOutcrop'

// What the Caves step adds to the World: the swimmable cave outcrop (and its flashlight
// fish), behind a switch. Off by default: the dive is about open water, and the
// blocky rock still needs its art pass.
export function CaveWorldLayer({ debug }: ModuleSceneProps) {
  const { show } = useControls('Cave', {
    show: {
      label: 'show the cave',
      value: false,
      hint: 'Add the voxel cave to the dive: a rock dome you can swim into (moonlight cannot reach inside, cave life glows when you pass) with a school of flashlight fish that come out on dark nights.',
    },
  })
  return show ? <CaveOutcrop debug={debug} /> : null
}
