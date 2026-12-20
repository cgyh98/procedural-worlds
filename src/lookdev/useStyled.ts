import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import type { ShaderMaterial, Vector3 } from 'three'
import { applyStyle } from './shaders'
import type { LookStyle, Role } from './styles'

/**
 * Create a styled material once, re-colour it whenever the style changes, tick its
 * clock every frame and dispose it on unmount. All materials in a diorama go through
 * here, so they always agree on the palette and the time.
 */
export function useStyled<T extends ShaderMaterial>(factory: () => T, style: LookStyle, lightDir: Vector3, role: Role = 'stone'): T {
  // The material is created once per component instance: `factory` is intentionally not a dependency.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const mat = useMemo(factory, [])
  useEffect(() => () => mat.dispose(), [mat])
  useEffect(() => {
    applyStyle(mat, style, role)
    mat.uniforms.uLightDir.value.copy(lightDir)
  }, [mat, style, lightDir, role])
  useFrame((s) => {
    mat.uniforms.uTime.value = s.clock.elapsedTime
  })
  return mat
}

/** Seeded 2D value noise on the CPU (for the seafloor relief). Small and self-contained. */
export function noise2(x: number, z: number): number {
  const h = (ix: number, iz: number) => {
    const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453
    return n - Math.floor(n)
  }
  const ix = Math.floor(x), iz = Math.floor(z)
  const fx = x - ix, fz = z - iz
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz)
  const a = h(ix, iz), b = h(ix + 1, iz), c = h(ix, iz + 1), d = h(ix + 1, iz + 1)
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz
}

/** Tiny seeded PRNG (mulberry32): the gallery's dioramas are reproducible, like the atlas. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
