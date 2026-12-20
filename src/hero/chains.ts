import { BufferAttribute, BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three'

// ─────────────────────────────────────────────────────────────────────────────
// Trailing chains with lag and drag (tentacles, oral arms, anything that streams)
//
// Each chain is a row of points. Every frame:
//   1. the first point is glued to its anchor (on the bell's rim, say),
//   2. every other point moves by Verlet integration: it keeps most of last frame's
//      motion (velocity = position − previous position, times a damping factor =
//      water drag) and gets a small push "down" (away from the bell) plus a sway,
//   3. then each point is pulled back to exactly SEGMENT away from the point before
//      it (a distance constraint), root to tip, twice.
// Because a point only ever follows its neighbour, the chain lags behind the anchor
// when the body turns or pulses, and the damping makes it settle like something
// moving through water instead of air. No physics engine.
// ─────────────────────────────────────────────────────────────────────────────

export interface Chains {
  count: number
  points: number
  segment: number
  pos: Float32Array // count × points × xyz, world space
  prev: Float32Array // last frame's positions (Verlet)
  ready: boolean
}

export function createChains(count: number, points: number, segment: number): Chains {
  return { count, points, segment, pos: new Float32Array(count * points * 3), prev: new Float32Array(count * points * 3), ready: false }
}

const acc = new Vector3()
const MOMENTUM = 0.35 // 0 = pure follow-the-leader (no swing), 1 = free Verlet (whips)

/**
 * Advance the chains one frame.
 * @param anchors   world-space root of every chain (count entries)
 * @param down      the direction the chain hangs towards (unit)
 * @param drag      0 = no damping, 1 = water like syrup (0.12 feels like a jellyfish)
 * @param sway      sideways wiggle amplitude
 */
export function stepChains(c: Chains, anchors: Vector3[], down: Vector3, dt: number, t: number, drag = 0.12, sway = 0.25, pull = 0.6) {
  const { pos, prev, points, segment } = c
  if (!c.ready) {
    // First frame: hang every chain straight along `down` from its anchor
    for (let i = 0; i < c.count; i++)
      for (let k = 0; k < points; k++) {
        const o = (i * points + k) * 3
        pos[o] = prev[o] = anchors[i].x + down.x * segment * k
        pos[o + 1] = prev[o + 1] = anchors[i].y + down.y * segment * k
        pos[o + 2] = prev[o + 2] = anchors[i].z + down.z * segment * k
      }
    c.ready = true
  }
  const keep = Math.exp(-drag * 60 * dt) // damping per frame, frame-rate independent
  // Push per frame, scaled so a point settles at `pull` units/second (terminal speed =
  // push / (1 − kept share)), whatever the frame rate. MOMENTUM is part of what is kept.
  const push = ((1 - keep * MOMENTUM) / MOMENTUM) * dt
  for (let i = 0; i < c.count; i++) {
    const o0 = i * points * 3
    pos[o0] = anchors[i].x
    pos[o0 + 1] = anchors[i].y
    pos[o0 + 2] = anchors[i].z
    const sx = Math.cos(i * 2.4), sz = Math.sin(i * 2.4) // this chain's sway direction
    for (let k = 1; k < points; k++) {
      const o = o0 + k * 3
      const f = k / points
      const s = Math.sin(t * 2.2 + i * 1.7 + k * 0.45) * sway * f
      acc.set(down.x * pull + sx * s, down.y * pull, down.z * pull + sz * s).multiplyScalar(push)
      // Verlet: new = pos + (pos − prev) × keep + acc
      const vx = (pos[o] - prev[o]) * keep, vy = (pos[o + 1] - prev[o + 1]) * keep, vz = (pos[o + 2] - prev[o + 2]) * keep
      prev[o] = pos[o]; prev[o + 1] = pos[o + 1]; prev[o + 2] = pos[o + 2]
      pos[o] += vx + acc.x; pos[o + 1] += vy + acc.y; pos[o + 2] += vz + acc.z
    }
    // Distance constraints, root → tip, two passes so the chain doesn't stretch
    for (let pass = 0; pass < 2; pass++)
      for (let k = 1; k < points; k++) {
        const o = o0 + k * 3, p = o - 3
        const dx = pos[o] - pos[p], dy = pos[o + 1] - pos[p + 1], dz = pos[o + 2] - pos[p + 2]
        const len = Math.hypot(dx, dy, dz) || 1
        pos[o] = pos[p] + (dx / len) * segment
        pos[o + 1] = pos[p + 1] + (dy / len) * segment
        pos[o + 2] = pos[p + 2] + (dz / len) * segment
      }
    // The constraint only moves the child, never the parent, so left alone Verlet reads every
    // correction as new speed and the chain flings itself sideways when the bell swims fast.
    // Keep only a share of it as momentum: enough to lag and curl, not enough to whip.
    for (let k = 1; k < points; k++) {
      const o = o0 + k * 3
      for (let q = o; q < o + 3; q++) prev[q] = pos[q] - (pos[q] - prev[q]) * MOMENTUM
    }
  }
}

// ── Drawing chains ───────────────────────────────────────────────────────────

/** Line segments: (points − 1) pieces per chain, with a root → tip colour gradient. */
export function createChainLines(c: Chains, root: Color, tip: Color) {
  const n = c.count * (c.points - 1) * 2
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(new Float32Array(n * 3), 3))
  const colors = new Float32Array(n * 3)
  const col = new Color()
  for (let i = 0; i < c.count; i++)
    for (let k = 0; k < c.points - 1; k++)
      for (let end = 0; end < 2; end++) {
        col.copy(root).lerp(tip, (k + end) / (c.points - 1))
        colors.set([col.r, col.g, col.b], ((i * (c.points - 1) + k) * 2 + end) * 3)
      }
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return geo
}

export function updateChainLines(geo: BufferGeometry, c: Chains) {
  const attr = geo.attributes.position as BufferAttribute
  const out = attr.array as Float32Array
  let v = 0
  for (let i = 0; i < c.count; i++)
    for (let k = 0; k < c.points - 1; k++)
      for (let end = 0; end < 2; end++) {
        const o = (i * c.points + k + end) * 3
        out[v++] = c.pos[o]; out[v++] = c.pos[o + 1]; out[v++] = c.pos[o + 2]
      }
  attr.needsUpdate = true
}

/**
 * Ribbons: each chain becomes a strip of triangles, 2 vertices per point, always
 * turned to face the camera (a billboard strip). `colorAt(f, edge)` paints it.
 */
export function createChainRibbons(c: Chains, colorAt: (f: number, edge: 0 | 1, out: Color) => void) {
  const verts = c.count * c.points * 2
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(new Float32Array(verts * 3), 3))
  const colors = new Float32Array(verts * 3)
  const col = new Color()
  const index: number[] = []
  for (let i = 0; i < c.count; i++)
    for (let k = 0; k < c.points; k++) {
      const f = k / (c.points - 1)
      for (let e = 0; e < 2; e++) {
        colorAt(f, e as 0 | 1, col)
        colors.set([col.r, col.g, col.b], ((i * c.points + k) * 2 + e) * 3)
      }
      if (k < c.points - 1) {
        const a = (i * c.points + k) * 2
        index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
      }
    }
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
  // Normals face the camera (set every frame), so lit materials never see a zero normal
  geo.setAttribute('normal', new Float32BufferAttribute(new Float32Array(verts * 3), 3))
  geo.setIndex(new BufferAttribute(new Uint32Array(index), 1))
  return geo
}

const tangent = new Vector3(), toCam = new Vector3(), across = new Vector3()

/** `widthAt(f, t)` = half-width at fraction f along the chain (t = time, for frills). */
export function updateChainRibbons(geo: BufferGeometry, c: Chains, cameraPos: Vector3, widthAt: (f: number) => number) {
  const attr = geo.attributes.position as BufferAttribute
  const out = attr.array as Float32Array
  const nAttr = geo.attributes.normal as BufferAttribute
  const nOut = nAttr.array as Float32Array
  const { pos, points } = c
  for (let i = 0; i < c.count; i++)
    for (let k = 0; k < points; k++) {
      const o = (i * points + k) * 3
      const a = (i * points + Math.max(0, k - 1)) * 3
      const b = (i * points + Math.min(points - 1, k + 1)) * 3
      tangent.set(pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]).normalize()
      toCam.set(cameraPos.x - pos[o], cameraPos.y - pos[o + 1], cameraPos.z - pos[o + 2]).normalize()
      across.crossVectors(tangent, toCam).normalize()
      const w = widthAt(k / (points - 1))
      const v = (i * points + k) * 6
      out[v] = pos[o] - across.x * w; out[v + 1] = pos[o + 1] - across.y * w; out[v + 2] = pos[o + 2] - across.z * w
      out[v + 3] = pos[o] + across.x * w; out[v + 4] = pos[o + 1] + across.y * w; out[v + 5] = pos[o + 2] + across.z * w
      nOut[v] = nOut[v + 3] = toCam.x; nOut[v + 1] = nOut[v + 4] = toCam.y; nOut[v + 2] = nOut[v + 5] = toCam.z
    }
  attr.needsUpdate = true
  nAttr.needsUpdate = true
}
