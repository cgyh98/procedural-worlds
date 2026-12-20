// ─────────────────────────────────────────────────────────────────────────────
// The jellyfish's propulsion as a VERTEX shader wave
//
// A real bell doesn't contract all at once: the muscle ring fires near the apex
// first and the contraction travels down to the rim, which is what pushes water out
// and the animal forward. We model that as a wave in the vertex shader:
//
//   lat   = how far up the bell a vertex sits (1 at the apex, 0 at the rim)
//   wave  = max(0, sin(phase − (1 − lat) × delay))
//
// The same phase arrives later at lower latitudes (the "− (1 − lat) × delay" part),
// so the rim follows the apex. Each vertex is then pulled towards the bell's axis
// by wave × amount (more at the rim) and the apex lifts a little, so the bell
// gets narrower and taller as it squeezes.
//
// Any material can take part: include BELL_WAVE_GLSL in its vertex shader, add
// bellWaveUniforms() to its uniforms, and call bellWave(position) before using it.
// The JellyfishBody writes uPulsePhase each frame to every material that has it.
// ─────────────────────────────────────────────────────────────────────────────

export const BELL_WAVE_GLSL = /* glsl */ `
  uniform float uPulsePhase, uPulseAmount, uPulseDelay, uBellRadius;
  // Returns the displaced position; lat (0 rim … 1 apex) is also useful for colouring
  vec3 bellWave(vec3 p, out float lat) {
    lat = clamp(p.y / max(uBellRadius, 0.0001), 0.0, 1.0);
    float wave = max(0.0, sin(uPulsePhase - (1.0 - lat) * uPulseDelay));
    float squeeze = 1.0 - uPulseAmount * wave * (1.0 - lat * 0.6); // the rim squeezes most
    p.xz *= squeeze;
    p.y += uPulseAmount * 0.6 * wave * lat * uBellRadius; // the apex lifts
    return p;
  }
`

export function bellWaveUniforms(radius: number) {
  return {
    uPulsePhase: { value: 0 },
    uPulseAmount: { value: 0.22 },
    uPulseDelay: { value: 1.6 }, // radians of lag between apex and rim
    uBellRadius: { value: radius },
  }
}
