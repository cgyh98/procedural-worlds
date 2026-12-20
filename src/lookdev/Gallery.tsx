import { useEffect, useMemo, useState } from 'react'
import { Leva, useControls } from 'leva'
import { MiniView, VIEW_IDS, VIEW_INFO, type ViewId } from './MiniView'
import { PALETTES, PALETTE_IDS, TECHNIQUES, VELVET_DEFAULTS, type LookStyle, type PaletteId, type VelvetSettings } from './styles'
import { stillness } from './stillness'
import { PlanetDiorama } from './dioramas/PlanetDiorama'
import { SurfaceDiorama } from './dioramas/SurfaceDiorama'
import { DiveDiorama } from './dioramas/DiveDiorama'
import '@fontsource/outfit/400.css'
import '@fontsource/outfit/500.css'
import '@fontsource/ibm-plex-mono/400.css'
import './lookdev.css'

// Starting cameras (the surface and dive dioramas take over with their follow cams)
const CAMERAS: Record<ViewId, [number, number, number]> = {
  planet: [0, 0.6, 4.2],
  surface: [3.4, 1.6, 3.5],
  dive: [0, 1.4, 6.7],
}

function Diorama({ view, style, atlas }: { view: ViewId; style: LookStyle; atlas: boolean }) {
  if (view === 'planet') return <PlanetDiorama style={style} />
  if (view === 'surface') return <SurfaceDiorama style={style} atlasMaterials={atlas} />
  return <DiveDiorama style={style} atlasMaterials={atlas} />
}

function Card({ view, style, expanded, atlas, onClick }: { view: ViewId; style: LookStyle; expanded: boolean; atlas: boolean; onClick: () => void }) {
  return (
    <figure className={expanded ? 'ld-card expanded' : 'ld-card'} style={{ ['--ld-accent' as string]: style.palette.ramp[0] }} onClick={expanded ? undefined : onClick}>
      <MiniView style={style} view={view} camera={CAMERAS[view]}>
        <Diorama view={view} style={style} atlas={atlas} />
      </MiniView>
      <figcaption>
        <strong>{VIEW_INFO[view].title}</strong>
        <span>{VIEW_INFO[view].subject}</span>
        <em>{style.palette.name}</em>
      </figcaption>
      {expanded && (
        <button className="ld-close" onClick={onClick} aria-label="close">
          ✕ close (Esc)
        </button>
      )}
    </figure>
  )
}

// The atlas's panel colours (same values as LEVA_THEME in App.tsx, which the gallery doesn't import)
const PANEL_THEME = {
  colors: { elevation1: '#060e1c', elevation2: 'rgba(6, 14, 28, 0.92)', elevation3: '#0f2036', accent1: '#2f8fae', accent2: '#4fb8d8', accent3: '#7fe6ff', highlight1: '#5d7488', highlight2: '#9fb8cc', highlight3: '#e6f4ff', vivid1: '#f2dca0' },
  sizes: { controlWidth: '158px' },
}

/** The sliders (leva, like the atlas). They shape the light and are shared by every palette. */
function useVelvetSettings(): VelvetSettings {
  const d = VELVET_DEFAULTS
  return useControls('Velvet', {
    day: { label: 'daylight', value: d.day, min: 0, max: 1, step: 0.01, hint: 'Planet only: sunlight on the day side. 0 leaves the whole planet in the dark, with just the coasts glowing. The two blue palettes have no day side, so it does nothing there.' },
    moon: { label: 'moon phase', value: d.moon, min: 0, max: 1, step: 0.01, hint: '0 = new moon, 1 = full. The moon gives calm things their thin rim. The fuller it is, the harder the glow is to see, as in real bays.' },
    rest: { label: 'rest light', value: d.rest, min: 0, max: 1, step: 0.01, hint: 'How far moonlight alone lifts a surface through the painted bands. Below 1 ÷ bands everything calm stays in the darkest one.' },
    lift: { value: d.lift, min: 0, max: 1.5, step: 0.01, hint: 'How far a full disturbance lifts a surface through the bands. 0 = the glow no longer lights its surroundings.' },
    bands: { value: d.bands, min: 2, max: 6, step: 1, hint: 'How many flat tones the light is cut into. Fewer = more graphic, more = softer.' },
    warmth: { label: 'warm from', value: d.warmth, min: 0.35, max: 1, step: 0.01, hint: 'The excitation where the glow turns from cool to peach. Lower = more warm light.' },
    grain: { value: d.grain, min: 0, max: 0.4, step: 0.01, hint: 'Paper grain in the calm areas. It disappears where there is glow.' },
    bloom: { value: d.bloom, min: 0, max: 2, step: 0.05, hint: 'How much the brightest strokes bleed light. Only the glow is bright enough to bloom.' },
  })
}

type Layout = 'views' | 'palettes'
const asPalette = (v: string | null) => (PALETTE_IDS as string[]).includes(v ?? '') ? (v as PaletteId) : null
const asView = (v: string | null) => (VIEW_IDS as string[]).includes(v ?? '') ? (v as ViewId) : null

/**
 * The look-dev gallery: Velvet Painted Night in several palettes. Two layouts:
 *   views: one palette, its 3 views side by side (3 canvases)
 *   palettes: one view in all 6 palettes (6 canvases), to compare colour alone
 * Click a picture to expand it fullscreen.
 */
export function Gallery() {
  // URL parameters so a look can be linked: /?lookdev=true&palette=natural&layout=palettes&view=planet
  const params = new URLSearchParams(window.location.search)
  const [paletteId, setPaletteId] = useState<PaletteId>(asPalette(params.get('palette')) ?? 'natural')
  const [layout, setLayout] = useState<Layout>(params.get('layout') === 'palettes' ? 'palettes' : 'views')
  const [view, setView] = useState<ViewId>(asView(params.get('view')) ?? 'planet')
  const [expanded, setExpanded] = useState<ViewId | null>(asView(params.get('expand')))
  const [still, setStill] = useState(params.get('still') === 'true')
  useEffect(() => {
    stillness.hold = still
  }, [still])
  // M: draw the hero bodies with the atlas's OWN materials (hull shader, bell membrane) instead
  const [atlas, setAtlas] = useState(params.get('materials') === 'atlas')

  const settings = useVelvetSettings()
  const styles = useMemo(
    () => Object.fromEntries(PALETTE_IDS.map((id) => [id, { palette: PALETTES[id], settings }])) as Record<PaletteId, LookStyle>,
    [settings],
  )
  const palette = PALETTES[paletteId]

  // Keys: 1–6 pick a palette, C compares them all, V changes the compared view, H holds still, Esc closes
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return // typing in a slider
      const key = e.key.toLowerCase()
      const n = Number(e.key)
      if (n >= 1 && n <= PALETTE_IDS.length) { setPaletteId(PALETTE_IDS[n - 1]); setLayout('views') }
      if (key === 'escape') setExpanded(null)
      if (key === 'c') { setExpanded(null); setLayout((l) => (l === 'palettes' ? 'views' : 'palettes')) }
      if (key === 'v') setView((v) => VIEW_IDS[(VIEW_IDS.indexOf(v) + 1) % VIEW_IDS.length])
      if (key === 'h') setStill((h) => !h)
      if (key === 'm') setAtlas((a) => !a)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="ld" style={{ ['--ld-bg' as string]: palette.deep, ['--ld-accent' as string]: palette.ramp[0], ['--ld-accent2' as string]: palette.ramp[3] }}>
      <header className="ld-header">
        <a className="ld-back" href={window.location.pathname}>← atlas</a>
        <h1>Velvet palettes</h1>
        <nav className="ld-tabs">
          {PALETTE_IDS.map((id, i) => (
            <button key={id} className={id === paletteId ? 'on' : ''} onClick={() => { setPaletteId(id); setLayout('views') }} title={PALETTES[id].idea}>
              <kbd>{i + 1}</kbd> {PALETTES[id].name}
            </button>
          ))}
        </nav>
        <button className={layout === 'palettes' ? 'ld-layout on' : 'ld-layout'} onClick={() => setLayout(layout === 'palettes' ? 'views' : 'palettes')} title="C: one view in all the palettes">
          compare palettes (C)
        </button>
        {layout === 'palettes' && (
          <button className="ld-layout" onClick={() => setView(VIEW_IDS[(VIEW_IDS.indexOf(view) + 1) % VIEW_IDS.length])} title="V: planet, lagoon surface, underwater">
            next view (V)
          </button>
        )}
        <button className={atlas ? 'ld-layout on' : 'ld-layout'} onClick={() => setAtlas((a) => !a)} title="M: the kayak and jellyfish in the atlas's current materials">
          atlas materials (M)
        </button>
      </header>

      {/* Always reachable, also over a fullscreen view: hold still to see the calm, release to disturb */}
      <button className={still ? 'ld-still on' : 'ld-still'} onClick={() => setStill((h) => !h)} title="H: stop the kayak, the jellyfish and the moon, and watch the light fade">
        {still ? '● held still · release (H)' : '○ hold still (H)'}
      </button>
      {/* Hidden while comparing, so it doesn't cover a palette; the values still apply.
          Invisible, not removed: leva measures its own height and would stay at 0 */}
      <div className="ld-panel" style={{ visibility: layout === 'palettes' && !expanded ? 'hidden' : 'visible' }}>
        <Leva fill titleBar={false} theme={PANEL_THEME} />
      </div>

      {expanded && (
        <div className="ld-expanded">
          <Card view={expanded} style={styles[paletteId]} expanded atlas={atlas} onClick={() => setExpanded(null)} />
        </div>
      )}

      {/* While one picture is fullscreen the others are unmounted: fewer canvases running */}
      <main className={layout === 'palettes' ? 'ld-row six' : 'ld-row'}>
        {!expanded && layout === 'views' && VIEW_IDS.map((v) => <Card key={v} view={v} style={styles[paletteId]} expanded={false} atlas={atlas} onClick={() => setExpanded(v)} />)}
        {!expanded && layout === 'palettes' &&
          PALETTE_IDS.map((id) => <Card key={`${id}-${view}`} view={view} style={styles[id]} expanded={false} atlas={atlas} onClick={() => { setPaletteId(id); setExpanded(view) }} />)}
      </main>

      <aside className="ld-notes">
        <h2>{palette.name}</h2>
        <p>{palette.idea}</p>
        <ul>
          {TECHNIQUES.map((t) => <li key={t}>{t}</li>)}
        </ul>
        <div className="ld-swatches">
          {(['ocean', 'land', 'stone', 'sand', 'hull', 'living'] as const).map((role) => (
            <div key={role}><small>{role}</small>{palette.tones[role].map((hex, i) => <span key={i} title={hex} style={{ background: hex }} />)}</div>
          ))}
          <div><small>glow</small>{palette.ramp.map((hex, i) => <span key={i} title={hex} style={{ background: hex }} />)}</div>
        </div>
      </aside>
    </div>
  )
}
