import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, Points } from 'three'
import { mulberry32 } from '../../lib/random'
import { createGlowTexture } from '../../lib/glowTexture'

const COUNT = 900

// A quiet backdrop for the index: a slowly turning cloud of dim plankton specks,
// seeded so it always looks the same.
export function BackdropScene() {
  const ref = useRef<Points>(null)
  const geometry = useMemo(() => {
    const rand = mulberry32(25)
    const pos: number[] = []
    for (let i = 0; i < COUNT; i++) {
      // Uniform in a ball: random direction × cube root of a random radius
      const u = rand() * 2 - 1
      const a = rand() * Math.PI * 2
      const r = 18 * Math.cbrt(rand())
      const s = Math.sqrt(1 - u * u)
      pos.push(r * s * Math.cos(a), r * u, r * s * Math.sin(a))
    }
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(pos, 3))
    return geo
  }, [])
  const texture = useMemo(() => createGlowTexture(), [])

  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += Math.min(delta, 0.05) * 0.03
  })

  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial map={texture} color="#3f7fd8" size={0.22} transparent opacity={0.45} depthWrite={false} blending={AdditiveBlending} />
    </points>
  )
}
