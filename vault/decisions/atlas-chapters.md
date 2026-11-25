# Atlas chapters, presenter keys, record mode and presets

**Date:** 2026-11-25 · **Status:** accepted · Replaces the flat tab row of [[ui-tabs-per-module]] (the one-module-per-tab structure stays).

## Context
- The flat tab row overflowed at 1440 px: Disturbance and World were hidden off-screen.
- The plates were ordered by syllabus number, which reads like a course list, not an atlas.
- Concept cards were long paragraphs of different lengths; colours had no legend.
- **The final presentation is a recorded video** (not live). That needs clean, repeatable shots more than live navigation.

## Chapters: by scale, zooming in
| Chapter | Plates |
|---|---|
| I · The planet | Ocean planet (cover), Seafloor map, Erosion, Biomes & tides |
| II · The seafloor | Voxel reef, Kelp, Reef paths |
| III · The water | Currents, Caustics (Sky will join) |
| IV · The dive | Disturbance |
| **World** (apart) | everything together |

The plate order no longer follows the syllabus, so every plate keeps its **syllabus badge** (e.g. `12–14`) and the concept card says "module 11". The World stands outside the chapters, on the right in a moonlight accent (#f2dca0): the destination, not a chapter.

## Options for the chapter UI
| Option | + | − |
|---|---|---|
| A. Dividers in one row | Simplest; everything visible | Already overflowed at 1440 px; labels make it wider |
| B. A dropdown per chapter | Compact | Hides the plates; two clicks; weak at showing structure |
| **C. Two levels in one row: chapters, then the current chapter's plates** | Fits any width; structure always visible; one click within a chapter | Other chapters' plates are one extra click away |
| D. A contents page only | Great overview | A round trip between every plate |

**Choice: C** (and D later as the cover's contents + syllabus index). `☾ │ I The planet · II The seafloor · III The water · IV The dive │ plates of this chapter │ World`. Below 1240 px the inactive chapters shrink to their numerals.

## Concept card: one layout for every plate
Chapter · module badge → **title** → one-line `concept` → colour `legend` (swapped for `debugLegend` while debug is on, because debug views recolour things) → "+ How it works" opens the long text (remembered across plates). New fields on `WorldModule`: `concept`, `legend`, `debugLegend`.

## Layout lanes (nothing overlaps)
- ≥ 1100 px: card bottom-left │ timeline at the bottom, between card and panel │ slider panel on the right (scrolls if long).
- < 1100 px: card top-left under the tab bar, timeline across the bottom, panel stops above it.
- Checked automatically (bounding-box overlap test) at 1920, 1440, 1100, 1024 and 800 px.

## Presenter keys
Chosen so they never clash with the dive (W A S D, E Q, Space, Shift and the arrows steer):
- **PageDown / PageUp** (also `]` / `[`): next / previous plate in chapter order. Presentation clickers send PageDown/PageUp. Arrow keys were rejected because they steer the jellyfish.
- **V**: toggle the debug layer ("view the structure").
- **H**: record mode.
- **R**: restart the plate (a retake).

## Record mode (H)
Hides the slider panel and the timeline controls (only the readout stays: night · hour · moon · tide), shrinks the tab bar to "chapter │ plate", and enlarges the caption (small text turns to mush after video compression).

## Presets (repeatable takes)
Each plate has a `night` (clock time). In record mode every plate opens on it; `R` re-applies it and remounts the scene and camera, so each take starts identically. Browsing normally keeps one continuous night (the clock idea). Examples: Biomes 0.5 = new moon midnight, spring low tide (bays enclosed, then the water rises and opens them); Disturbance and World 0.25 = new moon, darkest water; Caustics 14 = almost full moon.

## Why
The chapters give the video its structure (a chapter, then its plates), the keys make takes smooth, and record mode + presets make takes repeatable, so cuts match.

Related: [[remove-scene-shell]], [[ui-tabs-per-module]], [[moon-clock]], [[tides]]
