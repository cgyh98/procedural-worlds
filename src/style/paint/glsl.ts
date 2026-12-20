// ─────────────────────────────────────────────────────────────────────────────
// The painted night: GLSL shared by every painted material (see paint.ts).
//
// These functions are spliced into the atlas's own shaders, so every name starts
// with `vp` (velvet paint) and can't clash with the shader it is added to.
//   vpBands   light in a few soft steps (planes of light, like paint)
//   vpHeat    one colour rule for all glow: turquoise → pale → amber = how hard it was stirred
//   vpBody    a surface lifted through three painted tones by moonlight and disturbance
//   vpStir    the player's recent path: what it passed stays lit for a while
//   vpWake    the kayak's wake as a brush stroke, plus a ring at each paddle dip
// ─────────────────────────────────────────────────────────────────────────────

export const TRAIL_N = 14
export const DIP_N = 10

export const PAINT_GLSL = /* glsl */ `
  uniform vec3 vpSky, vpHorizon, vpWater, vpShadow, vpMid, vpLit, vpMoon, vpMoonShade, vpRamp[4], vpLight, vpMoonDir;
  uniform float vpTime, vpRest, vpMoonAmt, vpPulse, vpWeb, vpOpaque, vpGain, vpDebug, vpLevel, vpMoteSize, vpMoteGlow;
  uniform vec4 vpTrail[${TRAIL_N}], vpDip[${DIP_N}]; // xyz + birth time

  float vpHash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float vpNoise(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(vpHash(i), vpHash(i + vec3(1,0,0)), f.x), mix(vpHash(i + vec3(0,1,0)), vpHash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(vpHash(i + vec3(0,0,1)), vpHash(i + vec3(1,0,1)), f.x), mix(vpHash(i + vec3(0,1,1)), vpHash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float vpBands(float x, float n) {
    float s = clamp(x, 0.0, 1.0) * n, f = floor(s);
    return min((f + smoothstep(0.86, 1.0, s - f)) / n, 1.0);
  }
  // One colour rule for all glow: the hue says how hard it was stirred
  vec3 vpHeat(float e) {
    vec3 c = mix(vpRamp[0], vpRamp[1], smoothstep(0.34, 0.42, e));
    c = mix(c, vpRamp[2], smoothstep(0.56, 0.64, e));
    return mix(c, vpRamp[3], smoothstep(0.82, 0.88, e));
  }
  float vpBrushed(float e, vec3 p) { return max(0.0, e + (vpNoise(p) - 0.5) * 0.22 * smoothstep(0.0, 0.25, e)); }
  vec3 vpPaper(vec3 col, float glow) {
    float g = vpHash(vec3(floor(gl_FragCoord.xy / 1.5), floor(vpTime * 6.0) * 17.0)) - 0.5;
    return col * (1.0 + g * 0.63 * (1.0 - smoothstep(0.0, 0.5, glow)));
  }
  // A surface lifted through its three painted tones by moonlight (rest) and disturbance (e)
  vec3 vpBody(float ndl, float tone, float e) {
    float s = vpBands(ndl * vpRest + tone + e * 0.9, 3.0);
    vec3 calm = vpShadow * mix(0.45, 0.9, smoothstep(0.36, 0.42, ndl));
    return s < 0.5 ? mix(calm, vpMid, s * 2.0) : mix(vpMid, vpLit, s * 2.0 - 1.0);
  }
  vec3 vpRim(float ndv, float up) {
    return mix(vpLit, vpMoon, 0.5) * vpBands(pow(max(1.0 - ndv, 1e-4), 2.2) * 1.15, 2.0) * (0.35 + 0.65 * max(up, 0.0)) * vpMoonAmt * 0.6;
  }
  vec3 vpGlow(float e) { return vpHeat(e) * (0.3 + 1.05 * vpBands(e, 3.0)); }
  // The player's recent path, remembered: what it passed stays lit for a while
  float vpStir(vec3 p, float radius) {
    float e = 0.0;
    for (int i = 0; i < ${TRAIL_N}; i++) {
      float age = vpTime - vpTrail[i].w;
      if (age < 0.0 || age > 9.0) continue;
      float d = distance(p, vpTrail[i].xyz) / radius;
      e = max(e, exp(-d * d) * exp(-age * 0.3));
    }
    return e;
  }
  // The kayak's wake as one dry-brush stroke, plus a ring at each paddle dip
  float vpWake(vec2 p) {
    float stroke = 0.0;
    for (int i = 0; i < ${TRAIL_N - 1}; i++) {
      vec4 a = vpTrail[i], b = vpTrail[i + 1];
      if (b.w < 0.0) break;
      vec2 ab = b.xz - a.xz;
      float k = clamp(dot(p - a.xz, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
      float d = length(p - a.xz - ab * k), age = vpTime - mix(a.w, b.w, k), w = 0.14 + 0.045 * age;
      stroke = max(stroke, sqrt(max(0.0, 1.0 - d * d / (w * w))) * 0.95 * exp(-age * 0.13));
    }
    stroke -= 0.3 * vpNoise(vec3(p.x * 30.0, p.y * 2.5, 1.0)) * step(0.001, stroke);
    float dips = 0.0;
    for (int i = 0; i < ${DIP_N}; i++) {
      float age = vpTime - vpDip[i].w;
      if (age < 0.0 || age > 5.0) continue;
      float r = distance(p, vpDip[i].xz);
      dips = max(dips, exp(-r * r / 0.02) * exp(-age * 1.1) * 1.1);
      dips = max(dips, smoothstep(0.045, 0.015, abs(r - 0.1 - age * 0.22)) * 0.62 * (1.0 - age / 2.6));
    }
    return min(1.0, max(max(stroke, 0.0), dips));
  }
`
