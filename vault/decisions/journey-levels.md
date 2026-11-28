# The journey: four levels you move between

**Date:** 2026-11-28 · **Status:** accepted · Replaces the automatic descent of [[one-place-and-the-descent]]. Plan: [[descent-feedback-plan]].

## Context
The automatic descent felt forced: the camera decided when to change scale, and the levels had been squeezed into one geometric place at the cost of their quality. The feedback: each level should be its first-iteration best, *you* decide when to change scale, every level stays interactive, and moving between them should be soft.

## Choice
- **Four levels:** **The moon** (Ocean planet) · **The bay** (Tides & flood fill) · **The surface** (new: the kayak) · **Below** (the dive, "Everything, one night"). Each is a normal step with its own sliders.
- **The scale rail** (top centre, under the tab bar): click a level; ↑ / ↓ step one level; ▶ plays the journey on its own. Keys: **Enter** = one level down, **Shift+Enter** = one level up, **P** = play/stop the journey, **Esc** = stop. The tab bar stays as the atlas (chapters and steps); the rail is the journey through it.
- **A move** (`JourneyDriver.tsx`) has three stages: **exit** (the camera glides towards the next scale, in when going down, out when going up, fading to dark) → **wait** (the next step mounts, and its kayak/jellyfish exists) → **enter** (the camera appears above the level if you came down, closer or below it if you came up, and glides to the level's home view while fading in; then the level's own controls take over). Ease-in-out glides. The level's caption shows for a few seconds.
- **Play the journey** (for the video): holds each level for 7 s and moves on, at a fixed night (night 4, 02:10: a young crescent, the lowest tide, lagoons glowing, fish out), with the clock paused; it resumes after.

## The surface level (the kayak)
- The same bay as the flood fill (raw terrain, same water level and tide, the same tide-borne plankton), seen from a kayak at night.
- The kayak writes the shared player state, so **the same excitation rule** that lights plankton around the jellyfish lights them around the paddle.
- Sketched with the painted toon shader + ink outline. W/S paddle, A/D turn.
- It checks water with the smoothed (bilinear) height and a margin, slides along shores, drifts to deeper water when the tide drains, and the camera stays above the hills. It starts in the open water inside the bay (a multi-source BFS distance-from-land map: the water cell furthest from any shore).

## Why
Each level keeps the quality it had on its own; the journey connects them as a story you walk through, at your pace. For the video, "play the journey" gives a repeatable take.

Related: [[descent-feedback-plan]], [[atlas-story-chapters]], [[biomes-and-flood-fill]]
