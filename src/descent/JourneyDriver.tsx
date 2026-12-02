import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Vector3 } from 'three'
import { useWorld } from '../store/useWorld'
import { useDescent, descentView, descentControl, levelOf, LEVELS } from './useDescent'
import { player } from '../systems/player'
import { moonWorld, SUN_DIR } from '../modules/planet/sun'
import { goToLevel, stopJourney } from './journey'
import { kayakCameraPose } from '../modules/surface/kayakCamera'

// ─────────────────────────────────────────────────────────────────────────────
// Moves the camera between the four levels when you ask (and, in "play the journey",
// on its own). One move has three stages:
//   exit   the camera glides towards the next scale (in if going down, out if going
//          up) while the view fades to dark
//   wait   the next level's step mounts (and its kayak / jellyfish exists)
//   enter  the camera appears at a start pose (above if you came down, closer/below
//          if you came up) and glides to the level's home view while fading in;
//          then the level's own controls take over (orbit, kayak, jellyfish)
// Glides use an ease-in-out curve: slow start, slow stop.
// ─────────────────────────────────────────────────────────────────────────────

type Pose = { pos: Vector3; look: Vector3 }
const v = (x: number, y: number, z: number) => new Vector3(x, y, z)
const ease = (t: number) => t * t * (3 - 2 * t)
const EXIT_SECONDS = 1.6
const ENTER_SECONDS = 2.8
// Autoplay: how long each level is shown (moon, bay, surface, below)
const HOLD_SECONDS = [6, 8, 8, 8]
// The short journey (Shift+P): 18.5 s of holds + 3 moves × 4.4 s ≈ 31 s, the video's concept beat
const HOLD_SECONDS_SHORT = [5.5, 4, 4, 5]

// The direction the kayak / jellyfish faces (heading 0 = −z)
const facing = () => v(-Math.sin(player.heading), 0, -Math.cos(player.heading))

// Each level's home view (where the camera ends) and where it starts when you arrive
// going down (dir = 1) or up (dir = −1).
function homePose(level: number): Pose {
  const you = player.position.clone()
  switch (level) {
    case 0: {
      // On the sun's side (sun behind the camera), turned towards the moon: the planet's
      // day side and the moon's lit face look at you, the moon in the foreground
      const dir = SUN_DIR.clone().add(moonWorld.clone().normalize().multiplyScalar(0.9)).normalize()
      // rule of thirds: aim between the planet and the moon, so the planet sits left of centre, larger
      return { pos: dir.multiplyScalar(21).add(v(0, 3.5, 0)), look: v(0, 0, 0).lerp(moonWorld, 0.32) }
    }
    case 1:
      return { pos: v(0, 34, 16), look: v(0, 0, 0) } // the flood-fill map view
    case 2:
    {
      const p = new Vector3()
      const l = new Vector3()
      kayakCameraPose(you, player.heading, p, l) // the kayak's follow view
      return { pos: p, look: l }
    }
    default:
      return { pos: you.clone().addScaledVector(facing(), -4.5).add(v(0, 1.8, 0)), look: you } // the jellyfish's follow view
  }
}
function startPose(level: number, dir: number): Pose {
  const home = homePose(level)
  const away = home.pos.clone().sub(home.look)
  if (level === 2 && dir < 0) return { pos: home.look.clone().add(v(0, -1.6, 2.2)), look: home.look } // rising from below the water
  if (level >= 2 && dir > 0) return { pos: home.look.clone().add(v(1, 9, 5)), look: home.look } // from high above
  return dir > 0
    ? { pos: home.look.clone().addScaledVector(away, 1.8), look: home.look } // further out, then in
    : { pos: home.look.clone().addScaledVector(away, 0.45), look: home.look } // closer in, then out
}

export function JourneyDriver() {
  const stage = useRef<'idle' | 'exit' | 'wait' | 'enter'>('idle')
  const t0 = useRef(0)
  const from = useRef<Pose>({ pos: new Vector3(), look: new Vector3() })
  const to = useRef<Pose>({ pos: new Vector3(), look: new Vector3() })
  const dir = useRef(1)
  const target = useRef(0)
  const arrivedAt = useRef(-1) // autoplay: when the current level was reached
  const look = useRef(new Vector3())

  useFrame(({ camera, clock }) => {
    const now = clock.elapsedTime
    const { phase, setPhase, autoplay } = useDescent.getState()
    const activeId = useWorld.getState().activeModuleId
    const here = levelOf(activeId)

    // ── Autoplay: hold each level, then move down; stop after the last ──
    if (autoplay && phase === 'idle') {
      if (arrivedAt.current < 0) arrivedAt.current = now
      const holds = descentControl.short ? HOLD_SECONDS_SHORT : HOLD_SECONDS
      if (now - arrivedAt.current > (holds[here] ?? 6)) {
        arrivedAt.current = -1
        if (here < 0 || here >= LEVELS.length - 1) stopJourney()
        else goToLevel(here + 1)
      }
    }
    if (!autoplay) arrivedAt.current = -1

    if (phase === 'idle') {
      stage.current = 'idle'
      return
    }
    const end = () => {
      stage.current = 'idle'
      descentView.fade = 0
      descentControl.stop = false
      arrivedAt.current = now
      setPhase('idle')
    }
    if (descentControl.stop) return end()

    // ── Start a move ──
    if (stage.current === 'idle') {
      target.current = descentControl.target
      descentControl.target = -1
      if (target.current < 0) return end()
      dir.current = here < 0 || target.current > here ? 1 : -1
      stage.current = 'exit'
      t0.current = now
      from.current.pos.copy(camera.position)
      const focus = here === 2 || here === 3 ? player.position.clone() : v(0, 0, 0)
      from.current.look.copy(focus)
      const away = camera.position.clone().sub(focus)
      to.current.pos.copy(focus).addScaledVector(away, dir.current > 0 ? 0.55 : 1.6)
      to.current.look.copy(focus)
      if (here === 2 && dir.current > 0) {
        // From the kayak down: dip under the water beside it, looking down into the dark
        to.current.pos.copy(focus).addScaledVector(facing(), -0.6).add(v(0, -1.4, 0))
        to.current.look.copy(focus).addScaledVector(facing(), 2).add(v(0, -3, 0))
      }
      descentView.caption = target.current
      descentView.captionAt = performance.now()
    }

    // ── Exit: glide towards the next scale, fading out ──
    if (stage.current === 'exit') {
      const f = Math.min((now - t0.current) / EXIT_SECONDS, 1)
      const e = ease(f)
      camera.position.lerpVectors(from.current.pos, to.current.pos, e)
      look.current.lerpVectors(from.current.look, to.current.look, e)
      camera.lookAt(look.current)
      descentView.fade = Math.max(0, (f - 0.45) / 0.55) // the glide shows first, then it fades
      if (f >= 1) {
        stage.current = 'wait'
        t0.current = now
        useWorld.getState().setActiveModule(LEVELS[target.current].module)
      }
      return
    }

    // ── Wait: the next step mounts (and its kayak / jellyfish exists) ──
    if (stage.current === 'wait') {
      descentView.fade = 1
      const needsPlayer = target.current >= 2
      if (activeId === LEVELS[target.current].module && (!needsPlayer || player.active) && now - t0.current > 0.4) {
        stage.current = 'enter'
        t0.current = now
        const s = startPose(target.current, dir.current)
        from.current.pos.copy(s.pos)
        from.current.look.copy(s.look)
        camera.position.copy(s.pos)
      }
      return
    }

    // ── Enter: glide to the level's home view, fading in; then hand over ──
    const f = Math.min((now - t0.current) / ENTER_SECONDS, 1)
    const e = ease(f)
    const home = homePose(target.current) // follows the kayak / jellyfish as it settles
    camera.position.lerpVectors(from.current.pos, home.pos, e)
    look.current.lerpVectors(from.current.look, home.look, e)
    camera.lookAt(look.current)
    descentView.fade = Math.max(0, 1 - f * 1.6)
    if (f >= 1) end()
  })
  return null
}
