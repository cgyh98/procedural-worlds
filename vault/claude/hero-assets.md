# Hero assets: the kayak and the jellyfish as reusable bodies

Context: before the look-dev decision, the kayak and the jellyfish were upgraded into polished, tactile hero assets and split out of the atlas's controllers so the same meshes can be mounted anywhere (the atlas plates, the [[lookdev-gallery]]). Controls, camera, the excitation rule and the player store did not change.

## The split: controller vs body

- **Controller** (unchanged files, trimmed): `src/modules/surface/Kayak.tsx` (keys, autopilot, shore collision, follow camera, paddle swirls) and `src/modules/disturbance/Player.tsx` + `Jellyfish.tsx` (movement; style choice). They write a small **pose** object each frame.
- **Body** (new, `src/hero/`): `KayakBody.tsx` and `JellyfishBody.tsx` only draw. They read the pose and take their materials as props, so the atlas passes its glow or painted materials and the gallery passes its styled ones.

The pose is a plain mutable object, like `systems/player.ts` (per-frame values never go through React state). The atlas's `player` object already has the jellyfish pose's fields, so it is passed directly.

## Kayak (`src/hero/`)

- `kayakGeometry.ts`: a **lofted hull**. A cross-section is swept along the centreline; its half-width, depth and deck height follow smooth profiles that taper to a point at both ends (`(1 − u²)^k`), with a finer bow and a little sheer. The **cockpit** is a bowl pressed into the deck inside an oval; a torus is the coaming.
- `kayakShader.ts`: dark, wet, moon-lit. **Procedural hull texture** as a height field (planks along the hull + fine noise); the fragment shader samples it at three nearby points and the differences tilt the normal, which is what a normal map does, computed on the fly. **Wet sheen** = Blinn-Phong with a tight exponent weighted by Schlick Fresnel. A **line of light** on the gunwale in the tentacle green keeps it in the jellyfish's language; excitation brightens it. A **warm bow accent** (peach, above 1 so it blooms) is the one warm note.
- `KayakBody.tsx`: **pitch** (bow lifts with speed, nods with the swell), **bank** (leans into turns; turn rate measured from yaw change and smoothed), and the **double-blade paddle** on a rhythmic stroke: the shaft rolls side to side and sweeps back; when the roll changes sign a blade dips and `onDip(side, worldPos)` fires, alternating left / right.
- In the atlas, each dip spawns a burst of sparks whose velocity rotates a little every frame, clockwise on one side and anticlockwise on the other, so each burst curls into a small **eddy**.

## Jellyfish (`src/hero/`)

- `jellyfishGeometry.ts`: a **sculpted, scalloped bell** built from latitude rings; the radius profile is fuller than a sphere near the top, has a slight waist, flares at the margin, and the rim is scalloped into lobes that also wave up and down. The geometry stores (φ, lat) as uv for the canals.
- `bellWave.ts`: the **propulsion as a vertex wave**. `wave = max(0, sin(phase − (1 − lat) × delay))`: the contraction starts at the apex and arrives at the rim later; vertices are pulled towards the axis (more at the rim) and the apex lifts. Any material can include the chunk: the glow membrane, the painted toon shader and its ink outline (both got a `bellWave` option in `heroShader.ts`), and the gallery's styled shader.
- `jellyfishShader.ts`: the **membrane**. Fresnel edge for colour and opacity (thin tissue is bright at its edge), **radial canals** as spokes along φ fading towards the apex and flashing with the pulse, a muscle ring near the margin, and excitation brightening the whole membrane.
- `chains.ts`: **Verlet chains** with drag. A point keeps most of last frame's motion (damped by water drag), gets a push along "down" plus a sway, then is pulled back to a fixed distance from its neighbour (two passes). They lag when the bell turns or pulses. Drawn as line segments (glow) or camera-facing ribbons (painted). The same module draws the **oral arms**: four shorter chains under the bell, as frilly ribbons whose width ripples along the arm.
- `JellyfishBody.tsx`: bell tilts bell-first towards the swim direction; the pulse phase advances faster when swimming faster; the chains' roots follow the rim's squeeze so a pulse ripples down the tentacles; `onPulse` fires at the start of each contraction.

## Gallery changes

The dioramas now mount `KayakBody` and `JellyfishBody`. Blade dips start wake rings at the blade and excite the sparkles there; each pulse fires the sonar ring. Key **M** (or `?materials=atlas`) draws the bodies with the atlas's own materials inside any style, to compare. The gallery opens with `?lookdev=true` on the main page (routed in `src/main.tsx`; it imports nothing from the atlas).

## Verified

Headless Chrome renders of the four styles, the compare grid, the expanded surface and dive views (styled and with atlas materials), and the atlas plates `#surface` and `#disturbance`: no page or shader errors. Later checked in real time with key presses: the kayak's follow camera settles behind the boat. Swimming fast showed the tentacles splaying sideways; fixed in `chains.ts` (`MOMENTUM`).
