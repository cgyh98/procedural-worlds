# The painted night: the atlas's look

**Decided 2026-12-18.** Related: [[blend-live-and-velvet]], [[velvet-atlas-preview]], [[lookdev-gallery]].

![[painted-night-port.png]]

## Context

The live site had a glow look (additive light, bloom, film grain). The look-dev gallery found *Velvet Painted Night* (colour in soft painted steps, paper grain, a navy / turquoise / amber palette). A preview (`?look=velvet`, then `?look=blend`) repainted the real atlas at runtime, and the **Style lab** turned every difference between the two looks into a slider, per level, with A/B comparison.

## Options

1. Keep the live glow look.
2. Full velvet everywhere (flat painted discs for plankton, everything replaced).
3. A balance per level, found by eye in the Style lab.

## Choice

Option 3, the values picked in the Style lab ("your pick"):

| Level | Look |
|---|---|
| The moon, the surface | Velvet light, fully painted (drawn coasts, light in soft steps, painted sky and water, the kayak drawn like the jellyfish) |
| The bay (Terrain, Erosion, Tides & flood fill) | Almost the live look (paint 0.14), smaller and brighter plankton dots (0.77, 1.3) |
| Below the water | Velvet colours with light that behaves like light: soft points, dark water, the jellyfish's colour wave |
| Everywhere | Bloom 0.8 from brightness 1, ACES tone mapping, no film grain |

## Why

- Contrast, not size, makes small lights visible: the bay stays dark and plain so its plankton read.
- Above the water stays closer to reality; below the water has room for fantasy (colour waves, amber).
- Amber keeps one meaning: *you disturbed this*.

## How it is built (the port)

`src/style/paint/` is its own module:
- `rules.ts`: the GLSL for each kind of material (planet, contours, bay, water, hull, body, cave, dab, bell, ribbon…), one set above and one below the water.
- `paint.ts`: `paint(material, rule, plate)` adds a rule to the END of a material's own shader with `onBeforeCompile`, so the module's shape, motion and excitation stay its own; only the final colour is painted. `usePaint('rule')` is the same as a ref for JSX materials.
- `plates.ts`: per step, its level, light direction and how much calm moonlight it gets.
- `shared.ts` + `PaintDriver.tsx`: the palette and per-frame values (time, the player's trail, paddle dips); below the water the driver also sets the water colour.

Each module says what its materials are: e.g. `currents/Plankton.tsx` → `usePaint('dab')`, `voxels/Scene.tsx` → `usePaint('cave')` plus the `vpData` "under a roof" attribute, `distributions/kelpRibbons.ts` draws the kelp as painted ribbons. *How it's made* is not painted.

The preview, the Style lab and `?look=` were removed. The look-dev gallery (`?lookdev=true`) stays as the record of the exploration.
