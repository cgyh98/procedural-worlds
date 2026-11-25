import { useEffect, useRef, useState } from 'react'
import { SYNODIC, clock } from './clock'
import { score, type ScoreCurve } from './score'

// Draws every registered curve over one lunar month, with a playhead at the current
// time. A plain 2D canvas redrawn each animation frame: cheap, and it needs no React
// state for the moving playhead.
const H = 72

export function ScorePanel() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [curves, setCurves] = useState<ScoreCurve[]>(() => [...score.curves])
  useEffect(() => score.subscribe(() => setCurves([...score.curves])), [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let raf = 0
    const draw = () => {
      raf = requestAnimationFrame(draw)
      const dpr = window.devicePixelRatio || 1
      const w = canvas.clientWidth
      if (canvas.width !== w * dpr || canvas.height !== H * dpr) {
        canvas.width = w * dpr
        canvas.height = H * dpr
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, H)
      const pad = 6
      const x = (t: number) => (t / SYNODIC) * w
      const y = (v: number) => H - pad - v * (H - 2 * pad)

      // Night boundaries (faint) and the quarters (brighter)
      for (let n = 0; n <= SYNODIC; n++) {
        ctx.strokeStyle = 'rgba(127, 230, 255, 0.07)'
        ctx.beginPath()
        ctx.moveTo(x(n), 0)
        ctx.lineTo(x(n), H)
        ctx.stroke()
      }
      // Each curve, sampled every 2 px
      for (const c of curves) {
        ctx.strokeStyle = c.color
        ctx.lineWidth = 1.5
        ctx.beginPath()
        for (let px = 0; px <= w; px += 2) {
          const t = (px / w) * SYNODIC
          const v = Math.min(Math.max(c.fn(t), 0), 1)
          if (px === 0) ctx.moveTo(px, y(v))
          else ctx.lineTo(px, y(v))
        }
        ctx.stroke()
      }
      // Labels, stacked at the left
      ctx.font = '10px system-ui, sans-serif'
      curves.forEach((c, i) => {
        ctx.fillStyle = c.color
        ctx.fillText(c.label, 6, 12 + i * 12)
      })
      // Playhead
      const px = x(clock.t % SYNODIC)
      ctx.strokeStyle = 'rgba(255, 179, 71, 0.9)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(px, 0)
      ctx.lineTo(px, H)
      ctx.stroke()
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [curves])

  return <canvas ref={canvasRef} className="score" style={{ height: H }} title="The score: every system's curve over one lunar month (debug layer). Orange line = now." />
}
