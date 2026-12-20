import { useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Color, FogExp2, type Vector4 } from 'three'
import { player } from '../../systems/player'
import { DIP_N, TRAIL_N } from './glsl'
import { PAINT_COLOURS, shared } from './shared'
import type { Plate } from './plates'

// ─────────────────────────────────────────────────────────────────────────────
// Updates what every painted material shares, once a frame: the time, the debug view,
// and the player's recent path (the light it leaves stays for a while: vpStir, vpWake).
// Below the water it also sets the water colour (background + fog) to the painted deep
// blue; it is mounted after the step's scene, so it has the last word over the dive's
// own atmosphere.
// ─────────────────────────────────────────────────────────────────────────────

const deep = new Color(PAINT_COLOURS.deep)

export function PaintDriver({ plate, debug }: { plate: Plate | null; debug: boolean }) {
  const scene = useThree((s) => s.scene)
  useEffect(() => {
    shared.vpDebug.value = debug ? 1 : 0
  }, [debug])

  // Below: remember the water colour, give it back when leaving
  const below = plate?.level === 'below'
  useEffect(() => {
    if (!below) return
    const bg = scene.background instanceof Color ? scene.background.clone() : null
    const fog = scene.fog ? scene.fog.color.clone() : null
    return () => {
      if (bg && scene.background instanceof Color) scene.background.copy(bg)
      if (fog && scene.fog) scene.fog.color.copy(fog)
    }
  }, [below, scene])

  useFrame(({ clock }) => {
    if (!plate) return
    const now = clock.elapsedTime
    shared.vpTime.value = now
    if (below) {
      if (scene.background instanceof Color) scene.background.copy(deep)
      if (scene.fog instanceof FogExp2) scene.fog.color.copy(deep)
    }
    // The trail: a point every 0.6 s while moving; at the surface, a paddle dip every 0.8 s
    if (!player.active || player.speed <= 0.15) return
    const trail = shared.vpTrail.value as Vector4[]
    if (now - last.trail > 0.6) {
      last.trail = now
      for (let i = TRAIL_N - 1; i > 0; i--) trail[i].copy(trail[i - 1])
    }
    trail[0].set(player.position.x, player.position.y, player.position.z, now)
    if (plate.level === 'surface' && now - last.dip > 0.8) {
      last.dip = now
      last.side = -last.side
      const dips = shared.vpDip.value as Vector4[]
      dips[last.dipIndex++ % DIP_N].set(player.position.x + Math.cos(player.heading) * 0.62 * last.side, 0, player.position.z - Math.sin(player.heading) * 0.62 * last.side, now)
    }
  })
  return null
}

const last = { trail: -10, dip: -10, dipIndex: 0, side: 1 }
