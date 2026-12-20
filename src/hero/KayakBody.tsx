import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, Group, Material, MeshBasicMaterial, ShaderMaterial, Vector3 } from 'three'
import { buildKayakHull, COCKPIT, KAYAK_BOW_Z } from './kayakGeometry'
import { paint, usePlate } from '../style/paint/paint'
import { createKayakHullMaterial } from './kayakShader'

// ─────────────────────────────────────────────────────────────────────────────
// The kayak body: a hero asset that only DRAWS. Something else (the atlas's Kayak
// controller, the gallery's idle path) writes the pose each frame; this component
// turns it into a boat that floats, pitches, banks and paddles:
//
//   PITCH: the bow lifts a little with speed and nods with the swell.
//   BANK:  the hull leans into turns. Turn rate is measured from how fast the yaw
//          changes, smoothed so a keyboard tap doesn't snap the boat over.
//   PADDLE: a double-blade paddle on a rhythmic stroke. The shaft rolls side to side
//          and sweeps back; a stroke "dips" when the roll changes sign, and `onDip`
//          fires with the blade's world position and side (±1), alternating left /
//          right, so the water can answer with a swirl of light.
//
// Materials are optional: by default the hull shader (dark, wet, moon-lit, glowing
// gunwale, warm bow). The look-dev gallery passes its own styled materials.
// ─────────────────────────────────────────────────────────────────────────────

export interface KayakPose {
  position: Vector3 // on the water surface
  yaw: number // heading, radians around y; 0 faces −z
  speed: number
  paddling: boolean // false = the paddle rests across the deck
}

export interface KayakMaterials {
  hull?: Material
  paddle?: Material
  accent?: Material // the bow light (a small emissive mesh); omit to use the shader's own glow
}

interface Props {
  pose: KayakPose
  materials?: KayakMaterials
  onDip?: (side: 1 | -1, worldPos: Vector3) => void
  /** How lit the hull is (0 new moon … 1 full moon), read each frame */
  exposure?: () => number
  /** Extra excitation glow on the gunwale (0…1), read each frame */
  excite?: () => number
}

export const PADDLE_HALF = 0.39
const DEFAULT_LIGHT = new Vector3(-0.42, 0.09, -0.9).normalize()
const blade = new Vector3()

function setUniform(mat: Material | undefined, name: string, value: number) {
  const u = (mat as ShaderMaterial | undefined)?.uniforms
  if (u && u[name]) u[name].value = value
}

export function KayakBody({ pose, materials, onDip, exposure, excite }: Props) {
  const group = useRef<Group>(null)
  const paddle = useRef<Group>(null)
  const stroke = useRef(0)
  const lastSide = useRef(0)
  const prevYaw = useRef<number | null>(null)
  const turnRate = useRef(0)
  const roll = useRef(0), pitch = useRef(0)
  const lastDip = useRef(-99) // when a blade last dipped (the stroke's pulse starts there)

  const hullGeo = useMemo(() => buildKayakHull(), [])
  const defaultHull = useMemo(
    () =>
      createKayakHullMaterial({
        base: new Color('#0f1a3a'), // deep navy, a shade lighter than the water
        moon: new Color('#bcd0ff'),
        gunwale: new Color(0.5, 1.8, 1.6), // the tentacle green (glowPalette)
        accent: new Color('#f2a48a'), // peach: the one warm note
        bowZ: KAYAK_BOW_Z,
        lightDir: DEFAULT_LIGHT,
      }),
    [],
  )
  // The paddler and paddle: the same shader and the SAME uniform objects (so every per-frame
  // value reaches both), marked as part 1 and without the bow glow
  const defaultFigure = useMemo(() => {
    const m = defaultHull.clone()
    m.uniforms = { ...defaultHull.uniforms, uPart: { value: 1 }, uAccentAmount: { value: 0 } }
    return m
  }, [defaultHull])
  const defaultAccent = useMemo(() => new MeshBasicMaterial({ color: new Color('#f2a48a').multiplyScalar(2.6), toneMapped: false }), [])
  useEffect(() => () => { hullGeo.dispose(); defaultHull.dispose(); defaultFigure.dispose(); defaultAccent.dispose() }, [hullGeo, defaultHull, defaultFigure, defaultAccent])
  // In the atlas, the default hull and figure take the painted night ('hull' rule: drawn like
  // the painted jellyfish, with a pulse of light from the paddler at each stroke). The look-dev
  // gallery has no plate, so there they keep this file's own shader.
  const plate = usePlate()
  const hull = materials?.hull ?? paint(defaultHull, 'hull', plate)
  const figure = materials ? hull : paint(defaultFigure, 'hull', plate)
  const paddleMat = materials?.paddle ?? figure
  const accent = materials?.accent ?? defaultAccent

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05)
    const t = clock.elapsedTime
    const g = group.current
    if (!g) return

    // Turn rate from the yaw change, smoothed (for banking)
    if (prevYaw.current === null) prevYaw.current = pose.yaw
    let dYaw = pose.yaw - prevYaw.current
    dYaw = Math.atan2(Math.sin(dYaw), Math.cos(dYaw)) // wrap to −π…π
    prevYaw.current = pose.yaw
    const rate = dt > 0 ? dYaw / dt : 0
    turnRate.current += (rate - turnRate.current) * (1 - Math.exp(-5 * dt))

    // Stroke rhythm: faster the faster you go; the paddle rests when not paddling
    const paddling = pose.paddling && pose.speed > 0.08
    if (paddling) stroke.current += dt * (1.6 + pose.speed * 4.5)
    const s = Math.sin(stroke.current)

    // Float, pitch and bank
    const bob = Math.sin(t * 1.9) * 0.008 + Math.sin(t * 3.1 + 1) * 0.004
    const targetPitch = -0.05 * Math.min(pose.speed / 2, 1) + Math.sin(t * 1.1) * 0.02 + (paddling ? Math.cos(stroke.current) * 0.012 : 0)
    const targetRoll = -turnRate.current * 0.16 + (paddling ? s * 0.05 : 0) + Math.sin(t * 1.4) * 0.012
    pitch.current += (targetPitch - pitch.current) * (1 - Math.exp(-6 * dt))
    roll.current += (targetRoll - roll.current) * (1 - Math.exp(-6 * dt))
    g.position.set(pose.position.x, pose.position.y + 0.012 + bob, pose.position.z)
    g.rotation.set(pitch.current, pose.yaw, roll.current, 'YXZ')

    // The paddle: roll side to side, sweep back on the pulling side
    const p = paddle.current
    if (p) {
      if (paddling) p.rotation.set(Math.sin(stroke.current + Math.PI / 2) * 0.35, Math.cos(stroke.current) * 0.3, s * 0.85)
      else p.rotation.set(0, 0.35, 0.12) // resting across the deck, slightly askew
      const side = s > 0 ? 1 : -1
      if (paddling && side !== lastSide.current && onDip) {
        blade.set(PADDLE_HALF * side, 0, 0)
        p.localToWorld(blade)
        onDip(side as 1 | -1, blade)
      }
      if (paddling && side !== lastSide.current) lastDip.current = t
      lastSide.current = paddling ? side : 0
    }

    setUniform(hull, 'uTime', t)
    setUniform(hull, 'uExposure', exposure ? exposure() : 1)
    setUniform(hull, 'uExcite', excite ? excite() : Math.min(1, pose.speed / 2))
    if (paddleMat !== hull && paddleMat !== figure) setUniform(paddleMat, 'uTime', t)
    // The pulse: how long since the last stroke, and where the paddler's chest is now
    setUniform(hull, 'uStrokeAge', t - lastDip.current)
    const heart = (hull as ShaderMaterial).uniforms?.uHeart?.value as Vector3 | undefined
    if (heart) g.localToWorld(heart.set(0, 0.09, COCKPIT.z + 0.02))
  })

  const cockpitZ = COCKPIT.z
  return (
    <group ref={group}>
      <mesh geometry={hullGeo} material={hull} />
      {/* The coaming: the raised rim around the cockpit */}
      <mesh position={[0, 0.024, cockpitZ]} rotation={[Math.PI / 2, 0, 0]} scale={[0.6, 1, 1]} material={hull}>
        <torusGeometry args={[0.1, 0.005, 8, 32]} />
      </mesh>
      {/* The paddler: an abstract figure sitting in the cockpit */}
      <mesh position={[0, 0.07, cockpitZ + 0.02]} scale={[0.055, 0.075, 0.045]} material={figure}>
        <sphereGeometry args={[1, 16, 12]} />
      </mesh>
      <mesh position={[0, 0.165, cockpitZ + 0.02]} material={figure}>
        <sphereGeometry args={[0.032, 14, 10]} />
      </mesh>
      {/* The bow light */}
      <mesh position={[0, 0.028, KAYAK_BOW_Z + 0.03]} material={accent}>
        <sphereGeometry args={[0.012, 10, 8]} />
      </mesh>
      {/* The paddle: a shaft with a blade at each end */}
      <group ref={paddle} position={[0, 0.125, cockpitZ + 0.03]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={paddleMat}>
          <cylinderGeometry args={[0.006, 0.006, PADDLE_HALF * 2, 8]} />
        </mesh>
        <mesh position={[PADDLE_HALF, 0, 0]} scale={[0.07, 0.009, 0.045]} material={paddleMat}>
          <sphereGeometry args={[1, 12, 8]} />
        </mesh>
        <mesh position={[-PADDLE_HALF, 0, 0]} scale={[0.07, 0.009, 0.045]} material={paddleMat}>
          <sphereGeometry args={[1, 12, 8]} />
        </mesh>
      </group>
    </group>
  )
}
