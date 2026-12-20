# The whole atlas in First velvet: a preview

> **2026-12-18:** the preview was replaced by the real port, see [[painted-night-style]]. `?look=velvet` and `?look=blend` no longer exist.

2026-12-09. The colours picked from [[velvet-palettes]] are **First velvet** (navy, turquoise, amber) on the disturbance version of the painted style ([[velvet-disturbance-sample]]). This note shows every section of the app in that look before porting it.

See it live: add **`?look=velvet`** to the atlas's URL, before the `#`. Without it the atlas is unchanged.

![[velvet-atlas-overview.png]]

## How the preview works

These are the real scenes, not drawings. `src/lookdev/atlas/VelvetPreview.tsx` goes through the objects of whatever plate is open, sorts each material into a kind (solid, water, glow, plankton, sky…) and adds the painted rules at the end of its shader. Three.js allows this with `onBeforeCompile`, a hook that changes a shader just before the graphics card compiles it. Geometry, simulations and movement are untouched; only the final colour is replaced. The interface colours come from `velvetPreview.css`.

It is a preview, not the port: in a real port each module would own its painted material, and this file would go away. For the preview, the only production file touched is `App.tsx`, which loads it if the URL asks for it.

## What each section shows

| Section | What the style does there |
|---|---|
| Ocean planet | Night planet with smooth coasts; shallows glow where the moon raises the tide, amber only at the peak |
| Terrain | Contour lines over tones that step with height, every fourth line cream |
| Erosion | Carved rock is darker, settled sediment is ochre sand |
| Tides & flood fill | Dark flat sea; water the flood fill finds enclosed glows, and grows or shrinks with the tide |
| The surface | The wake is one brush stroke, each paddle dip opens a ring, nearby rock catches the light |
| Currents | Dabs whose brightness is the speed of the flow |
| Moonlight | Caustics as cream lines: this is moonlight, so it never uses the glow colours |
| Caves | Plain blocks outside; only faces under a roof glow |
| Kelp, Reef routes | Painted kelp with leaves, cool turquoise; amber is kept for disturbance |
| The jellyfish, Everything | The squeeze travels bell → tentacles as a band of heat; plankton warm up near it |

## How the weak spots were solved

The first version had five. The idea behind most fixes is the same: **let the data choose the paint**. Each plate already computes something that makes it different from its neighbours, so that number is passed to the shader and decides the colour.

- **Terrain, Erosion and Caves looked alike.** Each now shows its own data. Terrain draws contour lines: a line appears where the height crosses a multiple of a fixed step. Erosion compares each point's height with its starting height: lower means carved, higher means sand settled there. Caves check whether there is rock above a face.
- **The planet's coasts were angular.** Colour was decided once per triangle, so coasts followed triangle edges. Now the height above the sea is stored at each corner, the graphics card blends it across the triangle, and each *pixel* decides whether it is land or sea. The mesh did not get finer.
- **Tides & flood fill was dim.** The sea is darker and flatter and the fog lighter, so the enclosed lagoons are the brightest thing on the plate.
- **Kelp was one pixel wide.** Graphics cards draw lines at a fixed width, so each strand is now a ribbon: a strip of triangles turned towards the camera, with alternating leaves. It reads the same positions the simulation writes, so movement is unchanged.
- **Debug views had lost their data colours** under the paint. The painted rules now step aside in debug mode. Checked: planet, terrain, erosion, tides, currents, moonlight, caves, kelp, reef routes. Not checked: surface, jellyfish, Everything.

## Still to watch

- In the Kelp plate the camera is far away, so the plants still look small. They read well in Everything.
- At some tides the lagoons are tiny; the large one opens as the tide falls (about -0.3).
- The large lagoon is the only big amber area outside disturbance. It is true to the idea (trapped plankton), but it is a choice.

## Files

`src/lookdev/atlas/`: `VelvetPreview.tsx` (sorts and repaints), `velvetGlsl.ts` (shared painted rules), `plateData.ts` (the per-corner data), `kelpRibbons.ts`, `velvetPreview.css`.
