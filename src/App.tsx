import { useCallback, useEffect, useRef } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { EffectComposer, Bloom, Noise, ToneMapping } from '@react-three/postprocessing'
import { BlendFunction, ToneMappingMode } from 'postprocessing'
import { PlateContext } from './style/paint/paint'
import { PLATES } from './style/paint/plates'
import { PaintDriver } from './style/paint/PaintDriver'
import { Leva, useControls } from 'leva'
import { findModule } from './modules/registry'
import { useWorld } from './store/useWorld'
import { Gauge } from './ui/Gauge'
import { ClockDriver } from './clock/ClockDriver'
import { Timeline } from './clock/Timeline'
import { useUi } from './ui/useUi'
import { useClock } from './clock/useClock'
import { clock } from './clock/clock'
import { usePresenterKeys } from './ui/usePresenterKeys'
import { JourneyDriver } from './descent/JourneyDriver'
import { JourneyOverlay } from './descent/JourneyOverlay'
import { ControlHint } from './ui/ControlHint'
import { AdjustDrawer } from './ui/AdjustDrawer'
import { useDescent } from './descent/useDescent'
// The atlas's type, bundled with the site (works offline, e.g. in an exhibition):
// Outfit for the voice and text, IBM Plex Mono for labels and numbers.
import '@fontsource/outfit/300.css'
import '@fontsource/outfit/400.css'
import '@fontsource/outfit/500.css'
import '@fontsource/ibm-plex-mono/400.css'
import './ui/ui.css'

// The ocean's base colour: almost black, with a hint of blue.
// Used for both the background and the fog so distant things melt into the dark.
const DEEP_OCEAN = '#02040a'

// The slider panel in the atlas palette (night blues, cyan accent) instead of leva's
// default bright blue (art crit 11-28).
const LEVA_THEME = {
  colors: {
    elevation1: '#060e1c',
    elevation2: 'rgba(6, 14, 28, 0.92)',
    elevation3: '#0f2036',
    accent1: '#2f8fae',
    accent2: '#4fb8d8',
    accent3: '#7fe6ff',
    highlight1: '#5d7488',
    highlight2: '#9fb8cc',
    highlight3: '#e6f4ff',
    vivid1: '#f2dca0',
  },
  fonts: { mono: "'IBM Plex Mono', ui-monospace, monospace", sans: "'Outfit', system-ui, sans-serif" },
}

// Where the camera starts on tabs that don't specify their own.
const DEFAULT_CAMERA: [number, number, number] = [11, 7, 15]

// The app shell. It owns what every tab shares (canvas, background, fog,
// camera controls, debug toggle) and swaps in the active module's scene.
function App() {
  const activeModule = findModule(useWorld((s) => s.activeModuleId))
  // The painted night (src/style/paint/): how this step is painted (null = not painted)
  const plate = PLATES[activeModule.id] ?? null
  const { Scene, Overlay } = activeModule

  // Shared controls, shown above each module's own sliders.
  // `hint` shows up as a tooltip, one of the class requirements for every control.
  // (Function form, so we also get `setScene`: the V key toggles debug through it.)
  const [{ debug, fog }, setScene] = useControls('Scene', () => ({
    debug: { value: false, hint: 'Show the debug layer: the structure behind what you see (grids, values, arrows…). Key: V' },
    fog: {
      label: 'fog density',
      value: 0.025, min: 0, max: 0.1, step: 0.001,
      hint: 'Exponential fog (fogExp2): how quickly things fade into the dark with distance, like light in deep water. Visibility ≈ e^(−(density × distance)²).',
    },
  }), { collapsed: true, order: 10 })

  // Presenter keys: PageDown/PageUp step through the plates, V debug, H record mode
  const debugRef = useRef(debug)
  useEffect(() => {
    debugRef.current = debug
  }, [debug])
  const toggleDebug = useCallback(() => setScene({ debug: !debugRef.current }), [setScene])
  usePresenterKeys(toggleDebug)
  const recording = useUi((s) => s.recording)
  const adjustOpen = useUi((s) => s.adjustOpen)
  const take = useUi((s) => s.take)
  const descending = useDescent((s) => s.phase) !== 'idle'

  // Presets: in record mode (and on R) the plate starts at its own night, so every
  // take has the same moon and tide. Browsing normally keeps one continuous night.
  const presetNight = activeModule.night
  useEffect(() => {
    if (recording) applyPreset(presetNight) // record mode: every plate opens on its preset
  }, [activeModule.id, presetNight, recording])
  useEffect(() => {
    if (take > 0) applyPreset(presetNight) // R: restart this plate
    // only on R, not when the plate changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [take])

  // Bloom is how all glow in the project is made: bright pixels get blurred and added
  // back on top of the image, so they bleed light into their surroundings.
  // Much cheaper than a real light per organism.
  // The painted night's values (chosen in the Style lab, 12-18): soft bloom from brightness 1,
  // ACES tone mapping (bright colours roll off to white, like film), no film grain
  // (the painted materials carry their own paper grain).
  const glow = useControls('Glow', {
    intensity: { value: 0.8, min: 0, max: 5, step: 0.05, hint: 'Bloom strength: how much bright things bleed light around them.' },
    threshold: {
      value: 1, min: 0, max: 2, step: 0.01,
      hint: 'Only pixels brighter than this glow. Raise it so only the most stirred-up plankton bloom.',
    },
    grain: {
      value: 0, min: 0, max: 0.6, step: 0.01,
      hint: 'Film grain over the whole frame (overlay blend): moving noise, also on the glow. The painted materials already have a still paper grain, so it starts at 0.',
    },
  }, { collapsed: true, order: 11 })

  return (
    <div className={['app', recording && 'recording', adjustOpen && 'adjusting', ].filter(Boolean).join(' ')}>
      <Gauge module={activeModule} debug={debug} />

      {/* <Canvas> creates the three.js renderer, scene and camera for us,
          and runs the render loop every frame. One canvas for the whole app. */}
      <Canvas camera={{ position: DEFAULT_CAMERA, fov: 50 }}>
        <color attach="background" args={[DEEP_OCEAN]} />
        {/* Exponential fog: visibility drops off quickly with distance, like light in water. */}
        <fogExp2 attach="fog" args={[DEEP_OCEAN, 0.025]} density={fog} />

        {/* Put the camera at the tab's starting point whenever the tab changes. */}
        <CameraStart key={`camera-${activeModule.id}-${take}`} position={activeModule.camera ?? DEFAULT_CAMERA} />

        {/* The active tab. `key` makes React fully unmount the old scene and mount the new one
            when the tab changes, so each module starts clean and its sliders leave the panel. */}
        {/* PlateContext tells the scene's materials how this step is painted (usePaint). */}
        <PlateContext.Provider value={plate}>
          <Scene key={`scene-${activeModule.id}-${take}`} debug={debug} />
        </PlateContext.Provider>
        {/* After the scene (same key), so its frame update runs last: time, trail, the water colour below */}
        <PaintDriver key={`paint-${activeModule.id}-${take}`} plate={plate} debug={debug} />
        {/* The clock: advances time in nights and writes the global moon phase (the moon conducts). */}
        <ClockDriver />
        {/* The journey: soft camera moves between the four levels (moon · bay · surface · below) */}
        <JourneyDriver />

        {/* Drag to orbit, scroll to zoom, unless the tab drives the camera itself (the player). */}
        {/* Keyed by tab so its orbit target resets to the origin on every switch. */}
        {!activeModule.controlsCamera && !descending && <OrbitControls key={`orbit-${activeModule.id}-${take}`} makeDefault />}

        {/* Post-processing: runs after the scene is drawn, on the finished image. */}
        <EffectComposer>
          <Bloom mipmapBlur intensity={glow.intensity} luminanceThreshold={glow.threshold} luminanceSmoothing={0.25} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          {/* Grain: per-pixel random noise, blended as an overlay (art direction: printed / painted feel).
              Lower in record mode: video compression turns heavy grain into blocky mush. */}
          <Noise premultiply blendFunction={BlendFunction.OVERLAY} opacity={recording ? Math.min(glow.grain, 0.04) : glow.grain} />
        </EffectComposer>
      </Canvas>

      {/* Parameters are optional: a drawer you open when you want to adjust (button or O).
          Leva stays mounted while closed, so every slider keeps its value. */}
      <AdjustDrawer title={activeModule.title} />
      <div className={adjustOpen ? 'controls open' : 'controls'} aria-hidden={!adjustOpen}>
        <Leva fill titleBar={false} theme={LEVA_THEME} />
      </div>

      {Overlay && <Overlay />}
      <JourneyOverlay />
      {activeModule.controlsCamera && <ControlHint key={`hint-${activeModule.id}-${take}`} kayak={activeModule.id === 'surface'} />}
      <Timeline debug={debug} />
    </div>
  )
}

// Jump the clock to a plate's preset night (unless the clock is in manual mode,
// where the phase belongs to the sliders).
function applyPreset(night: number | undefined) {
  if (night === undefined || useClock.getState().mode !== 'clock') return
  if (useDescent.getState().autoplay) return // the automatic journey keeps its own night
  clock.t = night
}

// Moves the camera to a starting position and points it at the origin, once, on mount.
// (Keyed by tab id above, so it runs again on every tab switch.)
function CameraStart({ position }: { position: [number, number, number] }) {
  const get = useThree((s) => s.get)
  // Depend on the three numbers, not the array: the array is new on every render,
  // which would snap the camera back whenever any slider changes.
  const [x, y, z] = position
  useEffect(() => {
    const { camera } = get()
    camera.position.set(x, y, z)
    camera.lookAt(0, 0, 0)
  }, [get, x, y, z])
  return null
}

export default App
