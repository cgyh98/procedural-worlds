# Velvet · disturbance: the sample

Built 2026-12-09 from [[velvet-disturbance-plan]], in the [[lookdev-gallery]] only. The atlas does not use this look yet.

Open `?lookdev=true&style=velvet2` (add `&expand=dive`, `surface` or `planet` for one view, `&palette=A` or `B` for the other palettes, `&layout=velvet` for before / after).

- **H** holds still: the kayak, the jellyfish and the moon stop, and the light they left fades. Press again to disturb.
- **C** shows the first Velvet above this one.
- The panel has sliders with tooltips: moon phase, rest light, lift, bands, warm from, grain, bloom.

> Update, same day: this is the chosen style. The other styles, palette A and the before / after view were removed from the gallery, so the links and the C key above are out of date. Current controls: [[lookdev-gallery]]. Colour exploration: [[velvet-palettes]].

## How it works

1. **The toon bands are the excitation scale.** `shade = bands(N·L × rest + excitation × lift)`. With rest below 1 ÷ bands, nothing calm can leave the darkest band.
2. **One colour rule.** `excitationColour(e)`: cyan → pale aqua → peach → amber. Amber needs e > 0.82, so only fresh paddle dips, the bell's rim, the closest plankton and the coast right under the moon reach it.
3. **Light fades by dropping bands**, not by dimming. The kayak's stroke breaks into dry-brush streaks as it ages, because noise stretched along the path is subtracted before the cut.
4. **Memory.** Surfaces keep the last disturbances as points + birth times. Brightness = distance falloff × age decay, so a trail appears and goes away without storing a texture.
5. **Living vs not.** Bell, core and bow light emit. Rock, floor and hull only catch the light.
6. **The moon competes.** It draws the thin rim on calm things and the path on the water. Raise the moon phase and the glow gets harder to see.
7. **The planet follows the same rule.** There the moon is the disturbance: shallow coasts glow where the tide is raised, on the side facing the moon and on the opposite side (Earth has two tidal bulges).

## Differences from the plan

- Calm uses two near-black tones instead of one, so shapes stay readable.
- Bloom still blurs softly. The painted halo comes from drawn rings (plankton, moon discs), not from stepping the bloom.
- The dark blues are pre-lifted, because ACES tone mapping turned navy to black and cobalt to a harsh blue.
- The dive has more plankton (3200 instead of 900), since most of it is invisible until stirred.

## To decide

- Palette A, B or C, and how rare amber should be (slider: warm from).
- Whether the planet gets this look too, or stays as the atlas cover.

Screenshots (local only): ![[velvet-disturbance-before-after.png]] ![[velvet-disturbance-dive-disturbed.png]] ![[velvet-disturbance-dive-calm.png]] ![[velvet-disturbance-surface-disturbed.png]] ![[velvet-disturbance-surface-calm.png]] ![[velvet-disturbance-planet-disturbed.png]] ![[velvet-disturbance-planet-calm.png]]
