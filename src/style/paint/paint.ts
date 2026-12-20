import { createContext, useCallback, useContext } from 'react'
import { AdditiveBlending, NormalBlending, type Material, type MeshStandardMaterial, type PointsMaterial, type ShaderMaterial, type WebGLProgramParametersWithUniforms } from 'three'
import { PAINT_GLSL } from './glsl'
import { ABOVE, BELOW, DATA_RULES, type Rule } from './rules'
import { shared } from './shared'
import type { Plate } from './plates'

// ─────────────────────────────────────────────────────────────────────────────
// paint(material, rule, plate): give a material the painted-night look.
//
// It uses onBeforeCompile, three.js's hook for changing a shader just before the GPU
// compiles it: the rule's GLSL is added at the very END of the material's own shader,
// so everything the module computes (shape, motion, excitation colour) still happens,
// and only the final colour is repainted. Modules call it on their own materials:
//   const paintRef = usePaint('dab')      →  <pointsMaterial ref={paintRef} … />
//   paint(new ShaderMaterial(…), 'bell', plate)   for materials made in code
// ─────────────────────────────────────────────────────────────────────────────

/** The current step's plate (App provides it; null = this step is not painted) */
export const PlateContext = createContext<Plate | null>(null)
export const usePlate = () => useContext(PlateContext)

const painted = new WeakSet<Material>()

export function paint<M extends Material>(m: M, rule: Rule, plate: Plate | null): M {
  if (!plate || painted.has(m)) return m
  const below = plate.level === 'below'
  const code = (below ? BELOW : ABOVE)[rule]
  if (!code) return m // this rule isn't used at this level: the material keeps its own look
  painted.add(m)

  // Light that adds up (plankton) is additive; below, the bell is an opaque painted body
  if (rule === 'dab') m.blending = AdditiveBlending
  if (below && rule === 'bell') m.blending = NormalBlending
  const uniforms = {
    ...shared,
    vpLight: { value: plate.light },
    vpMoonDir: { value: plate.moonDir },
    vpRest: { value: plate.rest },
    vpGain: { value: plate.gain },
    vpOpaque: { value: plate.opaque },
    vpWeb: { value: plate.web },
    vpMoteSize: { value: plate.dotSize },
    vpMoteGlow: { value: plate.dotGlow },
  }
  // One colour for all points (route sparks, cave life) = they always glow. Nobody stirred
  // them, so they stay turquoise: in the water, amber means "you did this"
  const always = rule === 'dab' && !(m as unknown as PointsMaterial).vertexColors
  const mix = !below && plate.paint < 1 ? ` gl_FragColor.rgb = mix(vpLive, gl_FragColor.rgb, ${plate.paint.toFixed(3)});` : ''
  const body = `${rule === 'dab' ? `float vpAlways = ${always ? '1.0' : '0.0'};` : ''}vec3 vpLive = gl_FragColor.rgb; ${code}${mix}`
  // Debug shows DATA as colour (noise values, regions, triangle sizes), so there the paint steps aside
  const isStandard = (m as unknown as MeshStandardMaterial).isMeshStandardMaterial
  const final = DATA_RULES.includes(rule) ? `if (vpDebug > 0.5) { gl_FragColor.rgb *= ${isStandard ? '1.5' : '0.6'}; } else { ${body} }` : `{ ${body} }`

  const isShader = (m as unknown as ShaderMaterial).isShaderMaterial
  const before = m.onBeforeCompile.bind(m)
  m.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms, gl) => {
    before(shader, gl)
    Object.assign(shader.uniforms, uniforms)
    let f = shader.fragmentShader
    if (below && rule === 'bubble') shader.vertexShader = shader.vertexShader.replace('600.0', '330.0') // about half the size
    if (isShader && rule !== 'glow') {
      // A hand-written shader: paint just before its main() closes, so its variables are in scope.
      // Where it ends with fog, paint first and let the fog fall on top.
      const at = f.includes('#include <fog_fragment>') ? f.lastIndexOf('#include <fog_fragment>') : f.lastIndexOf('}')
      shader.fragmentShader = PAINT_GLSL + f.slice(0, at) + final + '\n' + f.slice(at)
      return
    }
    if (isShader) {
      // drei's fat lines
      shader.fragmentShader = PAINT_GLSL + f.slice(0, f.lastIndexOf('}')) + final + '}'
      return
    }
    // A built-in material: also pass the world and local position of each pixel, and
    // `vpData`, an optional number per vertex that a module can add (e.g. erosion: the starting height)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float vpData;\nvarying float vpD;\nvarying vec3 vpWorld, vpLocal;')
      .replace('#include <fog_vertex>', `#include <fog_vertex>
        vec4 vpP = vec4(transformed, 1.0);
        vpLocal = transformed;
        vpD = vpData;
        #ifdef USE_INSTANCING
          vpP = instanceMatrix * vpP;
        #endif
        vpWorld = (modelMatrix * vpP).xyz;`)
    if (rule === 'dab') f = f.replace('#include <color_fragment>', '#include <color_fragment>\nvec3 vpTint = diffuseColor.rgb;').replace('#include <alphatest_fragment>', '')
    shader.fragmentShader = f
      .replace('#include <common>', `#include <common>\nvarying float vpD;\nvarying vec3 vpWorld, vpLocal;\n${PAINT_GLSL}`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>\n${final}`)
  }
  m.customProgramCacheKey = () => `paint-${rule}-${plate.level}-${plate.paint}-${always}-${m.type}-${before.toString().length}`
  m.needsUpdate = true
  return m
}

/** A ref callback that paints the material it is attached to: <meshStandardMaterial ref={usePaint('body')} /> */
export function usePaint(rule: Rule) {
  const plate = usePlate()
  return useCallback((m: Material | null) => void (m && paint(m, rule, plate)), [rule, plate])
}

/** Paints a material made in code (useMemo(() => new ShaderMaterial(…))): usePaintMaterial(material, 'dome') */
export function usePaintMaterial(m: Material | null | undefined, rule: Rule) {
  const plate = usePlate()
  if (m) paint(m, rule, plate) // only the first call does anything
}
