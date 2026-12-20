import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Color, DoubleSide, LineBasicMaterial, MeshBasicMaterial, ShaderMaterial } from 'three'
import { player } from '../../systems/player'
import { useWorld } from '../../store/useWorld'
import { exposure } from '../atmosphere/moonLight'
import { PALETTE, color } from '../../style/palette'
import { createHeroMaterial, createOutlineMaterial } from './heroShader'
import { createBellMaterial } from '../../hero/jellyfishShader'
import { JellyfishBody, JELLY_RADIUS, type JellyfishMaterials } from '../../hero/JellyfishBody'
import { BELL, CORE, TENTACLE_ROOT, TENTACLE_TIP } from './glowPalette'
import { paint, usePlate } from '../../style/paint/paint'
import { shared } from '../../style/paint/shared'

// ─────────────────────────────────────────────────────────────────────────────
// The player's body: the procedural jellyfish
//
// The body itself (sculpted scalloped bell, GPU pulse wave, Verlet tentacles and
// oral arms) lives in src/hero/JellyfishBody.tsx and only draws. This file is the
// atlas's wrapper: it hands the body the live player state as its pose and picks
// one of TWO STYLES, same body and motion, only the materials change:
//
//   glow:    the membrane shader (Fresnel-edged translucent bell with glowing radial
//            canals) + line tentacles in the cosmos-board colours
//   painted: the illustration style made for the moon child (hero-art-direction):
//            the toon shader with the same pulse wave spliced in, an ink outline, and
//            camera-facing ribbon tentacles in the palette. A small glowing core
//            stays: it's still a bioluminescent animal.
// ─────────────────────────────────────────────────────────────────────────────

export type JellyStyle = 'glow' | 'painted'

// Painted style: the palette from src/style/palette.ts
const RIBBON_ROOT = color(PALETTE.periwinkle)
const RIBBON_MID = color(PALETTE.softViolet)
const RIBBON_TIP = color(PALETTE.paleAqua)
const RIBBON_EDGE = color(PALETTE.cobalt)
const PAINTED_CORE = color(PALETTE.paleAqua).multiplyScalar(1.6) // above 1 → blooms a little

function glowMaterials(): JellyfishMaterials {
  const tip = TENTACLE_TIP
  return {
    bell: createBellMaterial(JELLY_RADIUS, BELL, CORE),
    core: new MeshBasicMaterial({ color: CORE, toneMapped: false }),
    tentacleMode: 'lines',
    tentacles: new LineBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false }),
    tentacleColor: (f, _e, out) => out.copy(TENTACLE_ROOT).lerp(tip, f),
    arms: new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.75, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, toneMapped: false }),
    armColor: (f, e, out) => out.copy(BELL).multiplyScalar(e === 0 ? 0.35 : 0.6).lerp(tip, f * 0.8),
  }
}

function paintedMaterials(): JellyfishMaterials {
  const bell = createHeroMaterial({ bellWave: JELLY_RADIUS })
  bell.side = DoubleSide // the bell is an open dome: we see its inside from below
  bell.uniforms.uWarmAmount.value = 0.35 // a little peach where moonlight hits the top
  const ribbon = (f: number, e: 0 | 1, out: Color) => {
    // Along: periwinkle → soft violet → pale aqua. Across: one edge darker (volume).
    if (f < 0.5) out.copy(RIBBON_ROOT).lerp(RIBBON_MID, f * 2)
    else out.copy(RIBBON_MID).lerp(RIBBON_TIP, (f - 0.5) * 2)
    if (e === 0) out.lerp(RIBBON_EDGE, 0.5)
  }
  return {
    bell,
    outline: createOutlineMaterial({ bellWave: JELLY_RADIUS }),
    core: new MeshBasicMaterial({ color: PAINTED_CORE, toneMapped: false }),
    tentacleMode: 'ribbons',
    tentacles: new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, transparent: true, opacity: 0.9, depthWrite: false }),
    tentacleColor: ribbon,
    arms: new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, transparent: true, opacity: 0.9, depthWrite: false }),
    armColor: (f, e, out) => { out.copy(RIBBON_MID).lerp(RIBBON_TIP, f); if (e === 0) out.lerp(RIBBON_EDGE, 0.4) },
  }
}

export function Jellyfish({ style = 'painted' }: { style?: JellyStyle }) {
  const painted = style === 'painted'
  const plate = usePlate()
  const materials = useMemo(() => {
    if (!painted) return glowMaterials()
    const m = paintedMaterials()
    if (!plate) return m
    // The painted night: each squeeze sends a wave of colour (turquoise → pale → coral → amber)
    // from the crown down the bell ('bell') and on into the tentacles and arms ('ribbon').
    // Its colour fields replace the ink outline.
    paint(m.bell, 'bell', plate)
    paint(m.core, 'glow', plate)
    paint(m.tentacles, 'ribbon', plate)
    paint(m.arms, 'ribbon', plate)
    m.outline?.dispose()
    return { ...m, outline: undefined }
  }, [painted, plate])
  useEffect(
    () => () => {
      for (const m of [materials.bell, materials.outline, materials.core, materials.tentacles, materials.arms]) m?.dispose()
    },
    [materials],
  )

  // Painted style: the moon sets how lit the paint is
  useFrame(() => {
    if (!painted) return
    // The pulse's phase, shared with the paint rules (the colour wave follows the squeeze)
    shared.vpPulse.value = (materials.bell as ShaderMaterial).uniforms.uPulsePhase.value
    const lit = exposure(useWorld.getState().moonPhase)
    ;(materials.bell as ShaderMaterial).uniforms.uExposure.value = lit
    if (materials.outline) (materials.outline as ShaderMaterial).uniforms.uExposure.value = lit
    ;(materials.tentacles as MeshBasicMaterial).color.setScalar(lit)
    ;(materials.arms as MeshBasicMaterial).color.setScalar(lit)
  })

  // The live player state is the pose (same fields: position, velocity, speed, heading)
  return <JellyfishBody pose={player} materials={materials} />
}
