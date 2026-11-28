import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, BackSide, CanvasTexture, Color, Mesh, ShaderMaterial, SRGBColorSpace, type Sprite } from 'three'
import { Stars } from '../atmosphere/Stars'
import { createGlowTexture } from '../../lib/glowTexture'
import { useWorld } from '../../store/useWorld'
import { clock, isWaxing } from '../../clock/clock'
import { MOON_SKY_DIR } from './sky'

// The sky over the bay at night: a dark gradient dome, stars, and the moon at the
// phase the clock says (the conductor, seen from the water). The moon is a flat disc
// drawn on a canvas with the same terminator maths as the timeline's moon icon: the lit
// half circle, then half an ellipse of width r·|2·lit − 1| that adds or removes light.
const MOON_DISTANCE = 160

function drawMoon(ctx: CanvasRenderingContext2D, lit: number, waxing: boolean) {
  const s = ctx.canvas.width
  const r = s * 0.42
  const c = s / 2
  ctx.clearRect(0, 0, s, s)
  ctx.fillStyle = 'rgba(30, 38, 60, 0.85)' // the unlit side (earthshine)
  ctx.beginPath()
  ctx.arc(c, c, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#eef2fb'
  const side = waxing ? 1 : -1 // waxing: lit on the right
  // lit half circle
  ctx.beginPath()
  ctx.arc(c, c, r, -Math.PI / 2, Math.PI / 2, side < 0)
  ctx.fill()
  // terminator: half an ellipse, lit (gibbous) or dark (crescent)
  const rx = r * Math.abs(2 * lit - 1)
  ctx.fillStyle = lit > 0.5 ? '#eef2fb' : 'rgba(30, 38, 60, 1)'
  ctx.beginPath()
  ctx.ellipse(c, c, rx, r, 0, -Math.PI / 2, Math.PI / 2, lit > 0.5 ? side > 0 : side < 0)
  ctx.fill()
}

export function NightSky() {
  const dome = useRef<Mesh>(null)
  const material = useMemo(
    () =>
      new ShaderMaterial({
        side: BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { uHorizon: { value: new Color('#1a3263') }, uZenith: { value: new Color('#02040f') }, uMoon: { value: MOON_SKY_DIR.clone() } },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uHorizon, uZenith, uMoon;
          varying vec3 vDir;
          void main() {
            float up = clamp(vDir.y, 0.0, 1.0);
            vec3 col = mix(uHorizon, uZenith, pow(up, 0.5));
            // the sky is lightest around the moon: the frame's light source
            col += vec3(0.10, 0.14, 0.24) * pow(max(dot(normalize(vDir), uMoon), 0.0), 6.0);
            gl_FragColor = vec4(col, 1.0);
            #include <colorspace_fragment>
          }
        `,
      }),
    [],
  )
  useEffect(() => () => material.dispose(), [material])

  // The moon's face: a canvas texture, redrawn when the phase moves noticeably
  const { canvas, texture } = useMemo(() => {
    const cv = document.createElement('canvas')
    cv.width = cv.height = 128
    const tex = new CanvasTexture(cv)
    tex.colorSpace = SRGBColorSpace
    return { canvas: cv, texture: tex }
  }, [])
  useEffect(() => () => texture.dispose(), [texture])
  const glow = useMemo(() => createGlowTexture(), [])
  const drawn = useRef({ lit: -1, waxing: true })
  const haloRef = useRef<Sprite>(null)
  const moonRef = useRef<Sprite>(null)

  useFrame(({ camera }) => {
    dome.current?.position.copy(camera.position)
    const lit = useWorld.getState().moonPhase
    const waxing = isWaxing(clock.t)
    if (Math.abs(lit - drawn.current.lit) > 0.01 || waxing !== drawn.current.waxing) {
      const ctx = canvas.getContext('2d')
      if (ctx) drawMoon(ctx, lit, waxing)
      const face = moonRef.current?.material.map
      if (face) face.needsUpdate = true
      drawn.current = { lit, waxing }
    }
    if (haloRef.current) haloRef.current.material.opacity = 0.1 + 0.4 * lit
  })

  const moonPos = MOON_SKY_DIR.clone().multiplyScalar(MOON_DISTANCE).toArray() as [number, number, number]
  return (
    <>
      <mesh ref={dome} material={material} renderOrder={-3} frustumCulled={false}>
        <sphereGeometry args={[180, 32, 16]} />
      </mesh>
      <Stars radius={150} count={1400} upperOnly />
      <sprite ref={moonRef} position={moonPos} scale={[7, 7, 1]} renderOrder={-1}>
        <spriteMaterial map={texture} transparent depthWrite={false} fog={false} />
      </sprite>
      <sprite ref={haloRef} position={moonPos} scale={[26, 26, 1]} renderOrder={-2}>
        <spriteMaterial map={glow} color="#bcd0ff" transparent opacity={0.3} depthWrite={false} blending={AdditiveBlending} fog={false} />
      </sprite>
    </>
  )
}
