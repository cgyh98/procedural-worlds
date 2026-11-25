import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useControls } from 'leva'
import { Color, DoubleSide, FogExp2, Mesh, ShaderMaterial } from 'three'
import { useWorld } from '../../store/useWorld'
import { clock } from '../../clock/clock'
import { sea } from '../../systems/sea'
import { bayWaterY } from '../../systems/bayTerrain'
import { night } from '../../systems/night'
import { player } from '../../systems/player'
import { deepColor, surfaceColor } from './moonLight'

// ─────────────────────────────────────────────────────────────────────────────
// The sea surface seen from below, moved by the tide.
//
// HEIGHT: the bay's water level, mean + range × clock.tide (normalized heights, set in
// the Tides & flood fill step), turned into world y by the dive's vertical scale
// (systems/bayTerrain.ts). So you swim in exactly the water the flood fill flooded, and
// it rises and falls with the tide (bigger swings at new and full moon).
//
// LOOK: SNELL'S WINDOW. Light bends when it crosses from air into water. Looking up
// from below, the whole sky above the sea is squeezed into a circle right overhead,
// about 97° wide (48.6° from vertical, the "critical angle", where sin θ = 1 / 1.33).
// Outside that circle, the surface acts as a mirror ("total internal reflection") and
// shows the dark water below. So: a bright disc of moonlit sky straight up, a dark
// silvery ceiling all around. Ripples tilt the surface a little, so the edge of the
// window wobbles and glints.
// ─────────────────────────────────────────────────────────────────────────────

const SIZE = 160 // the sheet follows the player, so it only needs to reach the fog
const CRITICAL_COS = Math.cos((48.6 * Math.PI) / 180) // ≈ 0.66

const tmpSurface = new Color()
const tmpDeep = new Color()
const MOONLIT_SKY = new Color(0.75, 0.85, 1)

export function SeaSurface() {
  const tide = useControls('Tide (sea surface)', {
    ripples: {
      value: 1, min: 0, max: 3, step: 0.05,
      hint: 'How rough the surface is. Ripples tilt the water, so the edge of Snell\'s window (the bright disc of sky overhead) wobbles and glints.',
    },
  })

  const { scene, camera } = useThree()
  const meshRef = useRef<Mesh>(null)

  const material = useMemo(
    () =>
      new ShaderMaterial({
        side: DoubleSide,
        transparent: true, // see-through from above (the descent), opaque from below
        uniforms: {
          uTime: { value: 0 },
          uSky: { value: new Color() },
          uMirror: { value: new Color() },
          uFogColor: { value: new Color() },
          uFogDensity: { value: 0 },
          uMoon: { value: 0 },
          uRipples: { value: 1 },
          uCriticalCos: { value: CRITICAL_COS },
          uAbove: { value: 0 }, // 1 when the camera is above the water (the descent)
        },
        vertexShader: /* glsl */ `
          varying vec3 vWorld;
          void main() {
            vec4 world = modelMatrix * vec4(position, 1.0);
            vWorld = world.xyz;
            gl_Position = projectionMatrix * viewMatrix * world;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime, uFogDensity, uMoon, uRipples, uCriticalCos, uAbove;
          uniform vec3 uSky, uMirror, uFogColor;
          varying vec3 vWorld;

          // Ripples: the slope of a few crossing sine waves. Their derivatives tilt the
          // surface normal (a normal map made of maths instead of a texture).
          vec2 rippleSlope(vec2 p, float t) {
            vec2 s = vec2(0.0);
            s += 0.50 * cos(dot(p, vec2( 0.9,  0.4)) * 1.3 + t * 1.1) * vec2( 0.9,  0.4);
            s += 0.35 * cos(dot(p, vec2(-0.5,  0.8)) * 2.1 + t * 1.7) * vec2(-0.5,  0.8);
            s += 0.20 * cos(dot(p, vec2( 0.2, -1.0)) * 3.7 + t * 2.3) * vec2( 0.2, -1.0);
            return s;
          }

          void main() {
            vec3 toPixel = vWorld - cameraPosition;
            float dist = length(toPixel);
            vec3 view = toPixel / dist;

            // Surface normal pointing DOWN into the water (we look at it from below),
            // tilted by the ripples
            vec2 slope = rippleSlope(vWorld.xz, uTime) * 0.12 * uRipples;
            vec3 n = normalize(vec3(slope.x, -1.0, slope.y));

            // cos of the angle between our view ray and the (rippled) vertical
            float c = dot(view, -n);

            // Inside the critical angle: the sky shows through (Snell's window).
            // Outside: total internal reflection, the surface mirrors the dark water.
            float window = smoothstep(uCriticalCos - 0.04, uCriticalCos + 0.04, c);
            vec3 col = mix(uMirror, uSky, window);

            // The mirror isn't flat: ripple faces tilted towards us reflect light from
            // brighter water, so the ceiling shimmers in moving bands. (This is what you
            // see from the follow camera, which looks at the surface at a shallow angle.)
            float facing = dot(slope, normalize(view.xz + 1e-4)) / (length(slope) + 1e-4);
            float sheen = smoothstep(0.2, 1.0, facing) * min(length(slope) * 10.0, 1.0);
            col = mix(col, uSky * 0.8, sheen * 0.5 * (1.0 - window));

            // The window's rim is the brightest part (light grazing in at the edge)
            float rim = exp(-pow((c - uCriticalCos) / 0.03, 2.0));
            col += uSky * rim * 0.6;

            // Moon glints on ripple crests, only inside the window
            float crest = pow(max(0.0, 0.5 + 0.5 * sin(dot(vWorld.xz, vec2(2.3, 1.7)) + uTime * 2.0 + slope.x * 20.0)), 12.0);
            col += vec3(0.85, 0.95, 1.0) * crest * window * uMoon * uMoon * 0.8;

            // SEEN FROM ABOVE (the descent): dark night water, a little see-through so the
            // glowing lagoons and the shallow seafloor show, with moon glints and a
            // brighter rim at grazing angles (Fresnel: water reflects more the flatter you look).
            float alpha = 1.0;
            if (uAbove > 0.5) {
              float fresnel = pow(1.0 - abs(view.y), 3.0);
              // glints only where the ripples line up (two crest patterns multiplied), not in stripes
              float crest2 = pow(max(0.0, 0.5 + 0.5 * sin(dot(vWorld.xz, vec2(-1.3, 2.9)) + uTime * 1.6 + slope.y * 20.0)), 10.0);
              col = mix(uMirror * 0.6, uSky, fresnel * 0.6) + vec3(0.85, 0.95, 1.0) * crest * crest2 * uMoon * 0.8;
              alpha = 0.45 + 0.4 * fresnel;
            }

            // Fog, done by hand (same formula as three.js FogExp2): far water melts away
            float fog = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
            col = mix(col, uFogColor, fog);

            gl_FragColor = vec4(col, alpha);
            #include <colorspace_fragment>
          }
        `,
      }),
    [],
  )
  useEffect(() => () => material.dispose(), [material])

  // No surface outside the dive: give the cap back when this unmounts
  useEffect(() => () => void (sea.surfaceY = Infinity), [])

  useFrame(({ clock: frameClock }) => {
    const mesh = meshRef.current
    if (!mesh) return
    // The bay's water level (Tides & flood fill step), moved by the clock's tide
    sea.surfaceY = bayWaterY(clock.tide)
    mesh.position.set(player.position.x, sea.surfaceY, player.position.z)

    const moon = useWorld.getState().moonPhase
    const water = 0.3 + 0.7 * night.light // same dimming as the dome (Atmosphere.tsx)
    surfaceColor(moon, tmpSurface).multiplyScalar(water)
    deepColor(moon, tmpDeep).multiplyScalar(water)

    const m = mesh.material as ShaderMaterial
    // Above the water: don't write depth, so what's under the surface still draws
    const above = camera.position.y > sea.surfaceY
    m.uniforms.uAbove.value = above ? 1 : 0
    m.depthWrite = !above
    m.uniforms.uTime.value = frameClock.elapsedTime
    // The window: the surface colour, lifted towards white by the moon (the sky is lit)
    m.uniforms.uSky.value.copy(tmpSurface).multiplyScalar(1.4).lerp(MOONLIT_SKY, 0.25 * moon * night.light)
    // The mirror: the deep water reflected, a touch lighter than the deep itself
    m.uniforms.uMirror.value.copy(tmpDeep).lerp(tmpSurface, 0.25)
    m.uniforms.uMoon.value = moon
    m.uniforms.uRipples.value = tide.ripples
    if (scene.fog instanceof FogExp2) {
      m.uniforms.uFogColor.value.copy(scene.fog.color)
      m.uniforms.uFogDensity.value = scene.fog.density
    }
  })

  return (
    // Face down (rotation +90° about x). Opaque: it hides anything above the water (god-ray tops)
    <mesh ref={meshRef} material={material} rotation={[Math.PI / 2, 0, 0]} renderOrder={1} frustumCulled={false}>
      <planeGeometry args={[SIZE, SIZE]} />
    </mesh>
  )
}
