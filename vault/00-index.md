# Procedural Worlds: Bioluminescent Ocean (Index)

> You are the disturbance.

**Start here:** [[procedural-atlas-overview]] (one card per experiment) · [[eli5-project-so-far]] (simple explanations)

**Final documentation:** the repository's `README.md` (table of contents) and `docs/` (plain Markdown, so it reads on GitHub)

## Journal
- [[2026-10-04]]: project setup and concept
- [[2026-10-05]]: seafloor map, presentation prep
- [[2026-10-06]]: wake ellipsoid + procedural jellyfish player
- [[2026-10-08]]: voxel resolution
- [[2026-11-10]]: final plan, story, moon child
- [[2026-11-11]]: solid seafloor, hiding the map edge
- [[2026-11-15]]: back to the atlas: game removed, jellyfish with a painted style
- [[2026-11-16]]: plan review, the moon clock (timeline + score)
- [[2026-11-25]]: tides; atlas chapters, record mode and presets for the video
- [[2026-11-26]]: the descent, level by level (moon → bay → water)
- [[2026-11-28]]: feedback: back to the first-iteration dive and bay; four levels, the kayak, polish, art crit
- [[2026-11-29]]: you are the disturbance at both scales (surface + below)
- [[2026-12-19]]: final submission: README + docs, measured again

## Concepts
- [[moon-clock]]: one clock in nights drives the moon phase; timeline + score (the moon conducts, step 1)
- [[caves-and-flashlight-fish]]: a voxel cave you can swim into (density + gradient collision), moonlight can't reach in, flashlight fish on a moon/night schedule
- [[tides]]: M2 + S2 waves beat into spring / neap tides; sea surface, Snell's window, tidal flow, live flood fill (step 2)
- [[spherical-mapping-planet]]: four sphere constructions, lon/lat mapping, map ↔ planet animation, moon phase (Ocean planet tab, module 6: the atlas cover)
- [[noise-pipeline]]: noise → fBm → shaping → blending → erosion → mesh (notes from the CLASS_03 prototype; the code was removed and lives in the PWB_CLASS_03 folder and the first commit)

- [[heightmaps-and-noise]]: heightmaps, Perlin / Simplex / Worley, fBm, ridged (Seafloor map tab, modules 5 + 9)
- [[distributions]]: random vs. jittered grid vs. Poisson disk, filtered by height and slope (Kelp distribution tab, modules 15–16)
- [[paths-and-networks]]: MST / Gabriel / k-nearest graphs, A* vs. Dijkstra over the terrain (Reef paths tab, modules 21–22)
- [[shaders-caustics]]: custom GLSL shader, animated Worley caustics (Caustics tab, shaders topic)
- [[erosion]]: droplet erosion as underwater sediment flows, live simulation (Erosion tab, module 10)
- [[biomes-and-flood-fill]]: depth zones / habitats, tides, flood fill for enclosed bioluminescent bays (Biomes & tides tab, module 11)
- [[voxels]]: rock/water voxel grid, density functions, visible-face meshing (Voxel reef tab, modules 7–8)
- [[vector-fields]]: vector fields, advection, curl noise, vortex (Currents tab, modules 12–14)
- [[moon-child-character]]: the main character, a jointed silhouette with a rim shader, sine-wave swim cycle and hair chains (Disturbance tab, species / module 19)
- [[excitation-and-player]]: the excitation rule, wake ellipsoid, jellyfish player, follow camera (Disturbance tab, core mechanic)

## Decisions
- [[repo-and-vault-setup]]
- [[r3f-vs-vanilla-threejs]] (accepted)
- [[ui-tabs-per-module]] (accepted): one lab tab per module + a combined World tab
- [[two-scale-ocean-planet]] (accepted): ocean planet as the atlas cover + dive view
- [[moon-phase-tied-to-progress]] (accepted): slider in the labs, reefs woken in play mode
- [[final-route-moon-conducts]] (accepted): the final route is "the moon conducts"
- [[atlas-over-game]] (accepted): drop the play mode, stay an atlas; jellyfish player with a painted-style option
- [[infinite-seafloor]] (accepted, temporary): hide the edge now (island mask + fog), chunk streaming (module 24) after the presentation
- [[firebase-hosting-setup]] (accepted): personal Firebase project, live at https://bioluminescent-ocean.web.app
- [[remove-scene-shell]] (accepted): Scene shell tab removed; modules 1–3 are the atlas itself
- [[atlas-chapters]] (accepted, chapters superseded): two-level tab bar, presenter keys, record mode, presets
- [[depth-gauge-ui]] (accepted): one vertical depth gauge (moon → bay → surface → below → ✦) replaces the tab bar, rail and card; bioluminescent palette, Outfit Light + Plex Mono
- [[painted-night-style]]: the atlas's look (decided 12-18): painted night per level, ported into the modules (`src/style/paint/`)
- [[journey-levels]] (accepted): four levels (moon · bay · surface · below) on a scale rail, you choose when to move, soft moves, play-the-journey; the kayak at the surface
- [[one-place-and-the-descent]] (superseded by journey-levels): every step after the bay happens in the bay (bathymetric exaggeration); Enter = the Powers of Ten descent from the planet into the water
- [[atlas-story-chapters]] (accepted): one phenomenon from the moon down; chapters as questions, labs as numbered steps, museum labels, syllabus index

## Open questions
See "Open questions" in `CLAUDE.md`.

## Claude write-ups
- [[video-plan]]: the final review reel (≈3 min): shot list with steps, keys, presets and timings; recording keys; edit and schedule
- [[ui-feedback-plan]]: plan for the canvas comments (Inter, no mono, elegant display sans, hierarchy + icons, small radii, timeline padding, one slider style)
- [[presentation-script]]: what to say over the reel at the final presentation, timed to its cuts, about procedurality (~440 words)
- [[legibility-and-procedural-feedback]]: feedback after the reel: what makes the atlas harder to read, and how to show that the world is procedural (seeds, sweeps, pipeline, rules on screen)
- [[caption-copy]]: copywriter's review of the level captions and chapter questions, with rewrites and four ways to show them
- [[ui-directions]]: four UI redesign directions (atlas book, cinematic, depth gauge, field notebook) with mockups
- [[portfolio-ui-and-copy-review]]: UX and copy review before publishing to a portfolio: three simpler, image-first UI options (pick: "the night | the system"), a current → proposed copy table and an About layer
- [[art-crit-2026-11-28]]: art-school crit of the four levels: one lighting rule, the kayak as a silhouette, values, the planet, UI weight, typography, composition
- [[hero-assets]]: the kayak and jellyfish as reusable hero bodies (lofted hull, bell wave, Verlet chains) shared by the atlas and the gallery
- [[velvet-atlas-preview]]: every section of the atlas in the First velvet look (`?look=velvet`), and what the port must solve
- [[blend-live-and-velvet]]: the middle version: live colours with painted touches above the water, velvet colours below, finer plankton; the Style lab (sliders, presets, A/B on B) to balance the two styles
- [[velvet-palettes]]: six palettes for the chosen Velvet style, four of them natural
- [[velvet-disturbance-sample]]: the built sample: how light is earned, what changed from the plan, what to decide
- [[velvet-disturbance-plan]]: plan to tune Velvet Painted Night so light is earned by disturbance, with three palette options and a sample build
- [[lookdev-gallery]]: isolated `?lookdev=true` page for trying palettes on the chosen Velvet style, in planet, surface and dive views
- [[polish-plan]]: polishing each level and the joins before the 12-02 recording, the shot list, and next steps for exhibition and portfolio
- [[descent-feedback-plan]]: four levels (moon · bay · surface · below), each at its best quality, you choose when to change scale; kayak as the surface connector
- [[atlas-structure-brainstorm]]: one phenomenon from the moon to the seafloor; descent spine, chapters as questions, merges, format
- [[moon-conducts-plan]]: plan for the final: one clock, the moon drives tides, migration, clouds, fireworms
- [[final-atlas-routes]]: brainstorm of routes for the final as an atlas (layers, planet, bestiary, moon cycle, saved worlds)
- [[play-mode]] (removed 2026-11-15): ▶ Play, one night: planet title → dive → wake sleeping reefs → moonrise → closing card
- [[whats-procedural-in-play]]: what is procedural in the game, module by module (for slides)
- [[hero-art-direction]]: painterly blue art direction for the hero, what's built, and the moon-driven proposal for the world
- [[final-presentation-plan]]: progress presentation (11/11) + final (~11/23) plan, creature ideas, algae bloom as stretch
- [[bioluminescence-explained]]: ELI5 + real mechanism of bioluminescence and how the project models it
- [[midterm-report]]: midterm report for the professor (concept, visual direction, atlas table, highlights)
- [[midterm-video-and-report-plan]]: structure for the midterm walkthrough video (6–7 min) and report (2–3 pages)
- [[procedural-atlas-overview]]: one-page atlas summary, one card per experiment (midterm exhibition)
- [[eli5-project-so-far]]: simple explanations of every tab, in tab order (presentation notes)
- [[design-reference-cosmos-board]]: reading of my inspiration board (palette, motifs, proposed changes)
