import { useMemo } from 'react'
import { BufferGeometry, Float32BufferAttribute } from 'three'
import { mulberry32 } from '../../lib/random'

// A faint starfield: seeded points on a big sphere (or the upper half of one, for a sky
// seen from the water). No fog and no size attenuation: stars are infinitely far away,
// so they stay pin-sharp specks whatever the camera does.
export function Stars({ radius = 120, count = 1600, upperOnly = false, seed = 7 }: { radius?: number; count?: number; upperOnly?: boolean; seed?: number }) {
  const geometry = useMemo(() => {
    const rand = mulberry32(seed)
    const pos: number[] = []
    const col: number[] = []
    for (let i = 0; i < count; i++) {
      // uniform direction on a sphere: z uniform in [−1, 1], angle uniform
      let y = rand() * 2 - 1
      if (upperOnly) y = 0.04 + Math.abs(y) * 0.96
      const a = rand() * Math.PI * 2
      const r = Math.sqrt(1 - y * y)
      pos.push(Math.cos(a) * r * radius, y * radius, Math.sin(a) * r * radius)
      const b = 0.25 + Math.pow(rand(), 3) * 0.9 // most faint, a few bright
      col.push(b * 0.85, b * 0.92, b)
    }
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(pos, 3))
    geo.setAttribute('color', new Float32BufferAttribute(col, 3))
    return geo
  }, [radius, count, upperOnly, seed])
  return (
    <points geometry={geometry} renderOrder={-2} frustumCulled={false}>
      <pointsMaterial vertexColors size={1.6} sizeAttenuation={false} fog={false} depthWrite={false} transparent />
    </points>
  )
}
