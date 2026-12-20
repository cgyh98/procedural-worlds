import { Float32BufferAttribute, type BufferGeometry } from 'three'

// For the painted night ('cave' rule): how far each face is below a roof, in voxels
// (0 = open water above it). Under a roof, the rock is lit by the life inside the cave.
// It becomes the `vpData` attribute (one number per vertex), read in the shader as `vpD`.
//
// For every column of the grid, remember the heights of its downward faces (ceilings);
// a face is sheltered if the water in front of it has a ceiling somewhere above.
export function underRoof(geo: BufferGeometry) {
  const p = geo.getAttribute('position'), n = geo.getAttribute('normal')
  const out = new Float32Array(p.count)
  if (p.count < 4) return new Float32BufferAttribute(out, 1)
  const size = Math.max(Math.abs(p.getX(1) - p.getX(0)), Math.abs(p.getY(1) - p.getY(0)), Math.abs(p.getZ(1) - p.getZ(0)))
  const cell = (v: number) => Math.floor(v / size)
  const key = (x: number, z: number) => (cell(x) + 4096) * 8192 + cell(z) + 4096
  // centre of the face starting at vertex i, pushed half a voxel into the water
  const front = (i: number) => {
    let x = 0, y = 0, z = 0
    for (let k = 0; k < 4; k++) { x += p.getX(i + k) / 4; y += p.getY(i + k) / 4; z += p.getZ(i + k) / 4 }
    return [x + (n.getX(i) * size) / 2, y + (n.getY(i) * size) / 2, z + (n.getZ(i) * size) / 2]
  }
  const ceilings = new Map<number, number[]>()
  for (let i = 0; i < p.count; i += 4) {
    if (n.getY(i) > -0.5) continue
    const [x, y, z] = front(i)
    if (y < size) continue // the underside of the whole block
    const k = key(x, z)
    const list = ceilings.get(k)
    if (list) list.push(y)
    else ceilings.set(k, [y])
  }
  for (let i = 0; i < p.count; i += 4) {
    const [x, y, z] = front(i)
    let roof = 0
    for (const c of ceilings.get(key(x, z)) ?? []) if (c >= y - size * 0.1) roof = Math.max(roof, (c - y) / size + 1)
    for (let k = 0; k < 4; k++) out[i + k] = roof
  }
  return new Float32BufferAttribute(out, 1)
}
