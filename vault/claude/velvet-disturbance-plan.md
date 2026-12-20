# Velvet Painted Night, tuned for the disturbance: plan for a sample

Context: in the [[lookdev-gallery]] the Velvet Painted Night style reads well as a painting but badly as the game's core rule. "You are the disturbance" needs a dark calm and an earned light; the velvet row is lit everywhere, so excitation only adds a little on top of an already bright frame.

## Why it fails right now (diagnosis)

1. **Resting light is too high.** `diffuse: 0.9` puts every object in its lit toon band at rest. Nothing is left for the glow to reveal.
2. **Excitation is just an additive tint.** The glow adds colour but does not change the *shading*: a calm rock and a stirred rock have the same bands.
3. **Grain is uniform.** Hash grain covers the glow as much as the shadows, so the bright spots look dirty instead of clean.
4. **One glow colour everywhere.** Plankton, wake and bell mix the same two colours by a sine; there is no "how disturbed" reading.
5. **Bloom is continuous.** The soft bloom halo is the only non-painted element in the frame, so the glow looks pasted on.

## The principle: light is earned

In this style the toon bands *are* the excitation scale. At rest an object sits in its darkest band (navy, one value, grainy paper). Moonlight adds only a thin pale rim (the moon competes for the dark). Excitation lifts the object through the bands: shadow → mid → lit → emissive core. Every disturbed thing is literally painted in more layers than a calm one.

## Shader changes (in the gallery only, as a second velvet variant)

- **Band lift:** `shade = toon(ndl × rest + excite × lift, 3)`; `rest ≈ 0.25`. Calm = dark; stirred = lit.
- **Stepped glow:** quantise the glow amount to 3 steps before it hits bloom, so even the bloom halo has edges (a painted halo, not a photographic one). Keep bloom intensity low (≈ 0.8) and threshold high (≈ 1.0); the emissive core is the only thing above threshold.
- **Grain that respects light:** `grain × (1 − glow)`. Paper texture in the calm, clean paint in the glow.
- **Two-tone glow by strength:** low excitation = cool (cyan / sea-green), high excitation = warm (peach / amber). The hue tells you how hard something was stirred. This is where the palette question lives (see below).
- **Moon rim:** thin pale band `toon(pow(1 − N·V, 3), 2)` in the moon colour, scaled by moon phase. Full moon = more rim everywhere = glow harder to see, which is the real science.
- **Wake as a brush stroke:** replace the Gaussian band with a stepped ribbon (3 bands, hard edges, slight hatching along its length) that fades by dropping bands, not by dimming.
- **Plankton as dabs:** hard-edged dots with 2 brightness steps; an excited dab gets a warm centre and a cool ring (two strokes).
- **Jellyfish:** the bell's lit band appears only on contraction; tentacles get stepped alpha along their length; the pulse fires a stepped ring on the floor (the velvet version of the noir sonar).
- **Planet view:** coast glow stepped by the same lift rule, driven by the moon's distance (the moon conducts); atmosphere limb as two painted rings.

## Palette: three options

| Option | What it is | For | Against |
|---|---|---|---|
| **A · Current palette** | `src/style/palette.ts`: navy shadows, ultramarine / cobalt mids, periwinkle / soft violet lit, cyan / pale aqua glow, peach as the single warm accent; sea-green tentacles from `glowPalette.ts` | Matches the hero art direction and everything already built; peach is a natural "hot" end for excitation | Near-monochrome blue; low-excitation glow (cyan) is close to the lit blues, so the cool end of the scale may read weakly |
| **B · Velvet as sampled** | navy / amber / turquoise (the gallery's current velvet) | Strong warm / cool contrast; amber reads as "light" immediately | Breaks with the art direction; amber on blue drifts toward a generic cosy-game look |
| **C · Current palette + a hotter top (recommended)** | Option A for everything, with excitation's warm end running cyan → pale aqua → peach → a small amber tip only at maximum excitation | Keeps the palette; the warm tip is reserved for the strongest disturbance, so it stays rare and meaningful | One more colour to govern; needs a rule (amber only above excitation ≈ 0.8) |

Recommendation: build the sample with **C**, and put the palette behind a dropdown (A / B / C) so the choice is made by looking, not by arguing.

## How the sample is built (steps)

1. **Style variant.** Add `velvet2` ("Velvet · disturbance") to `styles.ts` with `diffuse 0.25`, bloom 0.8 / 1.0, grain 0.14, and a `palette` field (A / B / C) with the ramp colours above.
2. **Shader.** Add the band-lift, stepped glow, grain-by-light and two-tone ramp to the velvet branch of `shaders.ts` (surface, water, particles). The existing velvet branch stays as the control.
3. **Gallery controls.** A small panel for the velvet variant: resting light, lift, bands, grain, warmth (where peach starts), palette dropdown. Each slider with a tooltip, as in the atlas.
4. **Calm / disturbed A/B.** A "hold" key that stops the kayak and the jellyfish so the frame decays to its calm state, then release. This is the test: calm must be dark and still beautiful; disturbed must be unmistakable.
5. **Side by side.** A fifth tab "Velvet vs Velvet·disturbance" showing both rows so the before / after is one screenshot.
6. **Capture.** Headless screenshots of calm and disturbed for each of the three views, saved to `vault/assets/` (local only).

Rough size: a session. Steps 1–2 are most of the work; 3–5 are small.

## If it wins: porting into the atlas (later, not part of the sample)

- `src/modules/disturbance/heroShader.ts` already has the toon shader: add band lift and grain-by-light there.
- Kayak, caustics and the atmosphere dome have their own shaders: add the stepped glow and moon-rim terms.
- Plankton / sparkles Points shaders: the dab look and the two-tone ramp.
- Palette stays in `src/style/palette.ts`; the ramp becomes a small function `excitationColour(e)` used by every glowing thing, so the one rule has one colour rule too.
- The shell's Noise pass goes to 0 and grain moves into the shaders, so it can respect light.

## Open decisions (after seeing the sample)

- Palette A, B or C.
- Whether the warm tip is peach only (art direction) or allowed to reach amber.
- Whether the planet view gets the same treatment or stays as the atlas cover.
