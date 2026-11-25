# The moon clock (one number the whole world listens to)

Step 1 of [[moon-conducts-plan]]. Code: `src/clock/`.

## The idea
Before, the moon phase was a slider (and the planet's orbiting moon also wrote it). Now there is a **clock**: a single number `t` measured in **nights**.

- `13.4` = night 13 of the lunar month, 40 % of the way through tonight.
- Whole part → which night (0 … 29.53, the **synodic month**, new moon to new moon).
- Fraction → the hour: dusk 18:00 at 0, dawn 06:00 at 1.

Everything time-related is **derived** from `t`, so there's one source of truth and the systems can never disagree:
- `phase = f(t)` the lit fraction of the moon;
- `hour(t)` the time of night (used later by migration and the fireworm display);
- the planet's moon sits at orbit angle `2π · t / 29.53` (0 = towards the sun = new moon).

## The phase curve (dropdown variant)
| Model | Formula | What it means |
|---|---|---|
| **cosine** (real) | `(1 − cos(2π · t/29.53)) / 2` | θ = sun–planet–moon angle grows evenly with time; the lit fraction is `(1 − cos θ)/2`. The moon lingers near new and full and changes fastest at the quarters. |
| linear | triangle wave `1 − |2f − 1|` | Same change every night. Simpler, wrong: good for seeing why the cosine is right. |

## Who writes `moonPhase` now
- **Clock mode** (default): only the `ClockDriver` (inside the canvas, `useFrame`) writes the store, and only when the value changed by > 0.002 so React isn't re-rendered every frame. The atmosphere's moon-phase slider is disabled and just mirrors the value; the planet's moon reads the clock for its orbit angle.
- **Manual mode**: the clock pauses and the old controls own the phase (the slider, the orbiting moon). For showing a specific state on purpose.

## The timeline and the score
- **Timeline** (bottom of every tab): ▶/❚❚, speed (1 night = 2 min … 1 s), a scrubber over one month, the readout (night, hour, phase, a moon icon drawn from the phase: the terminator is half an ellipse of width `r·|2·lit − 1|`), the phase model and the mode.
- **Score** (debug layer): every system that listens to the clock registers a curve `fn(t) → 0…1` in `score.ts`; the panel draws them over one month with a playhead. Tonight only the phase is there; tides, migration depth, cloud cover and the fireworm display will add theirs. Like sheet music: one clock, many instruments.

## Why per-frame data stays out of React
`clock.t` changes every frame. Putting it in the zustand store would re-render every subscriber 60× a second. So `t` lives in a plain object (`clock.ts`, like `systems/player.ts`); the timeline copies it into the DOM ~20× a second with its own `requestAnimationFrame`, and only the **settings** (playing, speed, mode, model) are React state (`useClock.ts`).

Related: [[moon-conducts-plan]], [[final-route-moon-conducts]], [[spherical-mapping]]
