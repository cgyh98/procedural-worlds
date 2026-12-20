import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Look-dev gallery: an isolated mode for comparing visual styles on the hero assets.
// Opened with ?lookdev=true; it imports nothing from the atlas (App, modules, stores),
// and the atlas imports nothing from it, so neither can break the other.
const LookDev = lazy(() => import('./lookdev/Gallery').then((m) => ({ default: m.Gallery })))
const lookdev = new URLSearchParams(window.location.search).get('lookdev') === 'true'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {lookdev ? (
      <Suspense fallback={null}>
        <LookDev />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
)
