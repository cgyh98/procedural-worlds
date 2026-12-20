import { Color } from 'three'
import { JELLY_RADIUS } from '../../hero/JellyfishBody'

// ─────────────────────────────────────────────────────────────────────────────
// The paint rules: what each kind of material looks like in the painted night.
//
// Each rule is GLSL that runs at the very end of a material's own shader, when
// `gl_FragColor` already holds the atlas's own colour (kept as `vpLive`). So the
// geometry, the simulations and the motion are all the modules' own; only the last
// step, the colour, is painted. Which rule a material gets is decided by its module
// (paint.ts → usePaint('rule')). Two sets, because the two halves of the world differ:
//
//   ABOVE the water (moon, bay, surface): start from the live pixel and add only what
//     painting does better: edges drawn per pixel (coasts, contour lines), light in
//     soft steps, glow gathered where the science says (shelves at night, lagoons, the wake).
//   BELOW the water: velvet's colours replace the live ones, with light that behaves
//     like light: soft points, dark water (contrast is what makes a small light visible).
//
// Amber keeps one meaning: YOU disturbed this. Glow that happens on its own (coasts,
// lagoons) is capped at COOL, so it runs from turquoise to pale and stops there.
// Look chosen in the Style lab on 2026-12-18 (vault/claude/blend-live-and-velvet.md).
// ─────────────────────────────────────────────────────────────────────────────

export type Rule = 'planet' | 'moon' | 'body' | 'contours' | 'sediment' | 'bay' | 'water' | 'waterMap' | 'nightSky' | 'hull' | 'cave' | 'glow' | 'web' | 'dab' | 'bell' | 'ribbon' | 'dome' | 'ray' | 'bubble'

/** Rules that draw DATA (heights, regions, excitation): in debug view they step aside */
export const DATA_RULES: Rule[] = ['planet', 'body', 'contours', 'sediment', 'cave', 'bay', 'glow', 'dab', 'web']

const LUM = 'dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722))'

/** A hex colour as a GLSL vec3, in linear light (what shaders calculate in). */
const c = (hex: string) => {
  const k = new Color(hex)
  return `vec3(${[k.r, k.g, k.b].map((v) => v.toFixed(5)).join(', ')})`
}

// Same paper grain as velvet, at a third of the strength: the live site is smoother
// Same paper grain as velvet, at a third of the strength: the live site is smoother
const GRAIN = `(1.0 + 0.2 * (vpHash(vec3(floor(gl_FragCoord.xy / 1.5), floor(vpTime * 6.0) * 17.0)) - 0.5))`
const NORMALS = `
    vec3 wn = inverseTransformDirection(normal, viewMatrix);
    float ndl = dot(wn, vpLight), ndv = max(dot(normal, normalize(vViewPosition)), 0.0);`
// Half smooth, half stepped: you see planes of light, but no hard poster edges
const steps = (x: string, n: number) => `mix(clamp(${x}, 0.0, 1.0), vpBands(${x}, ${n}.0), 0.6)`

const COOL = '0.5'


/** The jellyfish's own colours, as a smooth ramp over `e`: turquoise → pale → coral → amber */
const JELLY_HEAT = `mix(mix(mix(vpRamp[0], vpRamp[1], smoothstep(0.15, 0.4, e)), vec3(1.0, 0.34, 0.30), smoothstep(0.42, 0.68, e)), vpRamp[3], smoothstep(0.72, 0.95, e))`

export const ABOVE: Partial<Record<Rule, string>> = {
  // Earth colours and the day/night edge from the live site; drawn coasts and glowing shelves from velvet
  planet: `${NORMALS}
    float h = vpD + (vpNoise(vpLocal * 2.6) - 0.5) * 0.12 + (vpNoise(vpLocal * 7.0) - 0.5) * 0.05;
    float land = smoothstep(-0.008, 0.008, h), day = ${steps('max(ndl, 0.0)', 4)}, night = smoothstep(0.12, -0.18, ndl);
    vec3 sea = mix(${c('#2a78b8')}, ${c('#06103a')}, ${steps('-h * 1.1', 4)});
    vec3 ground = mix(${c('#2a8f7e')}, ${c('#a5dcc0')}, ${steps('h * 1.5', 3)});
    vec3 col = mix(sea, ground, land) * (day * 0.8 + 0.035);
    col += ${c('#bfe6e0')} * smoothstep(0.035, 0.0, abs(h + 0.012)) * day * 0.28; // surf
    // Shallow water glows on the night side, most where the moon pulls the tide up
    float pull = dot(normalize(vpWorld), normalize(vpMoonDir));
    float e = vpBrushed(smoothstep(-0.3, -0.02, h) * (1.0 - land) * (0.36 + 0.5 * pull * pull) * night, vpLocal * 2.6);
    float specks = 0.55 + 0.9 * smoothstep(0.45, 0.8, vpNoise(vpLocal * 34.0)); // a crowd of small lights, not a ribbon
    col += vpHeat(min(e, ${COOL})) * smoothstep(0.05, 0.8, e) * specks * 1.15;
    col += ${c('#4f8fe0')} * pow(max(1.0 - ndv, 1e-4), 3.0) * (0.05 + 0.5 * day); // a thin band of air
    gl_FragColor.rgb = col * ${GRAIN};`,
  moon: `${NORMALS}
    float seas = smoothstep(0.42, 0.6, vpNoise(vpLocal * 1.7) * 0.7 + vpNoise(vpLocal * 4.0) * 0.3);
    gl_FragColor.rgb = (vpLive * (0.7 + 0.5 * ${steps('max(ndl, 0.0)', 4)}) + vpMoonShade * 0.5) * mix(1.0, 0.72, seas) * ${GRAIN};`,
  // Islands by night: the live sea-green, broken into moonlit planes
  body: `${NORMALS}
    float plane = ${steps('0.5 * wn.y + 0.35 * max(ndl, 0.0) + 0.22 * vpNoise(vpWorld * 0.8)', 4)};
    vec3 col = vpLive * (0.3 + 0.85 * plane) + mix(${c('#0a1c3c')}, ${c('#1c4a5c')}, plane) * 0.12;
    col += ${c('#8fb4ff')} * vpBands(pow(max(1.0 - ndv, 1e-4), 2.5), 3.0) * 0.07 * (0.3 + 0.7 * max(wn.y, 0.0));
    float e = vpStir(vpWorld, 1.6); // the shore catches the light you make
    col += vpRamp[0] * e * e * 0.035;
    gl_FragColor.rgb = col * ${GRAIN};`,
  contours: `${NORMALS}
    float h = vpLocal.y * 0.5 + 0.5 + (vpNoise(vpWorld * 1.2) - 0.5) * 0.03;
    vec3 col = vpLive * 1.15 + mix(${c('#081a4a')}, ${c('#3f7fc0')}, ${steps('h', 6)}) * (0.12 + 0.5 * ${steps('max(ndl, 0.0)', 4)});
    float k = h * 16.0, line = 1.0 - smoothstep(0.5, 1.5, abs(fract(k - 0.5) - 0.5) / max(fwidth(k), 1e-4));
    float major = step(abs(mod(floor(k + 0.5), 4.0)), 0.5);
    col = mix(col, mix(${c('#4f8fd0')}, ${c('#f2dca0')}, major), line * (0.22 + 0.4 * major));
    gl_FragColor.rgb = col * ${GRAIN};`,
  sediment: `${NORMALS}
    float moved = vpLocal.y - vpD + (vpNoise(vpWorld * 5.0) - 0.5) * 0.012, lit = ${steps('max(ndl, 0.0)', 4)};
    float dropped = ${steps('smoothstep(0.004, 0.075, moved)', 3)}, carved = ${steps('smoothstep(0.006, 0.09, -moved)', 3)};
    vec3 col = vpLive * 1.1 + mix(${c('#081a4a')}, ${c('#2f62a8')}, lit) * 0.4;
    col = mix(col * (1.0 - 0.7 * carved), ${c('#c9a878')} * (0.08 + 0.45 * lit), dropped * 0.75 * smoothstep(3.0, 7.0, 20.0 - max(abs(vpLocal.x), abs(vpLocal.z)))); // not on the map's falling edge
    gl_FragColor.rgb = col * ${GRAIN};`,
  // The bay from above: the live islands and blue sea; shallows as steps, enclosed water glowing
  bay: `${NORMALS}
    float depthHere = vpLevel - vpWorld.y, under = step(0.0, depthHere) * step(-90.0, vpLevel), lit = ${steps('max(ndl, 0.0)', 4)};
    vec3 col = vpLive * (0.45 + 2.1 * lit) + mix(${c('#0a1440')}, ${c('#1f7a6c')}, lit) * 0.16 * (1.0 - under);
    col += ${c('#2f9fb0')} * ${steps('exp(-max(depthHere, 0.0) * 1.6)', 4)} * 0.55 * under;
    float shore = smoothstep(0.07, 0.0, abs(depthHere)) * step(-90.0, vpLevel);
    col += ${c('#bfe6e0')} * shore * 0.18;
    // the plate paints enclosed water #7ff0c0: that is where plankton stay trapped
    float lagoon = (1.0 - smoothstep(0.12, 0.36, distance(vColor.rgb, vec3(0.212, 0.871, 0.527)))) * under;
    float e = vpBrushed(lagoon * (0.46 + 0.26 * smoothstep(0.0, 0.5, depthHere) + 0.05 * sin(vpTime * 2.0)), vpWorld * 2.5);
    col = mix(col, mix(vpRamp[0], vpRamp[1], 0.6 * smoothstep(0.5, 0.75, e)) * 6.5 * smoothstep(0.0, 0.6, e), smoothstep(0.1, 0.35, e)); // strong: it is seen through the water
    gl_FragColor.rgb = col * ${GRAIN};`,
  // The bay's water, seen from above like a map: 'water' without the wake. Nobody paddles here, and
  // the wake is the costly part (24 loop steps + noise for EVERY water pixel), so leaving it out
  // changes nothing you can see but keeps the bay at full frame rate
  waterMap: `
    gl_FragColor.rgb = vpLive * 0.5 * ${GRAIN};`,
  // Live ripples and moon path. The wake is brushed light, broken up so it reads as plankton, not paint
  water: `
    float graze = ${steps('pow(max(1.0 - max(dot(-V, N), 0.0), 1e-4), 1.4)', 5)};
    vec3 paint = vpLive * (0.5 + 0.6 * graze);
    vec2 w = vWorld.xz;
    float e = vpWake(w) * 0.74;
    e *= 0.45 + 0.75 * vpNoise(vec3(w * 7.0, vpTime * 0.4)) * (0.6 + 0.8 * vpNoise(vec3(w * 26.0, 3.0)));
    float spark = smoothstep(0.72, 0.9, vpNoise(vec3(w * 42.0, vpTime * 0.7))) * smoothstep(0.1, 0.5, e);
    paint = mix(paint, vpHeat(e) * (0.2 + 0.9 * e), smoothstep(0.08, 0.7, e) * 0.8) + vpHeat(min(e + 0.25, 1.0)) * spark * 1.6;
    gl_FragColor = vec4(paint * ${GRAIN}, max(gl_FragColor.a, smoothstep(0.05, 0.5, e)));`,
  // The live sky is hazy near the moon, which greys out everything in front: deeper blue, soft strips
  nightSky: `
    float h = clamp(vDir.y, 0.0, 1.0), m = max(dot(normalize(vDir), uMoon), 0.0);
    float strip = pow(h, 0.5) + 0.05 * (vpNoise(vDir * 5.0) - 0.5);
    vec3 paint = mix(${c('#1c3f7c')}, ${c('#040820')}, ${steps('strip', 7)});
    paint += vec3(0.03, 0.06, 0.15) * ${steps('pow(m, 7.0)', 6)};
    gl_FragColor.rgb = paint * ${GRAIN};`,
  // The kayak, drawn like the painted jellyfish: colour in soft fields, a glowing rim where the
  // form turns away, a line of light along it, a bright heart, and a pulse that travels with
  // each paddle stroke (from the paddler's chest out along the paddle and the gunwale).
  hull: `
    vec3 bellC = vec3(0.5, 1.2, 2.4), coreC = vec3(2.2, 2.6, 2.8), rootC = vec3(0.5, 1.8, 1.6), tipC = vec3(0.02, 0.15, 0.4);
    float ndlS = dot(normalize(vN), L) * 0.5 + 0.5; // smooth normal: painted planes, not grain
    float lit = mix(ndlS, vpBands(ndlS, 3.0), 0.6);
    float rim = pow(max(1.0 - max(dot(normalize(vN), V), 0.0), 1e-4), 2.5);
    float d = distance(vWorld, uHeart);
    // The hull: navy fields that lift where the moon catches them, with the live wet sheen
    // (linear light: the live navy #0f1a3a is about (0.005, 0.01, 0.04) here)
    vec3 hullC = mix(vec3(0.004, 0.008, 0.03), vec3(0.03, 0.06, 0.17), lit) * (0.5 + 0.5 * uExposure);
    // The sheen from the smooth normal (no plank bumps) and in two steps: one painted highlight, not glitter
    float sheen = vpBands(pow(max(dot(normalize(vN), H), 0.0), 160.0) * (0.3 + 0.7 * F) * 1.6, 2.0);
    hullC += uMoon * sheen * 0.3 * uExposure;
    float along = clamp(0.5 - vLocal.z / 0.96, 0.0, 1.0); // 1 at the bow, 0 at the stern
    hullC += mix(tipC, rootC, 0.35 + 0.65 * along) * edge * (0.6 + 1.4 * uExcite); // the gunwale, a line of light
    hullC += uAccent * bow * (1.8 + 0.6 * sin(uTime * 2.4)); // the bow light (the one warm note, a lamp)
    // The paddler and paddle: translucent electric-blue shells, like the live paddler and the jellyfish's bell
    vec3 figC = bellC * (0.08 + 0.14 * lit) + bellC * rim * 0.55 + coreC * exp(-d * d / 0.0005) * 0.8;
    vec3 paint = mix(hullC, figC, uPart);
    // The stroke: the jellyfish's travelling pulse, in the same colours as the glow it stirs
    float x = (uStrokeAge * 0.9 - d) / 0.11;
    float e = exp(-x * x) * exp(-uStrokeAge * 1.4) * clamp(uExcite * 2.0, 0.0, 1.0);
    paint += vpHeat(0.3 + 0.7 * e) * 1.5 * e * 0.6 * max(edge * (1.0 - uPart), uPart); // on the lines and the figure, not the deck
    gl_FragColor.rgb = paint;`,
}

export const BELOW: Partial<Record<Rule, string>> = {
  body: `
    vec3 wn = inverseTransformDirection(normal, viewMatrix);
    float ndl = max(dot(wn, vpLight), 0.0), ndv = max(dot(normal, normalize(vViewPosition)), 0.0);
    float tone = (dot(diffuseColor.rgb, vec3(0.2, 0.5, 0.3)) - 0.12) * 0.8; // lighter materials sit a little higher in the tones
    float e = vpBrushed(vpStir(vpWorld, vpOpaque > 0.9 ? 0.8 : 2.2) * (vpOpaque > 0.9 ? 0.5 : 0.8), vpWorld * 3.0), glow = vpBands(e, 3.0);
    vec3 col = vpBody(ndl, tone + (vpNoise(vpWorld * 1.6) - 0.5) * 0.14 * vpRest, e);
    col += vpHeat(e) * 0.22 * glow + vpRim(ndv, wn.y) * 0.35 * (1.0 - glow);
    gl_FragColor.rgb = vpPaper(col, glow);`,
  // Caves = what a heightmap can't hold: everything under a roof is lit by the life inside
  cave: `
    vec3 wn = inverseTransformDirection(normal, viewMatrix);
    float ndl = max(dot(wn, vpLight), 0.0), ndv = max(dot(normal, normalize(vViewPosition)), 0.0);
    float inside = smoothstep(0.5, 3.0, vpD);
    float top = step(0.5, wn.y);
    float tone = vpHash(floor(vpWorld * 2.0 + 0.01)) * 0.2;
    vec3 col = mix(vpShadow * 0.9, vpMid * 0.75, 0.25 + 0.3 * step(0.4, ndl) + tone);
    col = mix(col, vpMid * 1.15, top * (0.55 + tone));
    col *= smoothstep(-1.0, 7.0, vpLocal.y) * 0.8 + 0.2; // the block sinks into the dark
    float e = vpBrushed(inside * (0.28 + 0.48 * vpNoise(vpWorld * 0.9 + vec3(0.0, vpTime * 0.15, 0.0))), vpWorld * 2.0), glow = vpBands(e, 3.0);
    col = mix(col, vpHeat(e) * (0.3 + 0.8 * glow), smoothstep(0.1, 0.3, e) * inside);
    gl_FragColor.rgb = vpPaper(col, glow);`,
  // Reefs and routes stay cool (amber is for the strongest disturbance); warm things, like the bow light, stay warm
  glow: `float e = gl_FragColor.r > gl_FragColor.g * 1.2 ? 0.9 : clamp(${LUM} * 0.3, 0.0, 0.54);
    gl_FragColor.rgb = e < 0.02 ? mix(vpShadow, vpMid, e * 50.0) : mix(vpMid, vpGlow(e), smoothstep(0.02, 0.12, e)) * 1.9;`,
  web: `float k = vpBands(clamp(${LUM} * gl_FragColor.a * 5.0, 0.0, 1.0), 3.0);
    gl_FragColor = vec4(mix(vpLit, vpMoon, k * 0.7) * k * vpWeb, 1.0);`,
  dab: `
    float d = length(gl_PointCoord - 0.5) / vpMoteSize;
    // 1 - exp(-x) rises fast, then flattens: faint plankton show, only the strongest reach amber
    float e = 1.0 - exp(-dot(vpTint, vec3(0.2126, 0.7152, 0.0722)) * vpGain);
    if (vpAlways > 0.5) e = min(e, 0.5);
    float halo = exp(-d * d * 14.0), core = exp(-d * d * 80.0);
    vec3 hue = mix(vpRamp[0], vpHeat(e), smoothstep(0.1, 0.4, e));
    gl_FragColor.rgb = (hue * halo * (0.28 + 2.4 * e) + mix(hue, vec3(1.0), 0.35) * core * (0.3 + 6.4 * e)) * smoothstep(0.0, 0.06, e) * vpMoteGlow;`,
  bell: `
    float lat = clamp(vBodyPos.y / ${JELLY_RADIUS.toFixed(3)}, 0.0, 1.0);
    // The squeeze: a wave of heat that starts at the crown and runs down to the rim. The 2.6 packs
    // the wave tighter than the bell is tall, so several colours are on the body at the same time
    float wave = max(0.0, sin(vpPulse - (1.0 - lat) * 2.6));
    float e = wave * (0.8 + 0.2 * smoothstep(0.6, 0.0, lat)) + (vpNoise(vBodyPos * 16.0) - 0.5) * 0.1 * wave;
    float around = atan(vBodyPos.z, vBodyPos.x) / 6.2831853;
    float spoke = abs(fract(around * 8.0 + 0.5) - 0.5) * 2.0;
    float facing = max(dot(n, v), 0.0);
    // Resting light: violet rim, deep sea-green body. Kept well BELOW 1, because past that every
    // colour turns white on screen and the bands could no longer be told apart
    vec3 paint = mix(vpLit * 0.8, vpRamp[0] * 0.36, smoothstep(0.0, 0.7, lat)) * (0.55 + 0.45 * facing);
    paint = mix(paint, ${JELLY_HEAT} * (0.7 + 0.4 * e), smoothstep(0.08, 0.45, e));
    paint += ${JELLY_HEAT} * smoothstep(0.16, 0.06, spoke) * (1.0 - smoothstep(0.7, 0.85, lat)) * (0.25 + 0.25 * e);
    paint += vpRamp[0] * pow(max(1.0 - facing, 1e-4), 2.5) * 0.8;
    gl_FragColor = vec4(vpPaper(paint, 1.0), 1.0);`,
  // The same wave carries on down the tentacles, a moment later
  ribbon: `
    float f = smoothstep(0.1, 0.5, vColor.r);
    float e = max(0.0, sin(vpPulse - 2.6 - f * 3.0)) * (1.0 - 0.35 * f);
    vec3 calm = mix(vpRamp[0] * 0.4, vpLit * 0.9, smoothstep(0.0, 0.6, f));
    gl_FragColor.rgb = mix(calm, ${JELLY_HEAT} * (0.7 + 0.4 * e), smoothstep(0.08, 0.45, e));
    gl_FragColor.a = mix(1.0 - 0.75 * f, 1.0, e * 0.7);`,
  // The live dive's vertical light, in velvet's blues
  dome: `
    gl_FragColor.rgb = vpPaper(mix(vpSky * 0.7, vpHorizon * 1.9, up * up), 0.0);`,
  ray: `gl_FragColor.rgb = mix(vpLit, vpRamp[0], 0.3) * clamp(${LUM} * 9.0, 0.0, 1.0) * 0.16;`,
  bubble: `gl_FragColor.rgb = mix(vpMid, vpRamp[1], smoothstep(0.2, 0.8, ${LUM})) * 0.8; gl_FragColor.a *= 0.4;`,
}
// Above, plankton are the same soft points as below
ABOVE.dab = BELOW.dab
