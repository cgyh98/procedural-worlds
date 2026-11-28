# Polish plan and next steps

2026-11-28, after the journey skeleton (`4ffee72`). The final is recorded on 12-02, three working days from now. The functional skeleton is done ([[journey-levels]]); this plan is about making each level look and feel finished, then recording. Everything after the final is under "Next steps".

## Principles
- **Quality per level first, then the joins.** Each level should hold up as a still (exhibition, portfolio).
- **One visual language:** night blues, the moonlight accent (#f2dca0) for the UI's "story" layer, cyan for glow, serif italics for captions.
- **No new systems before the final**, only polish, unless something is broken.

## Global (all levels)
| # | Item | Why |
|---|---|---|
| G1 | **Transition fade to deep navy**, not black, and tune the timings (exit ~1.6 s, enter ~2.8 s) by feel | black reads as a cut; navy reads as passing through water/night |
| G2 | **Rail + caption styling**: final typography, the active-level glow, a quieter look in record mode | it's on screen in every shot of the video |
| G3 | **Per-level panels**: collapse the shell's Scene/Glow folders by default, and open each level's main folder (tide & erosion, kayak, jellyfish) | when you interact on camera, the right sliders are right there |
| G4 | **Video settings**: grain lower in record mode (compression turns it to mush), check the bloom strength at 1080p | test recording on 12-01 |
| G5 | **Performance check at 1920×1080** (fps per level); lower the plankton count or resolution where needed | dropped frames show in a recording |

## Level 1: the moon
| # | Item |
|---|---|
| M1 | **Smooth the facets:** a higher default sphere resolution and smooth normals on the planet; smooth shading on the moon |
| M2 | **A faint starfield** and a soft halo on the lit side of the moon (it's the "conductor": it should glow a little) |
| M3 | Check the home framing: the moon large in front, the planet behind, the caption readable |

## Level 2: the bay
| # | Item |
|---|---|
| B1 | **No square edge** (backlog option 1 + a bit of 2): fade the terrain and water radially into the dark at the map's border, and add a large dark water plane beyond it, so the island sits in an open sea |
| B2 | **Night palette for the habitats:** quieter colours, so the **glowing lagoons** are the brightest thing in the frame |
| B3 | Water sheet tint/opacity; slightly bigger and softer lagoon sparkles; debug off by default in this level |
| B4 | The erosion + tide sliders on top of the panel (interaction on camera) |

## Level 3: the surface
| # | Item |
|---|---|
| S1 | **A night sky over the bay:** a dark gradient with stars and **the moon in the sky at its current phase** (from the clock). It ties level 1 to level 3: you see the conductor from the kayak |
| S2 | **Water material:** dark, slightly reflective, with a moonlight path on the water (a soft specular streak towards the moon) |
| S3 | **The paddle's light:** a burst of sparkles at the blade at each stroke, plus the existing wake glow; plankton smaller near the camera so they read as specks, not blobs |
| S4 | The kayak sketch: proportions, paddle blades, a thin wake line |
| S5 | Islands as dark silhouettes against the sky (rim light from the moon) |

## Level 4: below
| # | Item |
|---|---|
| D1 | Tune the first-iteration dive: fog density, darkness, the reef glow as distant "things to swim to", kelp density |
| D2 | The jellyfish's default style (glow) and size in frame; the wake debug view for the "how it works" shot |
| D3 | The cave stays off (its smoothing is a "next step") |

## The joins between levels
| # | Item |
|---|---|
| J1 | **Bay → surface:** the camera comes down from the aerial view to the kayak's lagoon (aim the exit at the kayak's start point, not the centre) |
| J2 | **Surface → below:** sink through the glowing wake: a shorter dark moment, and the stirred plankton visible above as the camera goes under |
| J3 | "Play the journey": hold lengths per level (moon 6 s, bay 8 s, surface 8 s with the kayak paddling on its own, below 8 s with the jellyfish swimming a short path) |

## Atlas, docs, deploy
- Syllabus index: add the surface/kayak, mention the journey; check every "real thing" line.
- Concept notes: the kayak in a surface note; journal every day.
- **Deploy** (`npm run deploy`) once polished, so the live site matches the video (portfolio and exhibition link).

## The video (12-01 test, 12-02 record)
**Setup:** 1920×1080 browser window, record mode (H), OBS or QuickTime, debug off except in the "how it works" shots.

**Shot list (draft, ~4–5 min):**
1. Title: the atlas cover with the rail (5 s).
2. **The journey, played** (P): moon → bay → surface → below (~40 s). The emotional opening.
3. **The moon:** the clock running, phases, the score (debug) showing the moon, tide and fish curves (30 s).
4. **The bay:** tide and erosion sliders making lagoons appear and disappear, the flood fill animation, debug regions and currents (45 s).
5. **The surface:** paddling, the wake of light (30 s).
6. **Below:** swimming, the excitation rule, the wake debug, kelp and reef routes (45 s).
7. **How it's made:** the syllabus index, quick cuts of the debug layer (V) across chapters (40 s).
8. Closing: back up the rail to the moon (10 s).

Narration recorded over the cut; ambient sound in the edit.

## Schedule
| Day | Work |
|---|---|
| **11-29** | G1–G3, M1–M3, B1–B4 |
| **11-30** | S1–S5, D1–D2, J1–J3, G5 |
| **12-01** | G4, docs + syllabus, deploy, **test recording**, fixes |
| **12-02** | Record, edit, narration |

Cut order if late: S4 → M2 → J3 holds (keep the defaults) → S5.

## Next steps (after the final: exhibition and portfolio)
1. **An infinite bay:** chunk streaming (module 24) and LOD (module 23), so the bay continues and the far terrain is cheaper.
2. **The cave, smoothed** (marching cubes instead of visible cubes) and back in the dive, with the flashlight fish.
3. **The parked instruments:** plankton migration (module 20), clouds on a wind field hiding the moon (module 13), the fireworm display (lunar-timed).
4. **Exhibition mode:** an attract loop (play the journey on repeat when idle), fullscreen, a touch-friendly rail, panels hidden; maybe a physical controller (a dial for the moon phase).
5. **Save and share a bay** (Firebase, module 4): seed + tide + erosion as a link or gallery, so visitors can keep "their" bay.
6. **Portfolio:** a case-study page (process, the syllabus mapping, stills, a 60 s cut of the video).
7. **Sound:** a quiet ambient bed, a soft chime when you stir the glow.

Related: [[journey-levels]], [[descent-feedback-plan]], [[atlas-story-chapters]]
