# The blend: one look between the live site and velvet

> **Ported 2026-12-18:** this look is now the atlas's own (no `?look=` needed). The Style lab and the preview were removed; see [[painted-night-style]] for how it is built.

2026-12-10. Feedback on [[velvet-atlas-preview]]: the undersea colours are beautiful, but the glowing particles became too big and *less* visible, and the live site is stronger from the moon down to the kayak. This is the middle version.

See it: add **`?look=blend`** to the atlas's URL, before the `#`.

![[blend-compare.png]]

## What comes from where

| Level | Look |
|---|---|
| The moon, The bay, The surface | Live colours with painted touches (added 2026-12-11, see below); the kayak keeps its glowing paddler |
| Below (all its steps) | Velvet colours and painted kelp, with light that behaves like the live site's |
| How it's made, the interface | The live site |

Above, the atlas's colours lead and velvet adds to them; below, velvet's colours lead. Diving is still the moment the colour opens up.

## Why bigger was less visible

The eye reads **contrast**, not size. The velvet plankton were flat discs with a ring around them, on fairly light navy water: large, but close in brightness to what was behind them. They looked like objects, not light. A light is brightest at its centre and fades out without an edge. So:

- **Plankton are soft points again**: a small hot centre plus a halo, each a bell curve, `exp(-d²)`. The centre goes above 1, so bloom spreads it.
- **The water is darker**, so a small light stands out more.
- **Excitation is compressed** with `1 - exp(-x)`: it rises quickly and then flattens. Faint plankton still show, and only the hardest-stirred ones reach amber.
- **Amber means "you did this"** in the water. The sparks on reef routes glow on their own, so they stay cool.
- **The jellyfish pulses in colour** (2026-12-11). The first blend made it a white lamp, which hid velvet's travelling colours. Now each squeeze sends a wave from the crown to the tentacles: turquoise → pale → coral → amber over a violet and sea-green body. Two things make it work: the wave is shorter than the bell, so several colours show at once, and brightness stays near 1, because very bright colours all turn white on screen. Its amber fits the rule: the jellyfish is you.

![[blend-jellyfish-pulse.png]]
- **Bubbles** are about half the size and fainter; they were competing with the plankton.

## Above the water (2026-12-11)

![[blend-compare-above.png]]

Below, velvet replaces the colours. Above, each rule **starts from the live pixel** and adds only what velvet does better. The `paint` slider mixes the two: `mix(live, painted, paint)`.

| View | Kept from the live site | Taken from velvet |
|---|---|---|
| Planet | Earth colours, day and night, black space | Coasts drawn per pixel, sea depth in soft steps, shallow water glowing on the night side, most where the moon pulls the tide |
| Terrain | The blue relief | Contour lines, every fourth one cream |
| Erosion | The blue relief | Pale sand where sediment settled, darker channels |
| Tides & flood fill | Green islands, blue sea, tide-borne plankton | Paler shallows, enclosed lagoons as one clear light |
| The surface | Calm composition, moon path, glowing paddler | A deeper sky, islands in moonlit planes, a brushed wake broken into sparks, rings at each paddle dip |

Two ideas worth remembering:

- **Amber has one meaning in the water: you disturbed this.** Coasts and lagoons glow on their own, so they stop at pale turquoise. In the first version they were amber, and the planet looked like it had lava. (Exception: the cave lab below still has a little amber.)
- **Soft steps.** Light is 40 % smooth and 60 % stepped. Fully stepped looks like a poster; fully smooth looks like plastic.

## The kayak: the jellyfish's drawing, the live site's colours (2026-12-11)

![[blend-kayak-pulse-frames.png]]

**Rule: above the water the colours stay close to reality; below the water there is room for fantasy.** Real bioluminescent bays glow blue-green, so the surface keeps the live site's light (`glowPalette.ts`: electric-blue shells, an ice-white heart, sea-green lines fading to deep blue). The warm colours (coral, amber) stay underwater, on the jellyfish.

What the kayak shares with the painted jellyfish is the **drawing**:

| Jellyfish | Kayak |
|---|---|
| Colour in soft fields (40 % smooth, 60 % stepped) | The hull: navy fields lit by the moon, from the smooth normal (no plank grain) |
| Glowing rim, translucent bell | The paddler and paddle: translucent electric-blue shells with a glowing rim |
| Bright inner core | A small ice-white heart in the paddler's chest |
| Lines of light (tentacles, canals) | The gunwale line, sea-green at the bow → deep blue at the stern, brighter the faster you paddle |
| The squeeze: a wave from the crown down | The stroke: a wave from the heart out along the paddle and the gunwale (sea-green → ice-white only) |

The surface plankton and the wake use the same live ramp, `vpLiveHeat` (sea-green → cyan → ice-white), instead of the turquoise → amber one used below.

How the pulse works: the hull shader gets `uStrokeAge` (seconds since a blade dipped), `uHeart` (where the chest is) and `uPart` (0 = hull, 1 = paddler and paddle, which share the hull's uniforms through a second material). Light = a band `exp(-x²)`, `x = (age × 0.9 − distance from the heart) / 0.11`: it travels outwards and fades. The live look ignores these values.

A lesson from tuning it: shader colours are in **linear light**, and the screen converts them at the end, which brightens dark values. A navy written as (0.07, 0.14, 0.34) came out slate grey; the live navy #0f1a3a is about (0.005, 0.01, 0.04) in linear.

The blend uses the sculpted hull by default; the kayak drawn in light is still in *Kayak & glow → body*. The hull is fully painted whatever the `paint` slider says, since the live site has no sculpted hull to blend back to.

## Style lab (2026-12-18): balancing the two styles by hand

![[style-lab-presets.png]]

Experimentation only (`?look=blend`, never on the live site). *Adjust → Style lab* turns every difference between the live look and velvet into one slider or switch, so the balance can be found by eye and two versions compared on the same frame. It replaces the two "Blend:" panels and, in the blend, the shell's *Glow* panel.

| Control | 0 / off | 1 / on |
|---|---|---|
| **Both levels** | | |
| steps | smooth light (live) | light in painted steps (velvet) |
| paper | no paper grain | velvet's paper grain (up to 2) |
| **Above / below the water** (each has its own) | | |
| paint | the live pixel | painted |
| warm glow | live blue-green (sea-green → cyan → ice-white) | velvet turquoise → pale → (coral) → amber |
| bloom, bloom from | how much light bleeds, and from what brightness | |
| ACES | colours clip, saturated (live) | bright colours roll off to white, like film (velvet) |
| film grain | moving noise over the frame (live 0.12) | |
| **Below only** | dot size, dot glow, jellyfish, water | |

- **start from:** the presets *live*, *blend* (as built on 12-11) and *velvet*. The live preset gets close to the live site, not exactly: the sculpted kayak and painted jellyfish stay (switch them in *Kayak & glow → body* and *Player body → style*), and some objects are still repainted.
- **compare:** *save as A*, *save as B*, then **B** on the keyboard flips between them. The badge at the top says what is on screen: A, B, a preset, or *custom*.
- **copy settings** puts the values on the clipboard as JSON, to paste into a message or a note.
- Values are kept in the browser (localStorage) across reloads.

How it works: `labStore.ts` is a small zustand store; `StyleLab.tsx` is the leva panel that writes it. The shaders read it every frame through uniforms (`vpSteps`, `vpGrain`, `vpMix`, `vpMixBelow`, `vpWarmAbove`, `vpWarmBelow`…), and `App.tsx` reads it for the post-processing. Each "balance" is a `mix(a, b, t)`: for example `vpBands` now returns `mix(smooth, stepped, vpSteps)`, and every painted pixel ends with `mix(livePixel, painted, paint)`.

![[style-lab-panel.png]]

## Style lab, per level (2026-12-18, later)

The chosen look (preset **your pick**, the default now): **the moon = blend · the bay = blend with paint 0.5 · the surface = velvet · below = blend**. So each level has its own folder: *the moon*, *the bay*, *the surface*, *below the water*, each with paint, dot glow, dot size, warm glow, bloom, bloom from, ACES and film grain. *All levels* keeps steps and paper. (The bay folder covers its three steps: Terrain, Erosion, Tides & flood fill.)

### The bay: making the plankton dots visible

![[style-lab-bay-dots.png]]

Left: your pick. Middle: every dot control pushed (dot glow 3, dot size 1.5, water 0.5, shallows 0, bloom from 0.4, film grain 0.04). Right: the same with warm glow 1.

The dots are a **contrast** problem: at paint 0.8 the shallow water turns pale teal and the dots drown in it. The controls, from most to least effect:

| Control | Move it | Why it helps | What it costs |
|---|---|---|---|
| dot glow | up (2–3) | brighter dots, the most direct | past ~3 they turn white |
| water | down (0.5–0.7) | darker water behind = more contrast | the sea reads less as shallow / deep |
| shallows | down (0–0.4) | removes the pale teal the dots disappear into | you lose the depth reading of the shallows |
| paint | down (0.3–0.5) | the live water is darker than the painted one | fewer drawn edges and painted steps on the islands |
| dot size | up (1.1–1.5) | each dot covers more pixels | too big and a spark reads as a disc |
| bloom from | down (0.4–0.6) | dim dots get a halo too | the islands' bright edges also start to glow |
| bloom | up | bigger halos | everything gets hazier |
| film grain | down (≤ 0.05) | grain is the same size as a dot, so it hides them | less "printed" feel |
| warm glow | up | warm dots stand out on blue water | amber should mean "you stirred this"; here nobody did |
| lagoon glow | down a little | the eye stops going to the lagoons first | the flood fill's answer is less obvious |

Suggested route: water → shallows → dot glow, then fine-tune with paint and dot size. Save each step as A and B and compare with the B key.

### The final pick (2026-12-18)

After playing with the sliders, **your pick** became: velvet light on every level (paint 1, warm glow 1, bloom 0.8 from 1, ACES on, no film grain, steps 1, paper 1, water 1), except **the bay: paint 0.14, dot size 0.77, dot glow 1.3**. Almost unpainted water is darker, so the drifting plankton dots show; smaller, brighter dots read as sparks.

Compared with the first pick, the moon and below moved from blend to velvet light (below keeps its soft points, dot size 1).

## Files

`src/lookdev/atlas/labStore.ts` + `StyleLab.tsx` (the Style lab), `src/lookdev/atlas/aboveRules.ts` (the rules above the water), `src/lookdev/atlas/VelvetPreview.tsx` (the `SOFT` rules for below), `src/App.tsx` (which levels are painted), `src/modules/surface/KayakLight.tsx` (the live kayak), `src/modules/surface/Scene.tsx` (the dropdown), `src/hero/KayakBody.tsx` + `kayakShader.ts` (the stroke pulse uniforms).
