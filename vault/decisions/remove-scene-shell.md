# Remove the Scene shell tab (modules 1–3 are the atlas itself)

**Date:** 2026-11-25 · **Status:** accepted

## Context
The "Scene shell" tab (grid + axes, syllabus 2–3) was the first thing built: proof that React + three.js render in one canvas. The professor already saw it at the midterm. It adds nothing to the atlas, and the tab bar had run out of room at 1440 px (Disturbance and World were off-screen). The final presentation is a recorded video, where every plate has to earn its time.

## Options
1. **Keep it** as the plate for modules 1–3. Honest about the syllabus, but an empty grid is a weak shot and costs a tab.
2. **Turn it into a "how the site is built" plate** (component tree, render loop). Interesting, but it's a new plate to build at the end of the semester.
3. **Remove it**, and say in writing where modules 1–3 live now.

## Choice
Option 3. `shellModule` was removed from `src/modules/registry.ts` and `src/modules/shell/` was deleted. The app shell itself stays (`App.tsx`: canvas, fog, bloom, grain, tab bar, timeline). An old `#shell` link falls back to the Ocean planet.

## Why
Modules 1–3 aren't a place in the world; they're the medium:
- **1 HTML / CSS / JS:** the page, the tab bar, the concept cards, the timeline (`src/ui/`, `src/clock/`).
- **2 React:** every plate is a React component swapped into the same page; the registry lists them.
- **3 three.js:** one shared canvas (React Three Fiber), fog, bloom.

This is written in the Ocean planet's and the World's "How it works" text, so the syllabus mapping is still on screen when you point at it.

Related: [[atlas-chapters]], [[ui-tabs-per-module]], [[atlas-over-game]]
