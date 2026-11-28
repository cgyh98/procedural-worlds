import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, BufferGeometry, Color, ShaderMaterial, Float32BufferAttribute, Group, Points, Vector3, type BufferAttribute } from 'three'
import { createGlowTexture } from '../../lib/glowTexture'
import { mulberry32 } from '../../lib/random'
import { useKeys } from '../disturbance/useKeys'
import { player } from '../../systems/player'
import { useDescent } from '../../descent/useDescent'
import { MOON_SKY_DIR } from './sky'
import { kayakCameraPose } from './kayakCamera'

// ─────────────────────────────────────────────────────────────────────────────
// The kayak: the disturbance at the surface (the human scale between the bay and the
// jellyfish). In real bioluminescent bays, night kayak tours leave trails of light:
// every stroke makes the dinoflagellates flash.
//
// It moves on the water plane only (y = the water level). It writes the shared
// player state, so the SAME excitation rule that lights plankton around the
// jellyfish lights the surface plankton around the kayak.
// Drawn as a SILHOUETTE: deep navy with only a thin moonlit rim (Fresnel), so the
// brightest thing in the frame is the water it stirs, not the person (art crit 11-28).
//   W / S  paddle forward / back     A / D  turn
// ─────────────────────────────────────────────────────────────────────────────

const TURN = 1.6 // radians per second
const PUSH = 3.2 // acceleration
const DRAG = 1.8
const camLook = new Vector3()
const forward = new Vector3()
const target = new Vector3()
const blade = new Vector3()
const SPARKS = 420 // pool of paddle sparks
const SPARK_LIFE = 1.3 // seconds
const drift = new Vector3()

type Props = {
  isWater: (x: number, z: number) => boolean // is there water at this point (at the current tide)?
  waterY: () => number // world height of the water surface right now
  groundY: (x: number, z: number) => number // world height of the terrain (keeps the camera out of the hills)
  downhill: (x: number, z: number, out: Vector3) => Vector3 // direction to deeper water
  start: Vector3 // where the kayak starts (in a lagoon)
}

export function Kayak({ isWater, waterY, groundY, downhill, start }: Props) {
  const group = useRef<Group>(null)
  const paddle = useRef<Group>(null)
  const keys = useKeys()
  // Start turned a little left of the moon: it hangs in the upper right third of the frame
  const yaw = useRef(Math.atan2(-MOON_SKY_DIR.x, -MOON_SKY_DIR.z) + 0.32)
  const stroke = useRef(0) // paddle phase (advances with speed)
  const velRef = useRef(new Vector3())
  const posRef = useRef<Vector3 | null>(null)

  // Paddle sparks: when a blade dips in, a little burst of flashing dinoflagellates
  // that spreads and fades (a pool of points reused round-robin)
  const sparksRef = useRef<Points>(null)
  const sparkState = useRef({ vel: new Float32Array(SPARKS * 3), age: new Float32Array(SPARKS).fill(SPARK_LIFE), next: 0, rand: mulberry32(5), lastSide: 0 })
  const sparkGeometry = useMemo(() => {
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(new Float32Array(SPARKS * 3), 3))
    geo.setAttribute('color', new Float32BufferAttribute(new Float32Array(SPARKS * 3), 3))
    return geo
  }, [])
  useEffect(() => () => sparkGeometry.dispose(), [sparkGeometry])
  const glow = useMemo(() => createGlowTexture(), [])
  const paint = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { uBase: { value: new Color('#070d22') }, uRim: { value: new Color('#9fb6e8') }, uMoon: { value: MOON_SKY_DIR.clone() } },
        vertexShader: /* glsl */ `
          varying vec3 vN;
          varying vec3 vV;
          void main() {
            vec4 world = modelMatrix * vec4(position, 1.0);
            vN = normalize(mat3(modelMatrix) * normal);
            vV = normalize(cameraPosition - world.xyz);
            gl_Position = projectionMatrix * viewMatrix * world;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uBase, uRim, uMoon;
          varying vec3 vN;
          varying vec3 vV;
          void main() {
            // a thin rim where the surface turns away from you AND faces the moon
            float rim = pow(1.0 - max(dot(vN, vV), 0.0), 3.0) * smoothstep(-0.2, 0.6, dot(vN, uMoon));
            gl_FragColor = vec4(uBase + uRim * rim * 0.55, 1.0);
            #include <colorspace_fragment>
          }
        `,
      }),
    [],
  )
  useEffect(() => () => paint.dispose(), [paint])

  // Be the player while the kayak is on the water: the plankton react to it
  useEffect(() => {
    player.active = true
    player.radius = 0.55 // a paddle stirs a smaller patch than the jellyfish's wake
    player.strength = 0.8
    player.shape = 'wake'
    return () => {
      player.active = false
    }
  }, [])

  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 0.05)
    if (!posRef.current) posRef.current = start.clone()
    const pos = posRef.current
    const vel = velRef.current
    const k = keys.current
    const pressed = (...codes: string[]) => (codes.some((c) => k.has(c)) ? 1 : 0)
    // While the journey plays on its own (the video), the kayak paddles a gentle curve
    const auto = useDescent.getState().autoplay
    const autoTurn = auto ? Math.sin(performance.now() * 0.0004) * 0.35 : 0
    yaw.current += (pressed('KeyA', 'ArrowLeft') - pressed('KeyD', 'ArrowRight') + autoTurn) * TURN * dt
    forward.set(-Math.sin(yaw.current), 0, -Math.cos(yaw.current))
    const thrust = auto ? 0.7 : pressed('KeyW', 'ArrowUp') - pressed('KeyS', 'ArrowDown')
    vel.addScaledVector(forward, thrust * PUSH * dt)
    vel.multiplyScalar(Math.exp(-DRAG * dt))

    // Only into water: try the full step, then sliding along the shore (x only, z only)
    const nx = pos.x + vel.x * dt
    const nz = pos.z + vel.z * dt
    if (isWater(nx, nz)) pos.set(nx, pos.y, nz)
    else if (isWater(nx, pos.z)) {
      pos.x = nx
      vel.z *= 0.5
    } else if (isWater(pos.x, nz)) {
      pos.z = nz
      vel.x *= 0.5
    } else vel.multiplyScalar(-0.3) // bumped the shore
    // The tide went out from under the kayak? It drifts downhill to deeper water.
    if (!isWater(pos.x, pos.z)) pos.addScaledVector(downhill(pos.x, pos.z, drift), dt * 1.5)
    pos.y = waterY()

    const speed = vel.length()
    player.position.set(pos.x, pos.y - 0.05, pos.z)
    player.velocity.copy(vel)
    player.speed = speed
    player.heading = yaw.current

    // The body: float on the water, bob a little, face the heading
    const g = group.current
    if (g) {
      g.position.set(pos.x, pos.y + 0.02 + Math.sin(performance.now() * 0.002) * 0.01, pos.z)
      g.rotation.set(0, yaw.current, Math.sin(stroke.current) * 0.06)
    }
    // Paddle: alternate strokes, faster the faster you go
    stroke.current += dt * (1.5 + speed * 5)
    if (paddle.current) paddle.current.rotation.set(Math.sin(stroke.current) * 0.5, 0, Math.sin(stroke.current) * 0.9)

    // ── Paddle sparks: a burst each time a blade dips (the stroke changes side) ──
    const sp = sparksRef.current
    if (sp && paddle.current) {
      const st = sparkState.current
      const side = Math.sign(Math.sin(stroke.current))
      const sPos = sp.geometry.attributes.position as BufferAttribute
      const sCol = sp.geometry.attributes.color as BufferAttribute
      if (side !== st.lastSide && speed > 0.15) {
        blade.set(0.36 * side, 0, 0)
        paddle.current.localToWorld(blade)
        for (let b = 0; b < 16; b++) {
          const i = st.next
          st.next = (st.next + 1) % SPARKS
          st.age[i] = 0
          const a = st.rand() * Math.PI * 2
          const r = 0.2 + st.rand() * 0.5
          sPos.setXYZ(i, blade.x + Math.cos(a) * 0.05, pos.y + 0.01, blade.z + Math.sin(a) * 0.05)
          st.vel[i * 3] = Math.cos(a) * r
          st.vel[i * 3 + 1] = 0
          st.vel[i * 3 + 2] = Math.sin(a) * r
        }
      }
      st.lastSide = side
      for (let i = 0; i < SPARKS; i++) {
        if (st.age[i] >= SPARK_LIFE) {
          sCol.setXYZ(i, 0, 0, 0)
          continue
        }
        st.age[i] += dt
        const life = 1 - st.age[i] / SPARK_LIFE
        sPos.setXYZ(i, sPos.getX(i) + st.vel[i * 3] * dt * life, pos.y + 0.01, sPos.getZ(i) + st.vel[i * 3 + 2] * dt * life)
        const b = life * life * 2.2
        sCol.setXYZ(i, 0.55 * b, 1.7 * b, 2.2 * b)
      }
      sPos.needsUpdate = true
      sCol.needsUpdate = true
    }

    // Follow camera, low over the water (the descent/journey owns it while moving between levels)
    if (useDescent.getState().phase !== 'idle') return
    kayakCameraPose(pos, yaw.current, target, camLook)
    camera.position.lerp(target, 1 - Math.exp(-3 * dt))
    camera.position.y = Math.max(camera.position.y, groundY(camera.position.x, camera.position.z) + 0.6, pos.y + 0.5)
    camera.lookAt(camLook)
  })

  // Parts: hull (long squashed ellipsoid), paddler (a small rounded body + head), paddle
  const part = (scale: [number, number, number], position: [number, number, number] = [0, 0, 0]) => (
    <group position={position}>
      <mesh material={paint} scale={scale}>
        <sphereGeometry args={[1, 20, 12]} />
      </mesh>
    </group>
  )
  return (
    <>
    <points ref={sparksRef} geometry={sparkGeometry} frustumCulled={false}>
      <pointsMaterial map={glow} vertexColors size={0.09} transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
    </points>
    <group ref={group}>
      {part([0.12, 0.05, 0.48])}
      {part([0.07, 0.11, 0.07], [0, 0.1, 0.04])}
      {part([0.045, 0.045, 0.045], [0, 0.23, 0.04])}
      <group ref={paddle} position={[0, 0.14, 0.02]}>
        {part([0.36, 0.008, 0.008])}
        {part([0.03, 0.005, 0.06], [0.36, 0, 0])}
        {part([0.03, 0.005, 0.06], [-0.36, 0, 0])}
      </group>
    </group>
    </>
  )
}
