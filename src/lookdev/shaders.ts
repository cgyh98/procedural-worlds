import { AdditiveBlending, Color, DoubleSide, FrontSide, ShaderMaterial, UniformsLib, UniformsUtils, Vector3, Vector4 } from 'three'
import type { LookStyle, Role } from './styles'
import { BELL_WAVE_GLSL, bellWaveUniforms } from '../hero/bellWave'

// ─────────────────────────────────────────────────────────────────────────────
// Shared shaders for the look-dev gallery (Velvet Painted Night).
//
// Every object goes through the same few helpers, and `applyStyle` writes the palette
// into uniforms. A material's ROLE (sand, stone, hull…) picks which three tones it gets,
// so changing palette never touches a mesh or a shader.
//
// GLSL conventions used below:
//   N = surface normal (world), V = direction to the camera, L = light direction
//   N·V small  → we look at the silhouette edge  → Fresnel / rim terms get large
//   N·L        → classic diffuse lighting (how much the light faces the surface)
// ─────────────────────────────────────────────────────────────────────────────

/** How many past disturbances a surface remembers (Velvet · disturbance). */
export const STIR_N = 8

/** Uniforms every styled material shares (same names, same meaning). */
function paletteUniforms() {
  return {
    uTime: { value: 0 },
    uLightDir: { value: new Vector3(0, 1, 0) },
    uSky: { value: new Color() },
    uHorizon: { value: new Color() },
    uWater: { value: new Color() },
    uShadow: { value: new Color() }, // the role's three tones: shadow, mid, lit
    uMid: { value: new Color() },
    uLit: { value: new Color() },
    uLand: { value: [new Color(), new Color(), new Color()] }, // planet only: its second material
    uMoon: { value: new Color() },
    uMoonShade: { value: new Color() },
    uDay: { value: 0 },
    uGrain: { value: 0 },
    uPulse: { value: new Vector4(0, 0, 0, -100) }, // the jellyfish's last contraction: xyz + birth time
    uRamp: { value: [new Color(), new Color(), new Color(), new Color()] },
    uRestLight: { value: 0.25 },
    uLift: { value: 0.9 },
    uBands: { value: 3 },
    uWarmth: { value: 0.6 },
    uMoonAmt: { value: 0.35 },
    uAwake: { value: 1 }, // 1 = disturbing the water, 0 = held still (eased by the diorama)
    uStir: { value: Array.from({ length: STIR_N }, () => new Vector4(0, 0, 0, -100)) }, // past disturbances: xyz + birth time
  }
}

/** Push a palette and the slider values into a material's uniforms. */
export function applyStyle(mat: ShaderMaterial, { palette: p, settings: v }: LookStyle, role: Role) {
  const u = mat.uniforms
  u.uSky.value.set(p.sky)
  u.uHorizon.value.set(p.horizon)
  u.uWater.value.set(p.water)
  u.uMoon.value.set(p.moon)
  u.uMoonShade.value.set(p.moonShade)
  const [shadow, mid, lit] = p.tones[role]
  u.uShadow.value.set(shadow)
  u.uMid.value.set(mid)
  u.uLit.value.set(lit)
  p.tones.land.forEach((hex, i) => u.uLand.value[i].set(hex))
  p.ramp.forEach((hex, i) => u.uRamp.value[i].set(hex))
  u.uDay.value = p.day * v.day
  u.uGrain.value = v.grain
  u.uRestLight.value = v.rest
  u.uLift.value = v.lift
  u.uBands.value = v.bands
  u.uWarmth.value = v.warmth
  u.uMoonAmt.value = v.moon
}

// Noise + lighting helpers, included by every fragment shader
const GLSL_COMMON = /* glsl */ `
  uniform float uTime;
  uniform vec3 uLightDir;
  uniform vec3 uSky, uHorizon, uWater, uMoon, uMoonShade;
  uniform float uGrain, uDay;
  uniform vec4 uPulse;
  uniform vec3 uShadow, uMid, uLit, uLand[3], uRamp[4];
  uniform float uRestLight, uLift, uBands, uWarmth, uMoonAmt, uAwake;
  uniform vec4 uStir[${STIR_N}];

  float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
  float hash13(vec3 p3) { p3 = fract(p3 * 0.1031); p3 += dot(p3, p3.zyx + 31.32); return fract((p3.x + p3.y) * p3.z); }
  vec2 hash22(vec2 p) { return vec2(hash12(p), hash12(p + 19.19)); }

  // Smooth value noise in 3D (trilinear blend of 8 random corners)
  float vnoise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float n000 = hash13(i), n100 = hash13(i + vec3(1,0,0)), n010 = hash13(i + vec3(0,1,0)), n110 = hash13(i + vec3(1,1,0));
    float n001 = hash13(i + vec3(0,0,1)), n101 = hash13(i + vec3(1,0,1)), n011 = hash13(i + vec3(0,1,1)), n111 = hash13(i + vec3(1,1,1));
    return mix(mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y), mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y), f.z);
  }
  float fbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p *= 2.03; a *= 0.5; } return s; }

  // Worley / cellular noise: distance to the nearest of 9 jittered cell points.
  // Inverted and sharpened it looks like light focused through a rippling surface: caustics.
  float worley(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    float d = 1.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y));
      vec2 o = hash22(i + g);
      o = 0.5 + 0.5 * sin(uTime * 0.6 + 6.2831 * o); // cell points drift in circles
      d = min(d, length(g + o - f));
    }
    return d;
  }
  float caustics(vec2 p) { float w = worley(p) * worley(p * 1.7 + 3.1); return pow(1.0 - w, 6.0); }

  // ── Velvet · disturbance ──────────────────────────────────────────────────
  // Bands that only step up once x REACHES k/n: anything under the first edge stays
  // fully in the dark band, so calm things never look lit.
  float bands(float x, float n) {
    float s = clamp(x, 0.0, 1.0) * n;
    float f = floor(s);
    return min((f + smoothstep(0.86, 1.0, s - f)) / n, 1.0);
  }
  // One colour rule for everything that glows: the hue says how hard it was stirred.
  // Cool when faint, peach past uWarmth, the last colour only for the strongest (> 0.82).
  vec3 excitationColour(float e) {
    vec3 c = mix(uRamp[0], uRamp[1], smoothstep(0.34, 0.42, e));
    c = mix(c, uRamp[2], smoothstep(uWarmth - 0.04, uWarmth + 0.04, e));
    return mix(c, uRamp[3], smoothstep(0.82, 0.88, e));
  }
  // Memory of past disturbances: each is a soft blob that decays with age
  float stirAt(vec3 p, float radius) {
    float e = 0.0;
    for (int i = 0; i < ${STIR_N}; i++) {
      float age = uTime - uStir[i].w;
      if (age < 0.0 || age > 8.0) continue;
      float d = distance(p, uStir[i].xyz) / radius;
      e += exp(-d * d) * exp(-age * 0.7);
    }
    return e;
  }
  // Ragged brush edges: nudge the excitation with noise before it is cut into bands
  float brushed(float e, vec3 p) { return max(0.0, e + (vnoise(p) - 0.5) * 0.22 * smoothstep(0.0, 0.25, e)); }
  // Paper grain: multiplied (not added) so darks stay dark, gone where there is glow.
  // Re-drawn 6 times a second, like hand-painted frames, instead of flickering every frame.
  vec3 paper(vec3 col, vec2 screen, float glow) {
    vec2 cell = floor(screen / 1.5);
    float g = hash12(cell + floor(uTime * 6.0) * 17.0) - 0.5;
    return col * (1.0 + g * uGrain * 4.5 * (1.0 - smoothstep(0.0, 0.5, glow)));
  }
  // A moonlit surface lifted through the painted bands by excitation
  vec3 velvetBody(float ndl, float e) {
    float s = bands(ndl * uRestLight + e * uLift, uBands);
    vec3 calm = uShadow * mix(0.45, 0.9, smoothstep(0.36, 0.42, ndl)); // two near-black tones keep the form readable
    return s < 0.5 ? mix(calm, uMid, s * 2.0) : mix(uMid, uLit, s * 2.0 - 1.0);
  }
`

// uBell = 1 on the jellyfish bell: the hero's propulsion wave (hero/bellWave.ts) squeezes it on the GPU
const SURFACE_VERT = /* glsl */ `
  ${BELL_WAVE_GLSL}
  uniform float uBell;
  varying vec3 vN, vWorld, vView, vLocal;
  varying vec2 vUv;
  #include <fog_pars_vertex>
  void main() {
    vUv = uv;
    vec3 p = position;
    if (uBell > 0.5) { float lat; p = bellWave(p, lat); }
    vLocal = p;
    vec4 world = modelMatrix * vec4(p, 1.0);
    vWorld = world.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    vView = normalize(cameraPosition - world.xyz);
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

// The one surface shader: planet, moon, rocks, kayak, jellyfish bell, seafloor.
//   uKind:   0 = plain object, 1 = planet (ocean/land from noise), 2 = moon (grey craters), 3 = seafloor (caustics land here)
//   uEmit:   how much the object glows by itself (jellyfish bell ≈ 0.8, rock = 0)
//   uExcite: the project's one rule: excitation adds glow (driven per frame by the dioramas)
const SURFACE_FRAG = /* glsl */ `
  ${GLSL_COMMON}
  uniform int uKind;
  uniform float uEmit, uExcite, uBell, uPulsePhase;
  uniform vec3 uMoonDir;
  varying vec3 vN, vWorld, vView, vLocal;
  varying vec2 vUv;
  #include <fog_pars_fragment>

  void main() {
    vec3 N = normalize(vN);
    if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(vView);
    vec3 L = normalize(uLightDir);
    float ndl = max(dot(N, L), 0.0);
    float ndv = max(dot(N, V), 0.0);

    vec3 col;
    float glow = 0.0; // 0..1 how much of this pixel is glow (turns the grain off)
    float rimAmt = 1.0;
    if (uKind == 2) {
      // The moon is the rival light: always lit, never stirred
      float cr = fbm(normalize(vLocal) * 5.0);
      col = mix(uMoonShade, uMoon, bands(ndl * 1.25, 3.0)) * (0.8 + 0.25 * step(0.5, cr)) * (0.45 + 0.55 * uMoonAmt);
      rimAmt = 0.0;
    } else if (uKind == 1) {
      // Planet. Two lights share it: the sun paints the day side, the moon stirs the sea.
      float h = fbm(normalize(vLocal) * 2.2 + 5.0);
      float land = smoothstep(0.525, 0.535, h);
      float shelf = smoothstep(0.40, 0.525, h) * (1.0 - land);
      float sun = bands(pow(ndl + 1e-4, 0.6) * max(uDay, uRestLight) * 1.15, 3.0);
      float calm = mix(0.45, 0.9, smoothstep(0.36, 0.42, ndl)); // two near-black tones when there is no daylight
      vec3 nightSea = uShadow * mix(calm, 1.0, uDay);
      // Day sea: the mid tone in deep water, the lit tone over the shallow shelf
      vec3 daySea = mix(uMid, uLit, bands(shelf * 1.1, 3.0) * 0.85);
      // Day land: lowland to highland in flat steps, like a relief map
      vec3 dayLand = mix(uLand[1], uLand[2], bands(smoothstep(0.53, 0.72, h), 3.0));
      col = mix(mix(nightSea, daySea, sun), mix(uLand[0], dayLand, sun), land);
      // Shallow coasts glow where the tide is raised: under the moon and, as on Earth, on
      // the opposite side too. Daylight washes the glow out, so it belongs to the night side.
      float c = dot(normalize(vWorld), normalize(uMoonDir));
      float tide = pow(abs(c) + 1e-4, 2.6) * (c > 0.0 ? 1.0 : 0.75);
      float e = brushed(shelf * tide * uAwake * (1.0 - min(1.0, sun * 2.5)), normalize(vLocal) * 14.0);
      glow = bands(e, 3.0);
      col = mix(col, excitationColour(e) * (0.3 + 0.8 * glow), smoothstep(0.0, 0.3, glow));
    } else {
      float e;
      bool living = uBell > 0.5 || uEmit > 0.1;
      if (uBell > 0.5) e = max(0.0, sin(uPulsePhase - (1.0 - vUv.y) * 1.6)) * (0.62 + 0.3 * smoothstep(0.35, 0.0, vUv.y)) * uAwake; // the squeeze, apex → rim; only the rim gets hot enough for the last colour
      else if (living) e = mix(0.3, 0.8, uAwake); // core and bow light: an ember when calm
      else e = uExcite + stirAt(vWorld, 1.5); // rock, floor, hull: lit by what was stirred nearby
      if (uKind == 3) {
        // The pulse washes over the floor as one painted ring
        float age = uTime - uPulse.w;
        float ring = abs(distance(vWorld, uPulse.xyz) - 0.8 - age * 1.1);
        e = e * 0.75 + (age < 3.0 ? smoothstep(0.22, 0.1, ring) * 0.55 * (1.0 - age / 3.0) : 0.0);
        rimAmt = 0.12; // a floor is all grazing angles: a full rim would light it everywhere
      }
      e = brushed(min(e, 1.0), living ? vLocal * 30.0 : vWorld * 4.0);
      col = velvetBody(ndl, e);
      glow = bands(e, 3.0);
      vec3 hue = excitationColour(e);
      if (living) col = mix(col, hue * (0.35 + 1.15 * glow), 0.25 + 0.6 * glow);
      else col += hue * 0.22 * glow; // not alive: it only catches the light
      if (uBell > 0.5) {
        float spoke = abs(fract(vUv.x * 8.0 + 0.5) - 0.5) * 2.0;
        float canal = smoothstep(0.16, 0.1, spoke) * (1.0 - smoothstep(0.75, 0.8, vUv.y));
        col += excitationColour(min(1.0, e + 0.2)) * canal * (0.08 + 1.1 * glow);
      }
      if (uKind == 3) { // caustic dabs: only a hint at rest, they come up with the stirring
        float c = bands(caustics(vWorld.xz * 0.7), 2.0);
        col += uMid * c * (0.10 * uMoonAmt + 0.5 * glow);
      }
    }
    // The moon's thin rim: the only light on calm things. A fuller moon competes with the glow.
    float rim = bands(pow(max(1.0 - ndv, 1e-4), 2.2) * 1.15, 2.0) * (0.35 + 0.65 * max(N.y, 0.0));
    col += mix(uLit, uMoon, 0.5) * rim * rimAmt * uMoonAmt * 0.6 * (1.0 - glow);
    gl_FragColor = vec4(paper(col, gl_FragCoord.xy, glow), 1.0);
    #include <fog_fragment>
  }
`

export function createSurfaceMaterial(kind = 0, emit = 0, fogged = true, bell = false) {
  return new ShaderMaterial({
    uniforms: UniformsUtils.merge([UniformsLib.fog, paletteUniforms(), bellWaveUniforms(0.28), { uKind: { value: kind }, uEmit: { value: emit }, uExcite: { value: 0 }, uBell: { value: bell ? 1 : 0 }, uMoonDir: { value: new Vector3(1, 0, 0) } }]),
    vertexShader: SURFACE_VERT,
    fragmentShader: SURFACE_FRAG,
    fog: fogged, // the far moon is drawn unfogged: it sits beyond the water's haze
    side: DoubleSide,
  })
}

// ── Water: the lagoon surface with a kayak wake ─────────────────────────────
// Wake: the last WAKE_N paddle dips with their birth time, each a dab with one opening ring.
export const WAKE_N = 12
/** Velvet · disturbance: the kayak's path as a polyline (newest first), drawn as one brush stroke. */
export const TRAIL_N = 14

const WATER_VERT = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorld, vView;
  #include <fog_pars_vertex>
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    // Gentle swell: two crossed sine waves
    world.y += 0.02 * sin(world.x * 1.3 + uTime * 0.9) + 0.015 * sin(world.z * 1.7 - uTime * 0.7);
    vWorld = world.xyz;
    vView = normalize(cameraPosition - world.xyz);
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

const WATER_FRAG = /* glsl */ `
  ${GLSL_COMMON}
  uniform vec4 uWake[${WAKE_N}];
  uniform vec4 uTrail[${TRAIL_N}];
  varying vec3 vWorld, vView;
  #include <fog_pars_fragment>

  // Velvet · disturbance: excitation of the water at a point.
  //   stroke: distance to the kayak's path (a polyline); it widens and fades with age,
  //           and noise stretched along it gives dry-brush hatching
  //   dips:   each paddle dip is a hot dab with one ring opening around it
  float stirredWater(vec2 p) {
    float stroke = 0.0;
    for (int i = 0; i < ${TRAIL_N - 1}; i++) {
      vec4 a = uTrail[i], b = uTrail[i + 1];
      if (b.w < 0.0) break; // not laid down yet
      vec2 ab = b.xz - a.xz;
      float len2 = max(dot(ab, ab), 1e-6);
      float k = clamp(dot(p - a.xz, ab) / len2, 0.0, 1.0);
      float d = length(p - a.xz - ab * k);
      float age = uTime - mix(a.w, b.w, k);
      float width = 0.14 + 0.045 * age;
      float body = max(0.0, 1.0 - (d * d) / (width * width));
      stroke = max(stroke, sqrt(body) * 0.95 * exp(-age * 0.13));
    }
    stroke -= 0.3 * vnoise(vec3(p.x * 30.0, p.y * 2.5, 1.0)) * step(0.001, stroke);
    float dips = 0.0;
    for (int i = 0; i < ${WAKE_N}; i++) {
      float age = uTime - uWake[i].w;
      if (age < 0.0 || age > 5.0) continue;
      float r = distance(p, uWake[i].xz);
      dips += exp(-r * r / 0.02) * exp(-age * 1.1) * 1.1; // only this, freshly struck, reaches the hottest colour
      float ring = abs(r - 0.1 - age * 0.22);
      dips = max(dips, smoothstep(0.045, 0.015, ring) * 0.62 * (1.0 - age / 2.6));
    }
    return min(1.0, max(max(stroke, 0.0), dips)); // strongest wins: overlaps must not add up to amber
  }

  void main() {
    vec3 V = normalize(vView);
    vec3 L = normalize(uLightDir);
    // Normal: flat water plus small procedural ripples (perturb N.xz)
    vec3 N = normalize(vec3(0.0, 1.0, 0.0) + 0.06 * vec3(fbm(vWorld * 2.0 + uTime * 0.3) - 0.5, 0.0, fbm(vWorld * 2.0 - uTime * 0.25) - 0.5));
    float ndv = max(dot(N, V), 0.0);
    vec3 col;
    float graze = pow(max(1.0 - ndv, 1e-4), 1.4);
    col = uWater * (0.4 + 0.6 * bands(graze * 1.1, 4.0)); // calm: dark, a few flat tones to the horizon
    float path = bands(pow(max(dot(normalize(L + V), N), 0.0), 90.0) * 1.1, 3.0);
    col = mix(col, uMoon * 0.6, path * uMoonAmt * 0.6);
    float e = brushed(stirredWater(vWorld.xz), vec3(vWorld.xz * 9.0, 0.0));
    float glow = bands(e, 3.0);
    col = mix(col, excitationColour(e) * (0.25 + 0.95 * glow), smoothstep(0.0, 0.33, glow)); // opaque paint, not an additive haze
    gl_FragColor = vec4(paper(col, gl_FragCoord.xy, glow), 1.0);
    #include <fog_fragment>
  }
`

export function createWaterMaterial() {
  const wake = Array.from({ length: WAKE_N }, () => new Vector4(0, 0, 0, -100))
  const trail = Array.from({ length: TRAIL_N }, () => new Vector4(0, 0, 0, -100))
  return new ShaderMaterial({
    uniforms: UniformsUtils.merge([UniformsLib.fog, paletteUniforms(), { uWake: { value: wake }, uTrail: { value: trail } }]),
    vertexShader: WATER_VERT,
    fragmentShader: WATER_FRAG,
    fog: true,
    side: FrontSide,
  })
}

// ── Sky dome: a gradient the style owns (sky at the zenith, horizon below) ───
export function createSkyMaterial() {
  return new ShaderMaterial({
    uniforms: paletteUniforms(),
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        float b = floor(pow(h, 0.5) * 6.0 + 0.35 * vnoise(vDir * 5.0)) / 6.0; // flat painted strips
        vec3 c = mix(uHorizon, uSky * 0.55, clamp(b, 0.0, 1.0)) * (0.55 + 0.45 * uMoonAmt);
        // The halo as two flat discs around the moon: painted, not blurred
        float m = dot(normalize(vDir), normalize(uLightDir));
        c += uMoon * uMoonAmt * (0.05 * smoothstep(0.9945, 0.9950, m) + 0.10 * smoothstep(0.9975, 0.9979, m));
        gl_FragColor = vec4(paper(c, gl_FragCoord.xy, 0.0), 1.0);
      }
    `,
    side: DoubleSide,
    depthWrite: false,
  })
}

// ── Atmosphere / limb glow around the planet (additive Fresnel shell) ─────
export function createAtmosphereMaterial() {
  return new ShaderMaterial({
    uniforms: paletteUniforms(),
    vertexShader: SURFACE_VERT.replace('#include <fog_pars_vertex>', '').replace('#include <fog_vertex>', ''),
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      varying vec3 vN, vWorld, vView, vLocal;
      varying vec2 vUv;
      void main() {
        vec3 N = normalize(vN); vec3 V = normalize(vView);
        float ndv = max(dot(N, V), 0.0);
        float lit = 0.3 + 0.7 * max(dot(N, normalize(uLightDir)), 0.0);
        float rim = bands(pow(max(1.0 - ndv, 1e-4), 2.0) * 1.1, 2.0); // two painted rings
        vec3 col = mix(mix(uMid, uLit, uDay * 0.5), uMoon, 0.35) * rim * lit * (0.2 + 0.6 * uMoonAmt);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    side: FrontSide,
  })
}

// ── Particles (plankton / motes / stars): a Points shader ─────────────────
// Attributes: aSeed (0..1 per point), aExcite (per-point excitation written by JS).
// depthBias: world units to pull the point towards the camera for the depth test only.
// Points floating ON the water need it, or the water plane cuts their lower half off.
// star: drawn in the moon's colour, because stars are not bioluminescence.
export function createParticleMaterial(baseSize = 6, depthBias = 0, star = false) {
  return new ShaderMaterial({
    uniforms: UniformsUtils.merge([UniformsLib.fog, paletteUniforms(), { uSize: { value: baseSize }, uDepthBias: { value: depthBias }, uStar: { value: star ? 1 : 0 } }]),
    vertexShader: /* glsl */ `
      uniform float uTime, uSize, uDepthBias;
      attribute float aSeed, aExcite;
      varying float vSeed, vExcite;
      #include <fog_pars_vertex>
      void main() {
        vSeed = aSeed; vExcite = aExcite;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float twinkle = 0.7 + 0.3 * sin(uTime * (1.0 + aSeed * 2.0) + aSeed * 40.0);
        float s = uSize * twinkle * (1.0 + aExcite * 1.5);
        gl_PointSize = min(s * (16.0 / -mvPosition.z), 36.0); // perspective-scaled, capped so near motes stay motes
        gl_Position = projectionMatrix * mvPosition;
        if (uDepthBias > 0.0) {
          vec4 nearer = projectionMatrix * vec4(mvPosition.xy, min(mvPosition.z + uDepthBias, -0.1), 1.0);
          gl_Position.z = nearer.z / nearer.w * gl_Position.w;
        }
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      uniform float uStar;
      varying float vSeed, vExcite;
      #include <fog_pars_fragment>
      void main() {
        vec2 q = gl_PointCoord - 0.5;
        float d = length(q);
        if (d > 0.5) discard;
        // A dab in two strokes: a centre in the colour of how hard it was stirred, a cool ring
        // around it. Two brightness steps, so it fades by dropping a step, not by dimming.
        float e = min(vExcite, 1.0);
        float level = e < 0.05 ? 0.10 * step(0.6, vSeed) : (e < 0.4 ? 0.4 : 1.25);
        bool centre = d < 0.24;
        if (!centre && e < 0.4) discard; // calm plankton is a single small dot
        vec3 c = centre ? mix(excitationColour(e), uMoon, uStar) : uRamp[0] * 0.4;
        gl_FragColor = vec4(c * level, 1.0);
        #include <fog_fragment>
      }
    `,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    fog: true,
  })
}

// ── Tentacles and oral arms, painted (Velvet · disturbance) ───────────────
// The ribbon's vertex colour carries coordinates, not a colour: r = along (0 root … 1 tip),
// g = across (0 … 1). The shader uses them to send the bell's squeeze down the ribbon as a
// band of light and to cut the ribbon's strength into steps towards the tip.
export function createTentacleMaterial() {
  return new ShaderMaterial({
    uniforms: UniformsUtils.merge([UniformsLib.fog, paletteUniforms(), { uPulsePhase: { value: 0 } }]),
    vertexShader: /* glsl */ `
      attribute vec3 color;
      varying vec2 vAlong;
      #include <fog_pars_vertex>
      void main() {
        vAlong = color.rg;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      uniform float uPulsePhase;
      varying vec2 vAlong;
      #include <fog_pars_fragment>
      void main() {
        float f = vAlong.x;
        float e = max(0.0, sin(uPulsePhase - 1.6 - f * 3.0)) * (0.8 - 0.45 * f) * uAwake;
        float glow = bands(e, 3.0);
        vec3 col = mix(uMid * (vAlong.y < 0.5 ? 0.3 : 0.6), excitationColour(e) * (0.4 + 0.9 * glow), smoothstep(0.0, 0.3, glow));
        float alpha = mix(1.0 - floor(f * 4.0) / 5.0, 1.0, glow); // four steps towards the tip
        gl_FragColor = vec4(col, alpha);
        #include <fog_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    fog: true,
  })
}
