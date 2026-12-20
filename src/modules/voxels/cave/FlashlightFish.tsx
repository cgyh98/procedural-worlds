import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute, InstancedMesh, Line, LineBasicMaterial, Object3D, Points, Vector3, type BufferAttribute } from 'three'
import { clock } from '../../../clock/clock'
import { score } from '../../../clock/score'
import { player } from '../../../systems/player'
import { mulberry32 } from '../../../lib/random'
import { createGlowTexture } from '../../../lib/glowTexture'
import { usePaint } from '../../../style/paint/paint'
import { fishOut } from './schedule'

// ─────────────────────────────────────────────────────────────────────────────
// Flashlight fish: a small school with a schedule (modules 19–20: species, schedules)
//
// Each fish has a dark body and two light organs under its eyes. In the real fish the
// light comes from bacteria living in those organs; the fish "blinks" by covering them.
//
// SCHEDULE: schedule.ts says how much of the school should be out (0 … 1) from the
// clock (time of night + moon). Each fish has its own threshold, so they leave one by
// one rather than all at once. A fish moves along a path: s = 0 in the chamber,
// s = 1 outside the entrance (via tunnel A). In the chamber they mill in a small
// circle; outside they roam in wider loops.
//
// BLINK: every few seconds a fish covers its lights for a fraction of a second.
// BLINK AND RUN: if you swim at them fast, they switch their lights off and dart away
// (the real escape trick). Swim slowly and they keep their lights on around you:
// "speed as a choice" from the design.
// ─────────────────────────────────────────────────────────────────────────────

const COUNT = 14
const ORGAN = new Color(0.8, 2.2, 2.4) // blue-white light organs (toneMapped off → blooms)
const BODY = new Color('#0b1a33')

type Fish = {
  s: number // 0 chamber … 1 outside
  threshold: number // leaves when fishOut() rises above this
  angle: number
  turn: number // radians per second while milling / roaming
  radius: number
  bob: number
  offset: Vector3 // personal offset while in the tunnel
  pos: Vector3
  vel: Vector3
  blinkIn: number // seconds until the next blink
  blinkOff: number // seconds left with lights covered (blink)
  scared: number // seconds left with lights off after you startled them
  flee: Vector3
}

export function FlashlightFish({ path, debug }: { path: Vector3[]; debug: boolean }) {
  const bodies = useRef<InstancedMesh>(null)
  const organs = useRef<Points>(null)
  const fish = useRef<Fish[] | null>(null)
  const dummy = useMemo(() => new Object3D(), [])
  const tmp = useMemo(() => ({ target: new Vector3(), away: new Vector3(), right: new Vector3(), fwd: new Vector3(), up: new Vector3(0, 1, 0) }), [])

  // The schedule on the score (debug): a comb of nights, with a gap around full moon
  useEffect(() => score.register({ id: 'fish', label: 'flashlight fish out', color: '#9ff3ff', fn: fishOut }), [])

  // Path helpers: the polyline chamber → tunnel mouth → outside, parametrised 0 … 1
  const lengths = useMemo(() => {
    const segs = path.slice(1).map((p, i) => p.distanceTo(path[i]))
    const total = segs.reduce((a, b) => a + b, 0)
    return { segs, total }
  }, [path])
  const pointOnPath = (s: number, out: Vector3) => {
    let d = s * lengths.total
    for (let i = 0; i < lengths.segs.length; i++) {
      if (d <= lengths.segs[i] || i === lengths.segs.length - 1) return out.copy(path[i]).lerp(path[i + 1], Math.min(d / lengths.segs[i], 1))
      d -= lengths.segs[i]
    }
    return out.copy(path[path.length - 1])
  }

  const organGeometry = useMemo(() => {
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(new Float32Array(COUNT * 2 * 3), 3))
    geo.setAttribute('color', new Float32BufferAttribute(new Float32Array(COUNT * 2 * 3), 3))
    return geo
  }, [])
  useEffect(() => () => organGeometry.dispose(), [organGeometry])
  // Debug: the route they swim (chamber → tunnel → outside)
  const pathLine = useMemo(() => new Line(new BufferGeometry().setFromPoints(path), new LineBasicMaterial({ color: '#ffb347' })), [path])
  useEffect(() => () => pathLine.geometry.dispose(), [pathLine])
  const texture = useMemo(() => createGlowTexture(), [])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    if (!fish.current) {
      const rand = mulberry32(19)
      fish.current = Array.from({ length: COUNT }, (_, i) => ({
        s: 0,
        threshold: 0.08 + (i / COUNT) * 0.8,
        angle: rand() * Math.PI * 2,
        turn: (0.5 + rand() * 0.6) * (rand() < 0.5 ? -1 : 1),
        radius: 0.6 + rand() * 0.6,
        bob: rand() * 10,
        offset: new Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.7),
        pos: path[0].clone().add(new Vector3(rand() - 0.5, 0, rand() - 0.5)),
        vel: new Vector3(),
        blinkIn: 1 + rand() * 5,
        blinkOff: 0,
        scared: 0,
        flee: new Vector3(),
      }))
    }
    const out = fishOut(clock.t)
    const b = bodies.current
    const o = organs.current
    if (!b || !o) return
    const opos = o.geometry.attributes.position as BufferAttribute
    const ocol = o.geometry.attributes.color as BufferAttribute
    const { target, away, right, fwd, up } = tmp

    fish.current.forEach((f, i) => {
      // Schedule → where along the path this fish should be
      const goal = out > f.threshold ? 1 : 0
      f.s += Math.sign(goal - f.s) * Math.min(Math.abs(goal - f.s), dt * 0.09)
      f.angle += f.turn * dt
      pointOnPath(f.s, target)
      // Mill in the chamber / roam outside / keep a loose formation in the tunnel
      const inside = 1 - Math.min(f.s / 0.08, 1)
      const outside = Math.max((f.s - 0.92) / 0.08, 0)
      const wide = f.radius * (inside * 1 + outside * 4)
      target.x += Math.cos(f.angle) * wide + f.offset.x * (1 - inside - outside)
      target.z += Math.sin(f.angle) * wide + f.offset.z * (1 - inside - outside)
      target.y += Math.sin(f.bob + f.angle * 1.3) * (0.3 + outside * 0.6) + f.offset.y * 0.5

      // Startled: you swim close and fast → lights off, dart away from you
      away.subVectors(f.pos, player.position)
      const d = away.length()
      if (player.active && d < 3.5 && player.speed > 2.5 && f.scared <= 0) {
        f.scared = 1.6
        f.flee.copy(away).normalize().multiplyScalar(4)
      }
      f.scared = Math.max(0, f.scared - dt)
      f.flee.multiplyScalar(Math.exp(-2 * dt))

      // Steer: a spring towards the target, plus the flee push
      f.vel.lerp(target.sub(f.pos).multiplyScalar(1.6).add(f.flee), Math.min(1, dt * 3))
      f.pos.addScaledVector(f.vel, dt)

      // Body: point along the velocity
      dummy.position.copy(f.pos)
      fwd.copy(f.vel)
      if (fwd.lengthSq() > 1e-4) fwd.normalize()
      else fwd.set(0, 0, 1)
      dummy.lookAt(target.copy(f.pos).add(fwd))
      dummy.scale.set(0.1, 0.085, 0.3) // small, long along z (the swim direction)
      dummy.updateMatrix()
      b.setMatrixAt(i, dummy.matrix)

      // Blink: covered for 0.15 s every 2–6 s
      f.blinkIn -= dt
      if (f.blinkIn <= 0) {
        f.blinkOff = 0.15
        f.blinkIn = 2 + ((i * 7.3 + f.angle) % 4)
      }
      f.blinkOff = Math.max(0, f.blinkOff - dt)
      const light = f.blinkOff > 0 || f.scared > 0 ? 0 : 1

      // Two organs just under and in front of the eyes
      right.crossVectors(fwd, up).normalize()
      for (let e = 0; e < 2; e++) {
        const side = e === 0 ? 1 : -1
        const k = i * 2 + e
        opos.setXYZ(k, f.pos.x + fwd.x * 0.2 + right.x * 0.07 * side, f.pos.y - 0.03, f.pos.z + fwd.z * 0.2 + right.z * 0.07 * side)
        ocol.setXYZ(k, ORGAN.r * light, ORGAN.g * light, ORGAN.b * light)
      }
    })
    b.instanceMatrix.needsUpdate = true
    opos.needsUpdate = true
    ocol.needsUpdate = true
  })

  // The painted night: dark painted bodies, light organs as soft points
  const paintBody = usePaint('body')
  const paintOrgans = usePaint('dab')

  return (
    <>
      <instancedMesh ref={bodies} args={[undefined, undefined, COUNT]} frustumCulled={false}>
        {/* A small elongated body: a sphere squashed along x/y, long along z */}
        <sphereGeometry args={[1, 10, 8]} />
        <meshStandardMaterial ref={paintBody} color={BODY} roughness={0.6} />
      </instancedMesh>
      <points ref={organs} geometry={organGeometry} frustumCulled={false}>
        <pointsMaterial ref={paintOrgans} map={texture} vertexColors size={0.28} transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </points>
      {debug && <primitive object={pathLine} />}
    </>
  )
}
