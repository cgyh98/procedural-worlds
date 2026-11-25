# Tides (two waves that drift in and out of step)

Step 2 of [[moon-conducts-plan]]. Code: `src/clock/tides.ts` (the maths), `src/modules/atmosphere/SeaSurface.tsx` (the surface in the dive), `src/systems/sea.ts` (where the water ends right now).

## Why there are tides
The moon's gravity pulls the ocean into two bulges, one facing the moon and one on the far side. The planet turns under them, so a coast passes two high tides a day (a **semidiurnal** tide). The sun does the same, a bit less than half as strongly.

## Tide prediction = adding sine waves
Real tide tables add up sine waves called **constituents**. The two biggest:

| Constituent | Cause | Period | Amplitude |
|---|---|---|---|
| **M2** | the moon | 12.42 h (the moon moves on, so tides come ~50 min later each day) | 1 |
| **S2** | the sun | 12.00 h | 0.46 |

Their periods are slightly different, so they drift in and out of step. That's a **beat**, like two guitar strings slightly out of tune:
- **in step** (new and full moon: sun, planet, moon in a line) → they add up → **spring tides**, the biggest range;
- **out of step** (first and last quarter: sun and moon at right angles) → they partly cancel → **neap tides**, about a third of the range (0.54 / 1.46 ≈ 0.37).

The beat repeats every **half** lunar month (14.77 nights), so there are two spring tides a month. On the score (debug) you can see it: the tide wiggles once per night and its envelope swells and shrinks twice per month.

```
tide(t) = (cos(2π·f_M2·t) + 0.46·cos(2π·f_S2·t)) / 1.46      → −1 … 1
```

## Fitting it to our clock
One clock unit = one night, and the clock only shows the 12 hours of night (it skips the day). So per visible night: **S2 does exactly 1 cycle**, and **M2 does 1 − 2/29.53**, falling 2 cycles behind per month. That lag is what locks the beat to the moon: springs land exactly on new and full moon.

## Variants (timeline dropdown)
- **moon + sun (M2 + S2)**: spring / neap, as above.
- **one sine (M2 only)**: two tides a day, the same every night. Simpler, and it shows why you need the second wave.

## Tidal flow
The **flow** is the slope (derivative) of the tide curve: + when the water rises (**flood tide**), − when it falls (**ebb tide**), 0 at high and low water (**slack water**). Computed numerically: `(tide(t+ε) − tide(t−ε)) / 2ε`. The kelp leans with it (Kelp → tidal lean), one way on the flood, the other on the ebb, upright at slack.

## Where it shows
- **Timeline**: `tide ▲ +0.62` (▲ flood, ▼ ebb, • slack) and the tide-model dropdown.
- **Score** (debug): the blue tide curve under the moon phase.
- **World / dive**: the sea surface sits at `SEA_LEVEL + range × tide` and rises and falls with it. The player and camera can't leave the water; plankton above it don't glow.
- **Biomes & tides** lab: *follow clock* → water level = mean + range × tide. The flood fill re-runs every time the level moves a 0.01 step (not every frame: it's too heavy), so bays open at high water and close off at low water by themselves.

## Snell's window (how the surface looks from below)
Light bends when it enters water (refractive index 1.33). Seen from below, the whole sky is squeezed into a disc straight overhead, 48.6° from vertical (the critical angle, sin θ = 1/1.33). Outside the disc the surface is a mirror (**total internal reflection**) showing the dark water. The shader colours each pixel by the angle between the view ray and the rippled vertical: sky inside, mirror outside, a bright rim at the edge. From the follow camera you mostly see the mirror at a shallow angle, so ripple faces tilted towards you get a moving sheen.

Related: [[moon-clock]], [[moon-conducts-plan]], [[final-route-moon-conducts]]
