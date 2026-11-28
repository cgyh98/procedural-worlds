# Plan: four levels, each at its best quality, joined softly

2026-11-28. Feedback after trying the descent (see [[one-place-and-the-descent]]). Four days left before the final (12-02).

**The principle:** go back to the good components from the first iteration and join them, instead of forcing everything into one geometric place. **Each level is its own best view, with its own sliders. You choose when to change scale, and the move between levels is soft.**

"First iteration" here means the dive as it was before tides, caves and the bay remap: commit `801b3c4` (the jellyfish, dark night, plankton, kelp, reef routes, caustics, the deep seafloor). For the bay it means the Tides & flood fill look on the raw terrain, with the two glowing lagoons.

## 1. Planet → land: the bay should look like the first iteration
**Why it looks different now:** the aerial view is the *World* seen from above, with the dive's exaggerated heights, eroded terrain (10k flows), moonlit lighting and the dive's sea surface. The first iteration was the **flood-fill lab view**: raw terrain, a translucent water sheet, glowing sparkles in the enclosed bays.

**Fix:**
- The land level **is the Tides & flood fill view itself** (its own scene, camera and sliders), not the World from above.
- Default to the raw terrain, like the first iteration.
- Replace the raw/eroded dropdown with an **erosion slider**: 0 = raw, up to ~20k flows. Together with the **tide level** slider, it makes lagoons appear and disappear. (Measured earlier: more erosion opens outlets and drains the bays; more tide floods the rims.)
- Keep the tide-borne plankton, which make the trapping visible.

## 2. UI: you decide when to change scale
**Fix:** a **scale rail** on the left edge of the screen. It's a vertical line with four stops: **Moon · Bay · Surface · Below**, the current one highlighted, plus a small "↓ next level" button. Arrow-down/up or PageDown/PageUp also move between levels.
- **Each level is fully interactive, with its own panel.** Moon: phase, orbit and sphere type. Bay: tide, erosion, flood fill. Surface: kayak and glow. Below: the jellyfish and plankton.
- The camera **glides** between levels when you choose to move (the eased shots we already have). There's **no auto-play**, except a "play the journey" button for the video.
- The chapters/steps remain as the "how it's made" side: the scale rail is the journey, the tab bar is the atlas. *(Decision needed: keep both, or make the rail the main navigation and fold the tab bar into "How it's made".)*

## 3. Bay → below: the kayak (recommended, kept simple)
**My verdict: keep it. It's not an extra, it's the strongest connector we have.**
- It's true: in Mosquito Bay people kayak at night and every paddle stroke lights the water. The World's "real thing" line already says so.
- It's the **human scale** between the aerial bay and the jellyfish, so the scale steps feel natural: bay → a person on it → under it.
- It repeats the core idea at the surface: **the kayak is the disturbance up there**, the jellyfish down below.

**Scope (half a day):**
- A **sketched** kayak: a simple procedural hull and paddle, drawn with the existing painted toon shader and ink outline, so it looks drawn, not modelled.
- It glides across a lagoon at night, steerable with the same keys.
- Each paddle stroke adds excitation to the surface plankton, leaving two lines of light that fade.
- "↓ Below": the camera sinks beside the kayak through the glowing wake, the kayak's lit shape stays visible above for a moment, then fades into the below level with the jellyfish.

**If it doesn't fit:** the same transition without the kayak. Hold over the lagoon at night, then a slow sink through the glowing surface layer.

## 4. Below the sea: restore the first iteration's dive
**Why it feels bad now:** three things changed together.
- **The bay remap:** the dive now happens in shallow lagoons between islands, with the camera squeezed between the ground and the surface, plus the shallow-water push.
- **The cave:** blocky rock in the way.
- **The bay plankton layer at the surface:** since the water is shallow, the jellyfish is always near it, so it's always stirring the surface.

**Fix:**
- **Back to the deep seafloor** for the below level: the raw terrain at the original scale, with lots of water to swim in. The kelp, reef routes, caustics, plankton box and dark night stay as they were.
- **No visible surface** below: remove the sea-surface sheet and the bay plankton from the dive, and keep an invisible ceiling high above. The dome gradient still suggests light from above.
- **The cave:** off by default in the below level, kept as an option ("show the cave"). Making it look good needs smoothing (art pass), and it shouldn't block the swim.
- **"What do I click / where do I go":** a short control hint when you arrive (W/S swim · A/D turn · E/Q up/down · Shift burst) that fades once you move, plus a gentle glow of reefs in the distance to swim towards. No game, just orientation.

**What we give up:** the dive is no longer geometrically *inside* the lagoon. Since the surface isn't shown below, nothing contradicts it on screen, and we gain room and quality. **The bay stays "one place" across Bay and Surface.**

## 5. No surface when looking up
Covered by 4: below, the focus is on what happens there. The tide still shows through the kelp leaning with the tidal current.

## Order and time (4 days)
| Day | Work |
|---|---|
| **11-28** ✅ | 4 + 5: restore the dive (deep seafloor, no surface, cave off, control hint). 1: the bay level (raw default, erosion slider). |
| **11-29** ✅ (done 11-28) | 2: the scale rail and soft level transitions. 3: the kayak + the "↓ Below" transition. |
| **11-30** | Art pass: colours, faceted planet, island and intertidal colours, map edge, captions. |
| **12-01** | Test recording at 1080p, fixes. |
| **12-02** | Record. |

**What drops out of the earlier plan:** the water chapter's new pieces (plankton migration, the new vs. full split view, the tidal bulges). They don't fit with this, and quality comes first. Migration could come back as a small addition to the below level if there's time on 11-30.

Related: [[one-place-and-the-descent]], [[atlas-story-chapters]], [[biomes-and-flood-fill]], [[caves-and-flashlight-fish]]

## Done 2026-11-28
- **The dive is back to `801b3c4`'s look:** `useSeafloor()` defaults to the raw terrain again (the 'bay' remap is kept in code but unused). There's no sea-surface sheet and no lagoon plankton in the dive, and an invisible ceiling at y = 7. Kelp and reef bands are back to their original values.
- **The cave:** World → Cave → "show the cave" (off by default).
- **Control hint:** W/S · A/D · E/Q · Shift appear when you arrive in a swim step and fade once you've swum for ~1 s (hidden in record mode).
- **The bay level:** Tides & flood fill on the raw terrain by default, an **erosion slider** (0–20k flows) instead of the dropdown, mean level −0.2 (the first iteration's).
- **Descent (interim, until the scale rail):** planet → the Tides & flood fill view (the two glowing lagoons at low tide) → the dive behind the jellyfish, with a soft fade at each scene change.

## Done 2026-11-28 (later): the skeleton
The four levels, the scale rail, soft moves, play-the-journey and the kayak are built ([[journey-levels]]). Functional, not yet polished: the surface level's look (water material, moonlight, plankton size near the camera), the moon/planet facets, the island colours. Those go to the art pass.

## Backlog
- **The bay looks like a square.** Options: (1) fade the terrain, water and caustics radially into the dark at the map's edge (cheap, art pass); (2) an ocean that continues past the map: a big water plane plus a smooth deep ring beyond the heightmap, so the island sits in an open sea; (3) chunk streaming (module 24): generate more terrain around it. (1) or (2) for the final; (3) as a class concept.
