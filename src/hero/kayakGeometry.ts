import { BufferAttribute, BufferGeometry, Float32BufferAttribute } from 'three'

// ─────────────────────────────────────────────────────────────────────────────
// A lofted kayak hull
//
// "Lofting" = sweeping a cross-section along a path and letting the section change
// shape as it goes. Here the path is the hull's centreline (the z axis, bow at −z)
// and the section is a rounded shape whose half-width w(z), depth d(z) and deck
// height h(z) follow smooth profiles that taper to a point at both ends:
//
//   w(z) = W × (1 − u²)^0.6     u = z / half-length  (−1 bow … +1 stern)
//   d(z) = D × (1 − u²)^0.5     a V-ish keel (|sin a|^0.8 below the waterline)
//   h(z) = H × (1 − u²)^0.3 + sheer     the deck rises a little towards the ends
//
// The cockpit is a recess pressed into the deck: inside an oval around the seat,
// deck vertices are lowered by a bowl profile. The coaming (rim) is a separate ring.
// ─────────────────────────────────────────────────────────────────────────────
export const KAYAK_LENGTH = 0.96
export const KAYAK_BOW_Z = -KAYAK_LENGTH / 2
export const COCKPIT = { z: 0.06, length: 0.2, width: 0.6, depth: 0.03 } // width as a fraction of the local half-width

export function buildKayakHull(sections = 48, around = 28) {
  const L = KAYAK_LENGTH / 2, W = 0.115, D = 0.052, H = 0.03
  const positions: number[] = []
  const index: number[] = []
  for (let j = 0; j <= sections; j++) {
    const z = -L + (j / sections) * 2 * L
    const u = z / L
    const bow = Math.max(0, -u) // 1 at the bow: a slightly finer entry
    const taper = Math.max(0, 1 - u * u)
    const w = W * Math.pow(taper, 0.6) * (1 - 0.12 * bow) + 0.002
    const d = D * Math.pow(taper, 0.5)
    const h = H * Math.pow(taper, 0.3) + 0.012 * u * u // sheer: the ends rise
    for (let i = 0; i <= around; i++) {
      const a = (i / around) * Math.PI * 2
      const ca = Math.cos(a), sa = Math.sin(a)
      let x = w * ca
      let y: number
      if (sa >= 0) {
        y = h * Math.pow(sa, 0.5) // the deck: a low dome
        // Cockpit: a bowl pressed into the deck
        const cz = (z - COCKPIT.z) / (COCKPIT.length / 2)
        const cx = x / (w * COCKPIT.width + 0.0001)
        const inside = 1 - (cz * cz + cx * cx)
        if (inside > 0) y -= COCKPIT.depth * Math.sqrt(inside)
      } else y = -d * Math.pow(-sa, 0.8) // the hull: V-ish towards the keel
      positions.push(x, y, z)
    }
  }
  for (let j = 0; j < sections; j++)
    for (let i = 0; i < around; i++) {
      const a = j * (around + 1) + i, b = a + around + 1
      index.push(a, a + 1, b, a + 1, b + 1, b)
    }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geo.setIndex(new BufferAttribute(new Uint32Array(index), 1))
  geo.computeVertexNormals()
  return geo
}
