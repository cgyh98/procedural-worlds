# Legibility and showing the procedural world: feedback

**Date:** 2026-12-01. Written after reviewing the final reel frame by frame (3:29, see [[video-plan]]) and the atlas it was recorded from. Two questions:
1. What would make the project easier to read?
2. How can we best show that the world is *procedural*, built from rules rather than made by hand?

Related: [[depth-gauge-ui]], [[caption-copy]], [[infinite-seafloor]].

## In short

- **The world is beautiful, but it often hides the rules that make it.** The darkness is the concept, yet it also hides the structure, and the debug views flash by too fast to read.
- **Too many voices at once.** Up to four text layers compete in one frame: the gauge, the top caption, the video's lower-third and the timeline. Some repeat each other.
- **Variation is the best proof of procedural generation.** The same rules with a different seed give a different world, and the same seed gives the same world again. The atlas has seeds, but no view shows this yet.

## What already works

- **One rule, everywhere.** The excitation rule (disturbed → glow → fade) is a clear, memorable idea, and you can see it in the kayak, the jellyfish and the plankton.
- **The depth gauge** gives a sense of place: moon → bay → surface → below. The journey's camera glides make the change of scale feel physical.
- **Every system has a debug layer and algorithm variants.** That's exactly what a procedural project should expose. The flood-fill animation, the voxel build and live erosion show *processes*, not only results.
- **One terrain, many views.** The bay pipeline (noise → erosion → flood fill → plankton) is real data flowing between systems, not separate demos.

## Legibility: what gets in the way

| Seen in the reel | Why it hurts | Suggestion |
|---|---|---|
| Gauge concept, top glass caption, lower-third and timeline readout all on screen (e.g. Currents, the World) | The eye doesn't know where to read; the gauge and the lower-third often say the same sentence | **One voice per frame.** In record mode, show the gauge's question only, and let a single caption carry the explanation. Or drop the gauge's concept text while a caption is up. |
| Debug views shown for 2–3 s (sphere pinching, flood regions, kelp rejections) | Too short to decode colours, especially for viewers new to the topic | Hold each debug view for 4–5 s, and **say what a colour means in the caption** ("orange = carved away"), not only in the small legend. |
| Legends at 13–15 px | They turn to mush after video compression at 1080p | Bigger legends in record mode (18 px+), or fold them into the caption. |
| The Cube / Fibonacci debug spheres look almost plain white | "Even" reads as "nothing happened" | Show the measured number on screen: the panel already computes *evenness, max/min 1.9×*. A big "UV 4.8× vs ico 1.9×" makes the comparison instant. |
| Dim scenes (seafloor 2D map, erosion before debug) | Darkness is the concept, but it hides the structure the step is about | A **lab-light** option for the "how it's made" steps: brighter, flatter lighting while the debug layer is on. Keep the darkness for the experience. |
| Three numbering systems (gauge order, "n / 6" in the video, syllabus badges 05–09) | Viewers can't tell which number means what | Keep the syllabus badges in the app, and use one sequence in the video. Or write "syllabus" in full each time. |
| Cause and effect between systems is subtle (the moon → tide → lagoons open → glow drains) | The best idea, "the moon conducts", is the hardest to see | Make the link visible: the Score panel's curves next to the scene, with a marker moving along them. Or a **split view**: tide curve, flood-fill map and glow, side by side. |
| Where am I? (the jellyfish in the World, the kayak in the bay) | No sense of the whole while you're inside it | A small **minimap** of the bay heightmap with a dot for the player: the 2D map you already have, re-used. |

## Showing the procedural nature

Ranked from the strongest proof to the most detailed explanation:

1. **Seeds: variation and reproducibility.**
   - A *reroll* key that regenerates the bay with a new seed.
   - A 2×2 grid of four seeds side by side: same rules, four different bays.
   - Then type the first seed back in and get the identical bay. Showing the seed number on screen ("seed 1234") makes it explicit.
   - It also gives Firebase (module 4) a natural job: save and share a seed through a URL, which answers an open question in CLAUDE.md.
2. **Parameter sweeps, not jumps.**
   - Animate one slider smoothly over a few seconds: octaves 1 → 6, erosion 0 → 20k flows, Poisson spacing, tide level.
   - Continuous change shows a *rule responding to a parameter*. The reel only switches dropdowns; no slider ever moves on camera.
   - This could be a small "sweep" helper that any module can register (like the Score curves).
3. **The pipeline as small multiples.** For the bay, show its stages side by side:
   - raw noise;
   - after erosion;
   - flood-fill regions;
   - plankton glowing.
   
   This is "layers of the project" in one image, and the data already flows this way (`bayTerrain`).
4. **Watch the algorithm think.** Step-by-step animations already exist for flood fill, voxels and erosion. The same idea fits the rest:
   - A* expanding its explored cells (the debug view already has them);
   - Poisson disk throwing darts and rejecting the ones too close;
   - octaves being added one by one.
5. **Variants side by side, not one after another.**
   - A split screen comparing UV and ico spheres, or A* and straight routes.
   - The eye compares much better in space than in time.
6. **Show the rule as a formula with live numbers.**
   - For the glow rule: a tiny HUD with `excitation += k · speed / distance`, `× decay` every frame.
   - Next to it, a sparkline of one plankton's excitation rising as you pass and fading after.
   - It shows emergence directly: one small rule, a trail of light.
7. **One dataset, many views.**
   - The same heightmap is the planet's land, the bay, and the floor you swim over.
   - A quick sequence makes it explicit: the flat map → wraps onto the planet → zoom into the bay → dive. It reuses the existing wrap animation and journey.
8. **Unboundedness.**
   - Procedural worlds are often endless; here the edge is hidden with a falloff (the open TODO in [[infinite-seafloor]]).
   - Even before chunk streaming, the debug view of the plankton box wrapping around the player shows "infinite at no cost".

## For the video (if it's re-cut later)

- Hold each debug view longer and name its colours in the caption.
- Add one seed reroll (the strongest single shot for "procedural").
- Add one slider sweep in the technical part.
- Optional voice-over: the reel works without sound, but a narrated version would carry the "why" much better.

## Suggested order

- **Quick wins (an hour or two each):**
  - one voice per frame in record mode;
  - bigger legends;
  - the evenness numbers on screen;
  - a reroll key with the seed shown.
- **Next:**
  - slider sweeps;
  - the bay pipeline as small multiples;
  - the minimap.
- **Later:**
  - split-screen variants;
  - the glow-rule HUD;
  - lab lighting;
  - seed sharing through Firebase;
  - chunk streaming.

## Applied (2026-12-02)

The middle ground between the first reel (a lot of text, often repeated) and the second (too little), applied in the app:
- **The card:** the step's label now shows three things, each with a different job:
  - the question;
  - the concept line (*what* you're seeing);
  - a **techniques** line (*how* it's made), from each module's `techniques`.
- **More** now holds only the real thing, the long explanation and where the step sits in the atlas.
- **Debug views** still add their colour legend to the card.
- The reel itself wasn't re-recorded: it was already submitted.
