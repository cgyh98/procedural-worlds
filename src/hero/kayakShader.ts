import { Color, ShaderMaterial, Vector3 } from 'three'

// ─────────────────────────────────────────────────────────────────────────────
// The kayak's hull material: a dark, wet, moon-lit shell with a glowing bow
//
//   PROCEDURAL HULL TEXTURE: planks / ridges along the hull as a height field
//   h(x, z) = sin(x × 90 + noise) + fine noise. We never store a normal map: the
//   fragment shader samples h at three nearby points (p, p + dx, p + dz) and the
//   differences are the slopes, which tilt the normal. That's what a normal map
//   does, computed on the fly ("bump mapping by finite differences").
//
//   WET SHEEN: Blinn-Phong specular with a high exponent (tight highlight) weighted
//   by Schlick Fresnel, so the moon's highlight is brightest at grazing angles.
//
//   LINES OF LIGHT: the gunwale (where the deck meets the side) carries a thin
//   bioluminescent line in the tentacle green, keeping the kayak in the same
//   language as the jellyfish. Excitation brightens it.
//
//   BOW ACCENT: a warm (peach) emissive glow at the bow, pulsing gently, above 1 so
//   it blooms: the one warm note in the cold water, so the boat reads from afar.
// ─────────────────────────────────────────────────────────────────────────────
export function createKayakHullMaterial(opts: { base: Color; moon: Color; gunwale: Color; accent: Color; bowZ: number; lightDir: Vector3 }) {
  return new ShaderMaterial({
    uniforms: {
      uBase: { value: opts.base.clone() },
      uMoon: { value: opts.moon.clone() },
      uGunwale: { value: opts.gunwale.clone() },
      uAccent: { value: opts.accent.clone() },
      uLightDir: { value: opts.lightDir.clone().normalize() },
      uBowZ: { value: opts.bowZ },
      uExposure: { value: 1 }, // the moon sets how lit the hull is
      uExcite: { value: 0 },
      uAccentAmount: { value: 1 },
      uTime: { value: 0 },
      // The stroke as a pulse (used by the blend preview's colour wave; the live look ignores them)
      uStrokeAge: { value: 99 }, // seconds since a blade last dipped
      uHeart: { value: new Vector3() }, // the paddler's chest, in world space: where each wave starts
      uPart: { value: 0 }, // 0 = the hull, 1 = the paddler and paddle (the painted look draws them differently)
    },
    vertexShader: /* glsl */ `
      varying vec3 vN, vWorld, vLocal, vLocalN, vT, vB;
      void main() {
        vLocal = position;
        vLocalN = normal;
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        // The hull's local x and z axes in world space: the bump's slopes tilt the normal along these
        vT = normalize(mat3(modelMatrix) * vec3(1.0, 0.0, 0.0));
        vB = normalize(mat3(modelMatrix) * vec3(0.0, 0.0, 1.0));
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBase, uMoon, uGunwale, uAccent, uLightDir;
      uniform float uBowZ, uExposure, uExcite, uAccentAmount, uTime, uStrokeAge, uPart;
      uniform vec3 uHeart;
      varying vec3 vN, vWorld, vLocal, vLocalN, vT, vB;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vnoise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      // Hull relief: planks running along the hull (z), wobbled by noise, plus fine grain
      float relief(vec2 p) {
        float planks = sin(p.x * 90.0 + vnoise(p * vec2(3.0, 14.0)) * 2.5) * 0.5 + 0.5;
        return planks * 0.6 + vnoise(p * 180.0) * 0.4;
      }

      void main() {
        vec3 N = normalize(vN);
        vec3 V = normalize(cameraPosition - vWorld);
        vec3 L = normalize(uLightDir);
        // Bump by finite differences over the hull's local (x, z)
        vec2 p = vLocal.xz;
        float e = 0.003;
        float h0 = relief(p), hx = relief(p + vec2(e, 0.0)), hz = relief(p + vec2(0.0, e));
        N = normalize(N + (normalize(vT) * (hx - h0) + normalize(vB) * (hz - h0)) * 2.2);

        float ndl = dot(N, L) * 0.5 + 0.5; // half-Lambert: soft moonlight
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        vec3 H = normalize(L + V);
        float spec = pow(max(dot(N, H), 0.0), 64.0);
        float F = 0.04 + 0.96 * pow(max(1.0 - ndv, 1e-4), 5.0);
        vec3 col = uBase * (0.35 + 0.65 * ndl) * (0.4 + 0.6 * uExposure) * (0.85 + 0.3 * h0);
        col += uMoon * spec * (0.3 + 0.7 * F) * 1.4 * uExposure; // the wet sheen
        col += uMoon * pow(max(1.0 - ndv, 1e-4), 3.5) * 0.12 * uExposure; // a faint moon rim

        // The gunwale: a line of light where the deck turns into the side (normal nearly flat, above the waterline)
        float edge = smoothstep(0.35, 0.05, abs(vLocalN.y)) * smoothstep(-0.005, 0.01, vLocal.y);
        col += uGunwale * edge * (0.9 + 2.0 * uExcite);
        // The bow accent: warm, pulsing, blooming
        float bow = smoothstep(0.16, 0.0, vLocal.z - uBowZ) * uAccentAmount;
        col += uAccent * bow * (1.8 + 0.6 * sin(uTime * 2.4));
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  })
}
