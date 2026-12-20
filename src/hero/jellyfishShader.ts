import { AdditiveBlending, Color, DoubleSide, ShaderMaterial, Vector3 } from 'three'
import { BELL_WAVE_GLSL, bellWaveUniforms } from './bellWave'

// ─────────────────────────────────────────────────────────────────────────────
// The bell membrane (glow style)
//
//   TRANSLUCENT MEMBRANE: thin tissue is almost invisible face-on and bright at its
//   edge, where you look through more of it. That's a Fresnel term:
//   edge = (1 − N·V)^power. We use it for both colour and opacity.
//
//   RADIAL CANALS: real jellies have channels running from the stomach to the rim
//   (visible as glowing spokes in bioluminescent species). We draw them in the
//   shader as thin bright lines where the angle φ around the axis is near a multiple
//   of 2π / canals, fading towards the apex, brightening with each pulse.
//
//   PULSE: the vertex wave from bellWave.ts squeezes the bell; the same phase makes
//   the canals and the core flash, so motion and light are one signal.
// ─────────────────────────────────────────────────────────────────────────────
export function createBellMaterial(radius: number, membrane: Color, canal: Color) {
  return new ShaderMaterial({
    uniforms: {
      ...bellWaveUniforms(radius),
      uMembrane: { value: membrane.clone() },
      uCanal: { value: canal.clone() },
      uCanals: { value: 8 },
      uExcite: { value: 0 }, // extra glow when disturbed (the one rule)
      uLightDir: { value: new Vector3(0.25, 1, 0.15).normalize() },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      ${BELL_WAVE_GLSL}
      varying vec3 vN, vView, vLocal;
      varying float vLat;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = bellWave(position, vLat);
        vLocal = p;
        vec4 world = modelMatrix * vec4(p, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vView = normalize(cameraPosition - world.xyz);
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uMembrane, uCanal, uLightDir;
      uniform float uCanals, uExcite, uPulsePhase, uTime;
      varying vec3 vN, vView, vLocal;
      varying float vLat;
      varying vec2 vUv;
      void main() {
        vec3 N = normalize(vN);
        if (!gl_FrontFacing) N = -N;
        float ndv = clamp(dot(N, normalize(vView)), 0.0, 1.0);
        float edge = pow(max(1.0 - ndv, 1e-4), 2.2); // Fresnel: bright at the silhouette
        float pulse = max(0.0, sin(uPulsePhase)); // the contraction half of the cycle
        // Radial canals: spokes along φ (uv.x), strongest low on the bell, flashing with the pulse
        float spoke = abs(fract(vUv.x * uCanals + 0.5) - 0.5) * 2.0; // 0 on a canal, 1 between
        float canal = smoothstep(0.12, 0.0, spoke) * (1.0 - smoothstep(0.75, 1.0, vLat)) * (0.35 + 0.9 * pulse);
        // A faint ring of muscle near the margin and a soft lit top from the moon
        float margin = smoothstep(0.3, 0.1, vLat) * 0.35;
        float lit = 0.5 + 0.5 * max(dot(N, normalize(uLightDir)), 0.0);
        vec3 col = uMembrane * (0.12 * lit + edge * 1.1 + margin);
        col += uCanal * canal * 1.2;
        col += mix(uMembrane, uCanal, 0.5) * uExcite * (0.4 + 0.6 * edge); // disturbed: the whole membrane brightens
        float alpha = 0.25 + edge * 0.6 + canal * 0.5 + uExcite * 0.3;
        gl_FragColor = vec4(col * alpha, alpha);
      }
    `,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    side: DoubleSide,
    toneMapped: false,
  })
}
