import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useControls } from 'leva'
import { BackSide, Color, FogExp2, Mesh, ShaderMaterial } from 'three'
import { useWorld } from '../../store/useWorld'
import { deepColor, surfaceColor } from './moonLight'
import { GodRays } from './GodRays'
import { Bubbles } from './Bubbles'
import { RevealLight } from './RevealLight'
import { useClock } from '../../clock/useClock'
import { night } from '../../systems/night'
import { caves } from '../../systems/caves'
import { usePaintMaterial } from '../../style/paint/paint'
import { sea } from '../../systems/sea'

// ─────────────────────────────────────────────────────────────────────────────
// The painted ocean around the dive: a gradient sky-dome under water, fog that takes
// the same colour, god rays and bubbles, all driven by the moon phase.
//
// GRADIENT DOME: a big sphere that follows the camera, seen from inside. Its shader
// colours each pixel by the direction you look: up → the surface colour, down → the
// deep colour. That's the "vertical gradient": bright near the surface, dark below.
//
// FOG: distant things should melt into the water's colour, so each frame the fog takes
// the dome's colour at the horizon. (The shell owns the fog density slider.)
// ─────────────────────────────────────────────────────────────────────────────

const tmpSurface = new Color()
const tmpDeep = new Color()

export function Atmosphere() {
  // Read once (no subscription): play mode writes the moon phase every frame, and a
  // subscription would re-render this component each time.
  const moonPhase = useWorld.getState().moonPhase
  const setMoonPhase = useWorld((s) => s.setMoonPhase)
  // In clock mode the timeline's clock owns the phase: the slider only shows it.
  const clockMode = useClock((s) => s.mode) === 'clock'
  const [controls, setPanel] = useControls('Moon & atmosphere', () => ({
    moon: {
      label: 'moon phase',
      value: moonPhase, min: 0, max: 1, step: 0.01,
      disabled: clockMode,
      hint: '0 = new moon, 1 = full moon. New moon: dark water, the glow you make is what you see. Full moon: the water lights up turquoise, god rays appear, and the bioluminescence gets washed out (as in real bays). Driven by the clock (timeline); switch the timeline to manual to drag it.',
      // fromPanel: only a drag on the slider sets the phase, not our own display updates
      onChange: (v: number, _path: string, ctx: { fromPanel: boolean }) => {
        if (ctx.fromPanel) setMoonPhase(v)
      },
    },
    darkness: {
      value: 0.85, min: 0, max: 1, step: 0.01,
      hint: 'How dark the night is without the moon. Everything that is lit or glowing on its own (seafloor, caustics, calm plankton, kelp, the water colour) is dimmed by this; the glow YOU cause is not. Resting light = (1 − darkness) at new moon, rising to full at full moon. 0 = no dimming.',
    },
    reveal: {
      label: 'player light',
      value: 1, min: 0, max: 3, step: 0.05,
      hint: 'The player\'s own light: it lights the seafloor around you, reaching further the faster you swim. It only shows when the night is dark (it fades as the moon rises), so the world appears where you go. Line of sight in its simplest form: you see what is near you and lit.',
    },
    rays: { label: 'god rays', value: 1, min: 0, max: 3, step: 0.05, hint: 'Brightness of the light shafts from the surface (they also scale with the moon).' },
    bubbles: { value: 1, min: 0, max: 3, step: 0.05, hint: 'How many bubbles you stir up when you swim (more when faster).' },
  }), [clockMode])
  // Mirror the clock's phase into the (disabled) slider a few times a second
  useEffect(() => {
    if (!clockMode) return
    const id = window.setInterval(() => setPanel({ moon: Math.round(useWorld.getState().moonPhase * 100) / 100 }), 250)
    return () => window.clearInterval(id)
  }, [clockMode, setPanel])

  const { scene, camera } = useThree()
  const domeRef = useRef<Mesh>(null)
  const material = useMemo(
    () =>
      new ShaderMaterial({
        side: BackSide,
        depthWrite: false,
        depthTest: false,
        uniforms: { uSurface: { value: new Color() }, uDeep: { value: new Color() } },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position); // direction from the dome's centre (= the camera)
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uSurface, uDeep;
          varying vec3 vDir;
          void main() {
            // 0 looking straight down … 1 looking straight up; the curve keeps most of
            // the view deep and brightens quickly near "up", like light from a surface.
            float up = smoothstep(-0.35, 1.0, normalize(vDir).y);
            vec3 col = mix(uDeep, uSurface, up * up);
            gl_FragColor = vec4(col, 1.0);
            #include <colorspace_fragment>
          }
        `,
      }),
    [],
  )
  useEffect(() => () => material.dispose(), [material])
  usePaintMaterial(material, 'dome') // the painted night: the water's vertical light, in the painted night's blues

  // Give the background and fog colours back when the dive scene unmounts (lab tabs keep theirs).
  useEffect(() => {
    const bg = scene.background instanceof Color ? scene.background.clone() : null
    const fogColor = scene.fog ? scene.fog.color.clone() : null
    return () => {
      if (bg && scene.background instanceof Color) scene.background.copy(bg)
      if (fogColor && scene.fog) scene.fog.color.copy(fogColor)
      night.light = 1 // labs without an atmosphere are lit as before
    }
  }, [scene])

  const aerial = useRef(0)
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const moon = useWorld.getState().moonPhase
    // Resting light: (1 − darkness) at new moon, 1 at full moon. moon² instead of moon:
    // a thin moon barely lights the sea; the light really arrives near full moon.
    // Inside the cave (rock above you) the moonlight can't reach: the resting light fades
    // almost to nothing, so the only light is what you and the cave life make.
    let light = (1 - controls.darkness * (1 - moon * moon)) * (1 - 0.85 * caves.covered)
    // From the AIR (the descent's aerial view) the bay is seen in moonlight, like a map:
    // the resting light is lifted while the camera is above the water and eases back
    // as it goes under, where the dark (and your glow) take over again.
    const target = camera.position.y > sea.surfaceY ? 1 : 0
    aerial.current += (target - aerial.current) * (1 - Math.exp(-2 * dt))
    light = Math.max(light, 0.75 * aerial.current)
    night.light = light
    surfaceColor(moon, tmpSurface)
    deepColor(moon, tmpDeep)
    // The water itself darkens too, but never to pure black (the art direction)
    const water = 0.3 + 0.7 * light
    tmpSurface.multiplyScalar(water)
    tmpDeep.multiplyScalar(water)
    const m = domeRef.current?.material as ShaderMaterial | undefined
    if (m) {
      m.uniforms.uSurface.value.copy(tmpSurface)
      m.uniforms.uDeep.value.copy(tmpDeep)
    }
    domeRef.current?.position.copy(camera.position)
    // Fog = the dome's colour a little above the horizon, so far things melt into the water
    if (scene.fog instanceof FogExp2) scene.fog.color.copy(tmpDeep).lerp(tmpSurface, 0.12)
    if (scene.background instanceof Color) scene.background.copy(tmpDeep)
  })

  return (
    <>
      <mesh ref={domeRef} material={material} renderOrder={-1} frustumCulled={false}>
        <sphereGeometry args={[90, 32, 16]} />
      </mesh>
      <RevealLight strength={controls.reveal} />
      <GodRays strength={controls.rays} />
      <Bubbles amount={controls.bubbles} />
    </>
  )
}
