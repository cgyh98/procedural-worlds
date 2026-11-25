import type { WorldModule } from '../types'
import { CausticsScene, CausticsWorldLayer } from './Scene'

// Shaders: a custom GLSL ShaderMaterial (class topic: shaders).
export const causticsModule: WorldModule = {
  id: 'caustics',
  title: 'Moonlight',
  syllabus: [],
  concept: 'A GPU shader paints moonlight on the seafloor along the borders of Worley cells.',
  legend: [{ swatch: '#5ac8ff', label: 'caustic light (where cell borders meet)' }],
  real: "Ripples on the surface focus moonlight into moving nets of light on a shallow seafloor.",
  techniques: "GLSL fragment shader · Worley noise on the GPU · additive blending",
  about:
    'A shader is a tiny program the GPU runs for every pixel at once. This one paints moonlight caustics: ' +
    'it scatters drifting points (Worley noise, now on the GPU) and lights up pixels on the borders between ' +
    'their cells, where the nearest and second-nearest point are equally far (F2 − F1 ≈ 0). Sharpness is the ' +
    'exponent that keeps only pixels close to a border. The light is brighter on high, upward-facing ground ' +
    'and is added on top of the seafloor (additive blending). Debug shows the Worley cells behind the web.',
  Scene: CausticsScene,
  WorldLayer: CausticsWorldLayer,
  inWorld: true,
  camera: [0, 16, 22],
  night: 14, // preset: almost full moon: caustics are moonlight, strongest now
}
