# Look-dev gallery: Velvet palettes

An isolated page for trying colours before touching the atlas. Open **`/?lookdev=true`** with the dev server running. `src/main.tsx` loads `src/lookdev/Gallery.tsx` instead of the App; the gallery imports no module scenes or stores, only the hero bodies ([[hero-assets]]) and the palette constants.

**2026-12-09: the style is chosen, Velvet Painted Night** in its disturbance version ([[velvet-disturbance-sample]]). Abyssal, Ethereal, Noir and the first Velvet shader were removed. What is still open is the palette: [[velvet-palettes]].

## Controls

- **1–6** pick a palette · **C** compare all six in one view · **V** next view while comparing · **H** hold still / release · **M** the kayak and jellyfish in the atlas's current materials · click a picture for fullscreen · **Esc** closes
- Sliders with tooltips: daylight (planet), moon phase, rest light, lift, bands, warm from, grain, bloom. They apply to every palette.
- URL: `&palette=natural|night|lagoon|pigment|blue|turquoise`, `&layout=palettes&view=planet|surface|dive`, `&expand=planet|surface|dive`, `&still=true`, `&materials=atlas`

## Files

- `styles.ts`: the palettes as data, and the slider defaults
- `shaders.ts`: surface, water, sky, atmosphere, particle and tentacle shaders
- `useStyled.ts`: makes a material for a *role* (sand, stone, hull…) and recolours it when the palette changes
- `MiniView.tsx`: one canvas = fog + bloom + ACES tone mapping
- `dioramas/`: planet, lagoon surface, underwater, framed like the atlas's views
