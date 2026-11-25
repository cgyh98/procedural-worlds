# The moon conducts: plan for the final

Route chosen from [[final-atlas-routes]] (decision: [[final-route-moon-conducts]]). Final due ~2026-11-23.

## Core idea: one clock, everything listens
`moonPhase` stops being a slider and becomes the output of a clock with two time scales:
- **time of night** (hours): moon position in the sky, when plankton rise, when displays happen;
- **lunar day** (0…29.5): the phase. Illuminated fraction = `(1 − cos(2π · day / 29.5)) / 2` (the synodic month, compressed so a month plays in a minute or two).

Every system reads the clock and turns time into behaviour.

## Where the clock lives
| Option | Trade-off |
|---|---|
| **A. Global clock in the shell** (recommended) | Timeline bar on every tab (▶ / pause, speed, scrub). Each lab reacts on its own; the World shows everything together |
| B. A new "Moon cycle" tab | Simpler, but labs stay frozen and the cycle lives in one place |

## Instruments (one per day, each self-contained)
| # | Instrument | Real science | Module |
|---|---|---|---|
| 1 | Clock + timeline; moon phase from the cycle; the planet's moon orbits with it | synodic month | 6 + shell |
| 2 | Tides: two highs a day, spring (new/full) vs. neap (quarters); Biomes flood fill runs live, bays open and close | spring / neap tides | 11 |
| 3 | Vertical migration: plankton rise at night, sink by day, stay deeper on bright moon nights | diel vertical migration | 20 |
| 4 | Clouds on a wind field: noise clouds advected by wind block moonlight → glow more visible under cloud | moonlight vs. bioluminescence | 13 |
| 5 | Fireworm display: glowing swarm ~1 h after sunset, ~3 nights after full moon | Bermuda fireworm | 19, 20 |
| 6 | The score (debug): a graph under the timeline with every instrument's curve + a playhead | — | debug layer |

## Schedule
| Day | Step |
|---|---|
| 11-16 | Clock + timeline |
| 11-17 | Tides |
| 11-18 | Migration |
| 11-19 | Clouds + wind |
| 11-20 | Fireworms |
| 11-21 | The score + World polish |
| 11-22–23 | Buffer, presentation prep |

If time runs short, drop fireworms or clouds; the core still works.

Related: [[atlas-over-game]], [[final-presentation-plan]]

## Review and improvements (2026-11-16)
Problems in the first draft and the fixes:
1. **Three writers of `moonPhase`** (planet's moon, atmosphere slider, the clock) → the clock is the only source; the planet's moon reads it to orbit; the slider is a manual override that pauses the clock.
2. **Two time scales** → one number `t` in nights (13.4 = night 13, 40 % through): phase = `t / 29.5`, fraction = hour of night. One slider, one playhead, one score axis.
3. **Tides and clouds had nowhere to show in the World** → a translucent **sea surface** at `SEA_LEVEL` that moves with the tide (kelp band follows); the flood fill stays in the Biomes lab and re-runs only on tide steps. Clouds become a 2D **Sky** lab (cloud noise on a wind field, reusing the Currents field code); the cover above the player dims the night light and caustics: in the World you see the effect, not the clouds.
4. **Migration had no reference depth** → a target-depth curve relative to `SEA_LEVEL`; plankton are pulled toward it.
5. **No algorithm variants** (class requirement) → phase: linear / cosine; tide: 1 sinusoid / M2 + S2; migration: threshold / light-driven; clouds: static / advected.
6. **The score came last** → built with the clock on day 1 as an empty graph; every instrument adds its curve.
7. **Order by dependency**: clock → sea surface + tides → migration → sky → fireworms → polish.
8. **A minimum version per day**, so a slipped day still shows something.

### Revised schedule
| Day | Step | Minimum | Variant |
|---|---|---|---|
| 11-16 ✅ | Clock (`t` in nights), timeline, score with the phase curve, single writer of `moonPhase`, manual override ([[moon-clock]]) | clock + phase | phase: linear / cosine |
| 11-17 ✅ (built 11-25) | Sea surface + tide curve, kelp leans with the tidal flow, Biomes flood fill on tide steps ([[tides]]) | surface moving | tide: 1 sinusoid / M2+S2 |
| 11-18 | Vertical migration (hour + moonlight → target depth) | depth shifts | threshold / light-driven |
| 11-19 | Sky lab: clouds on a wind field; cover dims light + caustics | static cloud map | static / advected |
| 11-20 | Fireworms: scheduled ~3 nights after full moon, 1 h after dusk | timed swarm | — |
| 11-21 | World polish, score complete, walk-through | | |
| 11-22–23 | Buffer | | |
