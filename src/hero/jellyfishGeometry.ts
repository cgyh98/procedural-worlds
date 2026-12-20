import { BufferAttribute, BufferGeometry, Float32BufferAttribute } from 'three'

// ─────────────────────────────────────────────────────────────────────────────
// A sculpted, scalloped bell
//
// A plain half-sphere is a bowl. A real medusa's bell bulges at the top, pulls in
// slightly before the rim, and its edge is scalloped into lobes. We build the dome
// from latitude rings and shape each ring's radius with a profile:
//
//   r(lat) = R × sin(lat × π/2)^0.85     (fuller than a sphere near the top)
//            × (1 + flare near the rim)  (the margin flares out a little)
//            × (1 + scallop × sin(lobes × φ) × only near the rim)
//
// `lat` = 0 at the rim, 1 at the apex; φ = angle around the axis. The geometry also
// stores (φ, lat) as uv, so the shader can draw radial canals along φ.
// ─────────────────────────────────────────────────────────────────────────────
export function buildBellGeometry(R: number, lobes = 8, scallop = 0.07, around = 64, rings = 24) {
  const positions: number[] = []
  const uvs: number[] = []
  const index: number[] = []
  for (let j = 0; j <= rings; j++) {
    const lat = 1 - j / rings // apex first
    const theta = (1 - lat) * Math.PI * 0.5 // 0 apex … π/2 rim
    const base = Math.pow(Math.sin(theta), 0.85)
    const flare = 1 + 0.08 * Math.pow(1 - lat, 6) // a small outward flare at the margin
    const dip = 1 - 0.05 * Math.exp(-Math.pow((lat - 0.22) / 0.12, 2)) // a slight waist above the rim
    for (let i = 0; i <= around; i++) {
      const phi = (i / around) * Math.PI * 2
      const lobe = 1 + scallop * Math.sin(lobes * phi) * Math.pow(1 - lat, 3) // scallops only near the rim
      const r = R * base * flare * dip * lobe
      // The rim also waves up and down between lobes (hem-like)
      const y = R * Math.cos(theta) + R * 0.03 * Math.cos(lobes * phi) * Math.pow(1 - lat, 4)
      positions.push(Math.cos(phi) * r, y, Math.sin(phi) * r)
      uvs.push(i / around, lat)
    }
  }
  for (let j = 0; j < rings; j++)
    for (let i = 0; i < around; i++) {
      const a = j * (around + 1) + i, b = a + around + 1
      index.push(a, b, a + 1, a + 1, b, b + 1)
    }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geo.setIndex(new BufferAttribute(new Uint32Array(index), 1))
  geo.computeVertexNormals()
  return geo
}
