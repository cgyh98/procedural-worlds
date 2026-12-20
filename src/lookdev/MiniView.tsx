import type { ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { EffectComposer, Bloom, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { ACESFilmicToneMapping } from 'three'
import type { LookStyle } from './styles'

export type ViewId = 'planet' | 'surface' | 'dive'
export const VIEW_IDS: ViewId[] = ['planet', 'surface', 'dive']
export const VIEW_INFO: Record<ViewId, { title: string; subject: string }> = {
  planet: { title: '1 · Earth + Moon', subject: 'ocean planet, atmosphere limb, orbiting moon, stars' },
  surface: { title: '2 · Lagoon surface', subject: 'kayak follow-cam, expanding wake rings, stirred sparkles, moon path' },
  dive: { title: '3 · Underwater', subject: 'pulsing jellyfish, follow-the-leader tentacles, plankton excitation, seafloor caustics' },
}

interface Props {
  style: LookStyle
  view: ViewId
  /** Starting camera (the dioramas that follow a subject take over from here). */
  camera: [number, number, number]
  children: ReactNode
}

/**
 * One small canvas with everything the style must unify across views:
 * background + fog colour, ACES filmic tone mapping and selective bloom.
 * The diorama itself is passed as children.
 */
export function MiniView({ style, view, camera, children }: Props) {
  const fogDensity = { planet: 0, surface: 0.03, dive: 0.06 }[view]
  const background = { planet: style.palette.space, surface: style.palette.sky, dive: style.palette.deep }[view]
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: camera, fov: 50, near: 0.05, far: 200 }} gl={{ toneMapping: ACESFilmicToneMapping, antialias: true }}>
      <color attach="background" args={[background]} />
      {/* Exponential fog in the style's colour: distance melts into the same dark the sky is made of. */}
      <fogExp2 attach="fog" args={[background, fogDensity]} />
      {children}
      <EffectComposer>
        {/* Selective bloom: only pixels above the threshold bleed. Glow values > 1 in the shaders pass; midtones don't. */}
        <Bloom mipmapBlur intensity={style.settings.bloom} luminanceThreshold={1} luminanceSmoothing={0.25} />
        {/* Tone mapping runs last, on the composed image, so every view is mapped identically. */}
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    </Canvas>
  )
}
