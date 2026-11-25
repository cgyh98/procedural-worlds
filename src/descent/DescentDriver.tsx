import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { FogExp2, Vector3 } from 'three'
import { useWorld } from '../store/useWorld'
import { useDescent, descentView } from './useDescent'
import { player } from '../systems/player'
import { sea } from '../systems/sea'

// ─────────────────────────────────────────────────────────────────────────────
// Drives the camera during the descent. Mounted once inside the canvas.
//
// POWERS OF TEN: the film zooms at a constant rate on a LOG scale: every 10 seconds
// the view is 10× smaller. So instead of moving the camera down at a constant speed,
// its distance shrinks exponentially:  d(t) = d0 · (d1 / d0)^t   (t = 0 … 1)
// Equal time = equal zoom factor, which is what makes a fall from space feel smooth.
// The "10ⁿ m" label maps those distances onto a nominal scale (illustrative).
// ─────────────────────────────────────────────────────────────────────────────

const PLANET_R = 5
const PLANET_SECONDS = 3.6
const FADE_SECONDS = 0.6
const SKY_HEIGHT = 75 // start of the bay part, above the water
const BAY_SECONDS = 5 // down to just above the surface
const DIVE_SECONDS = 2.2 // through the surface into the follow view
const AIR_FOG = 0.006 // above the water there is (almost) no water fog

const ease = (t: number) => t * t * (3 - 2 * t)
const logLerp = (a: number, b: number, t: number) => a * Math.pow(b / a, t)

export function DescentDriver() {
  const t0 = useRef(-1)
  const from = useRef(new Vector3())
  const target = useRef(new Vector3())
  const look = useRef(new Vector3())
  const behind = useRef(new Vector3())
  const fogDensity = useRef<number | null>(null)
  const lastPhase = useRef('idle')

  useFrame(({ camera, scene, clock }) => {
    const { phase, setPhase } = useDescent.getState()
    const now = clock.elapsedTime
    if (phase !== lastPhase.current) {
      lastPhase.current = phase
      t0.current = now
      from.current.copy(camera.position)
    }
    const fog = scene.fog instanceof FogExp2 ? scene.fog : null
    if (phase === 'idle') {
      if (fogDensity.current !== null && fog) fog.density = fogDensity.current // give the fog back
      fogDensity.current = null
      descentView.fade = 0
      return
    }
    if (fog && fogDensity.current === null) fogDensity.current = fog.density
    const t = now - t0.current
    const activeId = useWorld.getState().activeModuleId

    if (phase === 'planet') {
      // The first moment: the planet tab is placing its camera; start from wherever it lands
      if (t < 0.25 || activeId !== 'planet') {
        from.current.copy(camera.position)
        t0.current = now - Math.min(t, 0.25)
        descentView.meters = 2e7
        descentView.caption = 'The ocean planet and its moon'
        return
      }
      // Fly into the point of the planet facing the camera, distance shrinking exponentially
      const f = Math.min((t - 0.25) / PLANET_SECONDS, 1)
      const dir = target.current.copy(from.current).normalize()
      const d0 = from.current.length() - PLANET_R
      const d = logLerp(d0, 0.08, ease(f))
      camera.position.copy(dir).multiplyScalar(PLANET_R + d)
      look.current.copy(dir).multiplyScalar(PLANET_R * (1 - 0.9 * (1 - f))) // from the centre to the spot
      camera.lookAt(look.current)
      descentView.meters = (d / PLANET_R) * 6.4e6 + 1e4
      descentView.caption = f < 0.6 ? 'The ocean planet and its moon' : 'Falling towards the bay'
      descentView.fade = Math.max(0, (f - 0.85) / 0.15)
      if (f >= 1) {
        setPhase('fade')
        useWorld.getState().setActiveModule('world')
      }
      return
    }

    if (phase === 'fade') {
      descentView.fade = 1
      // wait until the World is mounted (the player exists) and a moment has passed
      if (activeId === 'world' && player.active && t > FADE_SECONDS) setPhase('bay')
      return
    }

    // phase === 'bay'
    const surface = sea.surfaceY === Infinity ? 3 : sea.surfaceY
    descentView.fade = Math.max(0, 1 - t / 0.8)
    // Where the follow camera will end up: behind and above the jellyfish
    behind.current.set(player.position.x + 3.2, player.position.y + 1.8, player.position.z + 3.2)
    if (t < BAY_SECONDS) {
      const f = ease(t / BAY_SECONDS)
      const h = logLerp(SKY_HEIGHT, 4, f) // height above the water, falling exponentially
      camera.position.set(player.position.x * f, surface + h, player.position.z * f + 0.01 + 3 * f)
      look.current.set(player.position.x * f, surface - 1, player.position.z * f)
      camera.lookAt(look.current)
      descentView.meters = (h / 1.5) * 20
      descentView.caption = h > 20 ? 'The bay: islands, lagoons, and the glow they trap' : 'The surface of the water'
    } else {
      const f = ease(Math.min((t - BAY_SECONDS) / DIVE_SECONDS, 1))
      const startY = surface + 4
      camera.position.set(
        player.position.x + (behind.current.x - player.position.x) * f,
        startY + (behind.current.y - startY) * f,
        player.position.z + 3 + (behind.current.z - player.position.z - 3) * f,
      )
      camera.lookAt(player.position)
      descentView.meters = logLerp(50, 1.5, f)
      descentView.caption = 'Under the surface: you are the disturbance'
      if (f >= 1) {
        descentView.caption = ''
        setPhase('idle')
      }
    }
    // Air above the water, water below it
    if (fog && fogDensity.current !== null) fog.density = camera.position.y > surface ? AIR_FOG : fogDensity.current
  })
  return null
}
