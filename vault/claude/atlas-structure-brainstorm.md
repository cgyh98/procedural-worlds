# Atlas structure brainstorm: one phenomenon, from the moon to the seafloor

2026-11-25. Context: the game layer is gone and the final is a recorded video. The atlas may later be shown in an exhibition or a portfolio. So it should be **informative but artistic**, tell **one phenomenon comprehensively**, and the class modules should be clearly *present* without each one being a chapter title.

## The shift
From **"one lab per class module"** to **"one phenomenon told across scales"**.
- The phenomenon: *why the sea glows, where the glow gathers, and why the moon decides when you can see it.*
- The modules become the **tools** of the telling. They are visible in the structure layer (V), in a small "how it's made" line on each label, and in a syllabus index at the end, not in the chapter names.

## Three possible spines
| Spine | How it reads | + | − |
|---|---|---|---|
| **A. Descent** (space) | Moon → planet → coast and bay → water column → seafloor → you. Like *Powers of Ten*. | Intuitive and cinematic; matches "moon → land → below sea level"; one camera move | Time (the lunar month) can fade into the background |
| **B. One night** (time) | Dusk → moonrise → midnight → the fireworm display → dawn | Uses the clock; strong mood | Jumps around in space; hard to place each module |
| **C. Questions** (museum labels) | Why does it glow? Where? When? Who? What do you do to it? | Very clear for a visitor | Less flow; reads like a textbook |

**Recommendation: a hybrid.** A is the spine (descend through space), B is the soundtrack (the clock keeps running, the same night on every page), and C gives each stop its title (each chapter answers one question).

## A possible table of contents (descent)
| # | Chapter (question) | What you see | Real place / science | Modules inside | From the current plates |
|---|---|---|---|---|---|
| 0 | **The conductor**: who decides when the sea can glow? | The ocean planet and its moon going through its phases; the score | Moonlight washes out bioluminescence; glow is most visible at new moon | 6 spherical mapping, the clock | Ocean planet |
| I | **The pull**: how does the moon move the sea? | Tidal bulges on the planet (the water leans towards the moon); spring and neap on the score | M2 + S2, spring/neap tides | 6, tides | *new, small*: bulges on the planet sphere |
| II | **The bay**: where does the glow gather? | A bay built step by step: noise terrain → erosion carves the channels → flood fill finds the enclosed water → it glows; the tide opens and closes the mouth | Mosquito Bay (Vieques, Puerto Rico): a narrow mouth keeps the dinoflagellates in | 5 noise, 9 maps, 10 erosion, 11 biomes and flood fill | Seafloor map + Erosion + Biomes, **merged into one staged plate** |
| III | **The water**: what carries the light, and what hides it? | Currents carry plankton in through the mouth and trap them; moonlight caustics compete with the glow; new moon vs. full moon side by side; plankton migrate up at night | Diel vertical migration; moonlight vs. bioluminescence | 12–14 vector fields, 13 clouds/sky, 20 schedules, shaders | Currents + Caustics (+ the planned migration and sky) |
| IV | **The floor**: who lives in the glow? | Reef caves (voxels), kelp placed by depth and slope, migration routes between reefs, the fireworm display a few nights after full moon | Bermuda fireworm; coral spawning on lunar timing | 7–8 voxels, 15–16 distribution, 19 species, 21–22 networks | Voxel reef, Kelp, Reef paths (+ fireworms) |
| V | **The disturbance**: what do *you* do to it? | You swim as the jellyfish; everything lights up where you pass and fades back; the whole world together on one night | Dinoflagellates flash when stirred | excitation, 23–25 (LOD, streaming, fog, as they arrive) | Disturbance + World, **merged into the finale** |
| ✦ | **How it's made** (coda) | The structure layer of every plate; a syllabus index 1–25 → where each module lives | | all | *new*: the cover's index, moved to the end |

Note the new link in chapters II and III: **currents + flood fill together explain *why* bays concentrate the glow** (water carries plankton in, the enclosure keeps it). That's informative and it ties two modules into one idea.

## What changes from now
- **Merge**: Seafloor map + Erosion + Biomes become one staged "bay" plate (a process animation, which is also a class requirement). Disturbance + World become the finale.
- **Turn plates into layers**: Caustics becomes part of "The water" (the moonlight that competes with the glow), not a plate of its own.
- **Reinterpret**: the voxel reef as sea caves where the glow hides.
- **Add (small, high value)**: tidal bulges on the planet; a new-vs-full-moon split view; "paint a bay" (module 9) as the hands-on piece for an exhibition.
- **Already planned, fits right in**: migration (III), sky/clouds (III), fireworms (IV).

## Format: plates or scroll?
| Format | + | − |
|---|---|---|
| **Plates** (now: tabs + PageDown) | Already built; each plate stands alone | Feels like an app |
| **Scrollytelling** (scroll = descend; text beside a fixed 3D canvas; the camera flies between scenes) | Reads like an editorial piece; strong for a portfolio | Transitions between scenes are work |
| **Guided plates** (a "Next" spine with chapter title cards + an "Explore" toggle that brings the sliders back) | Most of the scrollytelling feel at a fraction of the cost; good for a kiosk | Less fluid than real scrolling |

Leaning: **guided plates** now (record mode is already halfway there), scrollytelling only if time allows. For an exhibition: an **attract mode** (the auto-tour loops on its own) and touch-friendly Next/Explore.

## The label of every plate (museum style)
1. **Title + question** (*The bay: where does the glow gather?*)
2. **What you're seeing** (one line)
3. **The real thing**: a place or a species (Mosquito Bay, Bermuda fireworm…)
4. **Legend** (colour key)
5. **How it's made**: a quiet line naming the techniques (noise · erosion · flood fill) with the module badges, plus the V layer for the full structure.

## Open questions
- When is the final (how many days are left)? That decides merge-only vs. new scenes vs. scrollytelling.
- Is merging plates OK (fewer, richer plates), or should every lab stay reachable (e.g. inside an "Explore" drawer)?
- Should the voxel caves stay, or does the floor chapter work without them?

Related: [[atlas-chapters]], [[final-route-moon-conducts]], [[moon-conducts-plan]], [[biomes-and-flood-fill]], [[tides]], [[moon-clock]]

## Decisions (2026-11-25, later)
- **The final is one week away** (around 2026-12-02).
- **Merging plates is OK**, as long as each merged plate makes clear what it contains. So merged plates get a visible **step bar** (e.g. *1 Terrain · 2 Erosion · 3 Flood fill · 4 Glow*), and each step names its technique.
- **The voxel caves stay, inside the dive**: the jellyfish can swim into caves and light up what lives there.

### Is it real? (caves)
- **Real:** flashlight fish (*Photoblepharon*, *Anomalops*) hide in reef caves and crevices by day and come out at night. Their glow comes from symbiotic bacteria in an organ under each eye, which they can cover to "blink". They use it to find prey, to escape ("blink and run") and to school together.
- **Real:** dinoflagellates flash when stirred in any water they live in, so stirring the water in a cave lights it the same way.
- **Not a documented phenomenon:** "glowing sea caves" as a named thing. The famous Blue Grotto (Capri) is lit by sunlight entering underwater, and the Waitomo glowworm caves (New Zealand) are insect larvae on land, not sea life.
- **The design idea that holds up:** a cave is where **moonlight can't reach**. So inside a cave the glow wins even on a full-moon night. The moon-vs-glow tension, made spatial. Cave dwellers follow the clock: flashlight fish leave the cave after dusk (module 20, schedules).

## Creatures: who's who
- **The jellyfish stays as "you"**: the player, the disturbance (glow or painted style). It has no schedule; you are the one who moves it.
- **Inhabitants with their own schedules** (they follow the clock, not you):
  | Creature | Where | Schedule (the real science) | Cost | Priority |
  |---|---|---|---|---|
  | Plankton (dinoflagellates) | everywhere | Rise at night, sink by day, stay deeper on bright moon nights (vertical migration) | low: already exists, add a target depth | must |
  | **Flashlight fish** | reef caves | Hide in caves by day, leave after dusk; blink their light organs | medium: a small school (instanced bodies, two glowing eye spots, simple schooling), "inside / outside the cave" from the hour | must |
  | Bermuda fireworms | the water near the surface | A glowing mating swarm about 3 nights after full moon, ~1 h after dusk | low: particles swirling in circles, switched on by the clock | nice, if ahead |
  | Hatchetfish (counterillumination) | open water | Belly glow matches the moonlight above (brighter moon → brighter belly) | medium | cut |
- So the population story is: **you** (the disturbance) + **the drifting light** (plankton) + **one creature with a daily schedule** (flashlight fish) + optionally **one with a monthly schedule** (fireworms). Modules 15–20 show up without being named.

## Plan with an art/design pass
Feature freeze at the end of Sunday, then two days for the look.
| Day | Focus | Work |
|---|---|---|
| Thu 11-26 ✅ (done 11-25) | structure | New chapters, museum labels, step bar for merged plates |
| Fri 11-27 ✅ (done 11-25) | the bay | Staged plate (terrain → erosion → flood fill → glow), currents through the mouth |
| Sat 11-28 ✅ (done 11-25) | caves | Voxel outcrop with tunnels in the dive, collision, flashlight fish with their schedule ([[caves-and-flashlight-fish]]) |
| Sun 11-29 | the water | Plankton migration, new vs. full moon split, tidal bulges; fireworms if ahead. **Feature freeze.** |
| Mon 11-30 | art pass 1 | Typography (a serif display face for titles, field-guide feel), chapter title cards (numeral, question, one fact), a colour script per chapter (moon silver → bay turquoise → water cobalt → floor navy → your cyan), museum-placard labels |
| Tue 12-01 | art pass 2 + test | Transitions between plates (fade through black / the camera diving), one consistent painted look (toon shading and ink lines where they fit), then a 1080p test recording and fixes |
| Wed 12-02 | record | Record, buffer. Sound design (ambient water, a low tone) belongs in the video edit, not the code |

Cut order if late: fireworms → the split view → transitions (use a simple fade).

## Update (2026-11-25, evening): one place + the descent
The chapters only connected in their titles, so two things were added before the water chapter: the whole atlas after the bay chapter now happens **in the bay**, and **Enter** plays a Powers of Ten **descent** from the planet into the water ([[one-place-and-the-descent]]). Remaining before the freeze: the water chapter (migration, the new vs. full split, "I · The pull").
