import { DoubleSide, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute, Float32BufferAttribute, Mesh, ShaderMaterial, UniformsLib, UniformsUtils } from 'three'
import { PAINT_GLSL } from '../../style/paint/glsl'
import { shared } from '../../style/paint/shared'

// The painted night's kelp: painted paper cut-outs instead of 1-pixel lines.
//
// Kelp.tsx already moves every strand (sway, tide, excitation) and stores it as line
// pieces. This reuses those SAME arrays: each line piece becomes one instance, and the
// vertex shader grows it into a tapering piece of stem plus one leaf, turned to face the
// camera. So the motion and the glow are still the simulation's, with nothing computed twice.
const SEGMENTS = 10 // line pieces per strand, as in distributions/Kelp.tsx

export function kelpRibbons(positions: Float32Array, colors: Float32Array) {
  const geo = new InstancedBufferGeometry()
  // x = side (−1…1), y = along (0…1), z = 0 stem / 1 leaf
  geo.setAttribute('position', new Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0, 0, 0, 1, -1, 0.45, 1, 0, 1, 1, 1, 0.45, 1], 3))
  geo.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7])
  const pos = new InstancedInterleavedBuffer(positions, 6, 1)
  const col = new InstancedInterleavedBuffer(colors, 6, 1)
  geo.setAttribute('aStart', new InterleavedBufferAttribute(pos, 3, 0))
  geo.setAttribute('aEnd', new InterleavedBufferAttribute(pos, 3, 3))
  geo.setAttribute('aColor', new InterleavedBufferAttribute(col, 3, 3))
  geo.instanceCount = positions.length / 6

  const material = new ShaderMaterial({
    side: DoubleSide,
    fog: true,
    uniforms: UniformsUtils.clone(UniformsLib.fog),
    vertexShader: /* glsl */ `
      attribute vec3 aStart, aEnd, aColor;
      varying vec3 vCol; varying float vSide, vF;
      #include <fog_pars_vertex>
      void main() {
        int piece = gl_InstanceID % ${SEGMENTS};
        float f = (float(piece) + position.y) / ${SEGMENTS}.0; // 0 root … 1 tip
        vec4 a = modelViewMatrix * vec4(aStart, 1.0), b = modelViewMatrix * vec4(aEnd, 1.0);
        float len = length(b.xyz - a.xyz);
        vec2 along = normalize(b.xy - a.xy + vec2(1e-5, 1e-4)), across = vec2(-along.y, along.x);
        vec4 mvPosition = mix(a, b, position.y);
        if (position.z < 0.5) mvPosition.xy += across * position.x * 0.035 * (1.0 - 0.75 * f);
        else {
          // A leaf at each joint, alternating sides, pointing up and out
          float side = piece % 2 == 0 ? 1.0 : -1.0;
          float size = len * 2.1 * (1.0 - 0.45 * f) * (piece == 0 ? 0.0 : 1.0);
          vec2 dir = normalize(along + across * side * 0.75);
          mvPosition = a;
          mvPosition.xy += dir * position.y * size + vec2(-dir.y, dir.x) * position.x * size * 0.17;
        }
        vCol = aColor; vSide = position.x; vF = f;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      ${PAINT_GLSL}
      varying vec3 vCol; varying float vSide, vF;
      #include <fog_pars_fragment>
      void main() {
        float e = clamp(dot(vCol, vec3(0.2126, 0.7152, 0.0722)) * 0.55, 0.0, 1.0);
        float glow = vpBands(e, 3.0);
        // Dark stem, cooler towards the tip; one half of each leaf in shadow, like folded paper
        vec3 paint = mix(vpMid * 0.75, vpRamp[0] * 0.42, smoothstep(0.1, 0.9, vF + e * 0.4));
        paint = mix(paint, vpHeat(e) * (0.35 + 0.9 * glow), smoothstep(0.0, 0.33, glow));
        paint *= vSide < 0.0 ? 0.62 : 1.0;
        gl_FragColor = vec4(vpPaper(paint, glow), 1.0);
        #include <fog_fragment>
      }`,
  })
  Object.assign(material.uniforms, shared)
  const mesh = new Mesh(geo, material)
  mesh.frustumCulled = false
  mesh.onBeforeRender = () => {
    pos.needsUpdate = true // the simulation has just rewritten the arrays
    col.needsUpdate = true
  }
  return mesh
}
