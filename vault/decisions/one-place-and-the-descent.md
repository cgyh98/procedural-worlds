# One place (the bay) and the descent (Powers of Ten)

**Date:** 2026-11-25 · **Status:** accepted · Builds on [[atlas-story-chapters]].

## Context
The chapters were in the right order (moon → bay → water → floor → you), but each was a separate plate with its own world. The dive happened over the raw, uneroded terrain, deep underwater, with no islands; nothing connected the scales. The exhibition and the video need the story to be *visible*, not only written in the chapter titles.

## Options
1. **Leave the plates separate** and connect them with words (captions, narration). Cheapest, but the "zoom in" only exists in your head.
2. **One place**: every step after the bay chapter happens in the bay (same eroded terrain, same water level, same tide), **plus a descent**: one continuous camera move from the planet into the water.
3. **Scrollytelling** of the whole atlas. Too much for the week.

## Choice
Option 2, in two parts.

### A. One place: the bay
- `useSeafloor(stage)`: **'raw'** for the bay chapter's steps (they build it), **'bay'** (the default) for everything after: the eroded terrain (Erosion's result, or carved once and cached), with the dive's vertical scale.
- **Bathymetric exaggeration** (`systems/bayTerrain.ts`): the real bay is shallow (the lagoon is 0.15 height units deep), so above the waterline heights ×4, below it ×28 near the shore easing off exponentially, flattening at ~10 units deep. Continuous and increasing, so the tide floods exactly the cells the flood fill floods.
- The dive's **sea surface = the bay's water level** (mean + range × tide, set in Tides & flood fill). Islands rise out of it; lagoons drain at low tide.
- **The ground wins** over the surface clamp; where the water is too shallow the ebb **pushes you downhill** to deeper water. The spawn point searches for ≥ 2.5 units of water.
- Kelp grows in shallow water only (never taller than the water); reefs in a depth band; caustics only under the water; the cave sits on the flat abyss just outside the islands; the bay's tide-borne plankton (flood fill + current) are in the World too. The Kelp / Reef routes / Moonlight labs show the bay with a translucent water sheet.

### B. The descent (Powers of Ten)
- **Enter** (or "▼ Descend into the bay" on the cover's label): the camera flies into the planet → short fade → the World from 75 units above the bay → down to the water → through the surface → behind the jellyfish (~12 s). It happens on night 2 at 21:00 (a thin crescent: the glow shows, the fish are out).
- **Constant zoom on a log scale**, like the film: the distance shrinks exponentially, `d(t) = d0 · (d1/d0)^t`, so equal time = equal zoom factor.
- Overlay: the film's centred square, **10ⁿ m** (illustrative scale) and a caption per stage ("The ocean planet and its moon" → "The bay: islands, lagoons, and the glow they trap" → "The surface of the water" → "Under the surface: you are the disturbance").
- Above the water the fog thins to air and the sea surface turns translucent (Fresnel rim, moon glints), so the glowing lagoons show from above.

## Why
The descent makes the atlas's order a single visible movement: the planet the moon conducts, the bay where the glow gathers, the water you swim in. It's also the opening (or closing) shot of the video and a natural loop for an exhibition.

## Known limits (for the art pass)
The map's square edge shows from high above (terrain + caustics); the planet looks faceted at the last moment of its zoom; the islands are dark; the scale numbers are nominal.

Related: [[atlas-story-chapters]], [[biomes-and-flood-fill]], [[caves-and-flashlight-fish]], [[tides]]

## Update 2026-11-26: the descent, level by level
Feedback after trying it: the first version felt odd (a fast exponential fall, a black cut, numbers). Rebuilt as **three levels, taken slowly**, with holds:
1. **The moon:** beside the moon with the planet behind it (hold) → glide back to frame the planet → a gentle push-in and a fade.
2. **The bay:** fade in high above the bay → settle into an **aerial view like the Tides & flood fill map** (islands, translucent blue water, the glowing lagoon) → hold with a slow drift.
3. **The water:** glide down to the water near the jellyfish → slowly through the surface → hold behind it → control returns.

- A list of **shots** (`DescentDriver.tsx`): each says its scene, length, level, caption and the camera's END pose; the camera glides from wherever it was with an ease-in-out curve, so moves start and stop gently. ~35 s in all.
- The overlay shows the **level indicator** (The moon · The bay · The water) and a caption. No square, no 10ⁿ.
- **Enter** during the descent skips to the next level, **Esc** stops it.
- The **clock is held still** during the descent at night 4, 02:10 (13 % lit, the night's lowest tide −0.76): the lagoons are cut off and glow, the flashlight fish are out; the clock resumes afterwards. Repeatable takes.
- **From the air** the landscape is moonlit (the resting light is lifted while the camera is above the water, eased back as it goes under) and the water is the translucent blue of the bay map (no glints from that height: they read as noise).
