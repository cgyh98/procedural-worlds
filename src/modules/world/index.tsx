import type { ModuleSceneProps, WorldModule } from '../types'

// The combined world. It renders every module marked `inWorld: true`, one after another,
// in the same scene. Modules are passed in (instead of imported from the registry)
// to avoid a circular import: registry → world → registry.
export function createWorldModule(getModules: () => WorldModule[]): WorldModule {
  function WorldScene(props: ModuleSceneProps) {
    const parts = getModules().filter((m) => m.inWorld)
    return parts.map(({ id, Scene, WorldLayer }) => {
      const Part = WorldLayer ?? Scene
      return <Part key={id} {...props} />
    })
  }

  return {
    id: 'world',
    title: 'Everything, one night',
    syllabus: [],
    concept: 'Every plate together, on the same night: the clock drives them all.',
    legend: [
      { swatch: '#80c8ff', label: 'you, the jellyfish' },
      { swatch: '#bff3ff', label: 'the glow you stir' },
      { swatch: '#66ffcc', label: 'reef colonies and their routes' },
      { swatch: '#4fa8ff', label: 'the sea surface moves with the tide' },
      { swatch: '#cdf6ff', label: 'flashlight fish (out on dark nights)' },
      { swatch: '#5af0a8', label: 'cave life (swim into the cave)' },
    ],
    real: "In Mosquito Bay a paddle stroke leaves a trail of light that fades within seconds.",
    techniques: 'Every plate in one scene, driven by one clock',
    about:
      'Every finished module, together in one ocean. Each plate isolates one concept; this one shows how they ' +
      'add up. Modules join once they are marked inWorld. The site as a whole is modules 1–3: HTML/CSS/JS for the ' +
      'page, React for the plates (each one a component), three.js for the shared 3D canvas.',
    Scene: WorldScene,
    night: 0.25, // preset: new moon at 21:00, a spring tide, the darkest water
    // If any part drives the camera (the player), the World does too.
    controlsCamera: getModules().some((m) => m.inWorld && m.controlsCamera),
  }
}
