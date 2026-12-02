# Video plan: the final review reel

**Due 2026-12-01, 5 pm.** About 3 minutes: 30 s concept · 2 min procedural techniques · 30 s interaction. A public-facing "short video reel" for a portfolio, exhibition or online documentation. Linked from [[depth-gauge-ui]] and [[caption-copy]].

What the reel must show:
- the environment and visual identity;
- the key procedural systems;
- interaction;
- change over time and emergent behaviour;
- what's unique.

## Recording keys (added today for the video)

| Key | What it does |
|---|---|
| **H** | Record mode: clean frame, bigger text, no cursor, no Adjust button. The gauge stays, showing only the active step. |
| **Shift+P** | **Short journey**: moon → bay → surface → below in about 31 s, at the fixed night (night 4, 13 % moon). Each level's glass-strip caption appears on arrival, the moon's included. |
| **P** | Full journey (about 43 s). |
| **T** | Time-lapse at 1 night = 4 s (the tide opens and closes the lagoons). Press again to go back to 1 night = 20 s. |
| **Shift+T** | Fast time-lapse at 1 night = 1 s (a whole moon cycle in about 30 s). Press again to go back. |
| **R** | Restart the take: camera, animations and the step's preset night. **Press it before every take.** |
| **V** | Debug layer: the structure behind the picture. |
| **O** | Open or close the parameters. Now also works in record mode, to show a dropdown changing. |
| **PageDown / PageUp** | Next / previous step, in gauge order. |
| **Esc** | Stop the journey. |

Movement keys:
- **Jellyfish:** W/S swim, A/D turn, E/Q up/down, Shift for a burst of light.
- **Kayak:** W/S paddle, A/D turn.

## Recording script (autopilot)

A script plays every clip below in a full-screen Chrome (keys, dropdowns, timings) while QuickTime records the screen. It lives in the session scratchpad as `record.mjs` (temporary, not in the repo) and needs the dev server on localhost:5173.

- `node record.mjs` runs all clips; `node record.mjs S3` starts at S3; `--to S5` stops after S5.
- In Chrome, a small "Next:" card shows between clips: **N** roll · **B** back one clip (redo) · **S** skip · **X** quit. The card disappears 1.5 s before each clip starts, so trim the start of each clip in the edit.
- Each clip sets itself up: its step, record mode, debug off, R.
- Checked headless on 2026-12-01: every key, dropdown and button is found.

## Self-recorded reel (Claude, 2026-12-01)

A second script, `video.mjs` (also in the scratchpad), records the whole reel with no one at the keyboard. It drives a real Chrome window with GPU rendering and captures the page at 1920×1080 through the DevTools screencast (about 59 fps). Title cards, lower-thirds and dips to black are drawn inside the page. ffmpeg then encodes everything to 30 fps H.264.

- **Output:** `vault/assets/final-reel.mp4`. It's 3:30 long, with no audio, and stays local only because the folder is gitignored.
- **Structure:**
  - Title card.
  - C1, the short journey, with "You are the disturbance".
  - Card "From the moon down", then six systems (S2–S7), each with a lower-third: *n / 6 · concept · syllabus*, a title, then one line taken from the step's `concept`.
  - Card "Interaction", then I1 (kayak) and I2 (jellyfish).
  - End card: the stack, the URL and your name.
- **Commands:**
  - `node video.mjs --only S3` re-records one clip;
  - `node video.mjs --encode` rebuilds the reel from the captured clips.
- **Cut (user's call):** the planet clip (S1: the four spheres and the unwrap); it isn't core to the concept. Its footage is kept on disk, and S1 is marked `cut: true` in `video.mjs`. Syllabus 06 isn't shown in the reel.
- **Editing without re-recording:** `node video.mjs --encode` rebuilds the reel from the clips already captured; `--only <id>` re-records one clip.
- Each clip slows the clock to 1 night = 2 min off camera, so the tide holds still. S4 speeds it up with T.

### Feedback integrated (2026-12-01, ~16:00–16:30)

From [[legibility-and-procedural-feedback]]:
- **One voice per frame:** in record mode the gauge keeps the question and the step; the caption alone explains.
- **Debug views:** held longer, with their colours named in the caption.
- **Terrain clip:**
  - octaves added one by one (1 → 5);
  - a **seed reroll**: 7 → 23 → 104 → back to 7, the same seafloor again;
  - leva fields are set directly in the page, because typing into a collapsed folder sent the keys to the app.
- **Length:** the two middle title cards were cut, and 2.5 s was taken from the end card's still hold, to land on exactly 3:30.

The previous reel is kept as `vault/assets/final-reel-v1.mp4`. Known small issue: the time-lapse clip's planet uses seed 7 instead of 11 (left over from a failed take), so its continents differ slightly from the opening's.

### Extra demo clip (X1), to fit the template

The suggested template is 0:30 concept · 2:00 techniques · 1:00 demo, at 3:30 and 1920×1080. The reel stayed as it was, and one new clip (X1, 26 s) goes before the end card:
- the kayak at the surface;
- Enter glides down a level to below;
- the jellyfish swims slowly in the World with pulsing strokes: down, a turn, back up;
- then it stops and the glow fades.

The lower-thirds read "You choose the scale" and "Everything, one night" (the World's concept line). The demo part is now about 1:00.

### Fixes after the first review (2026-12-01)

- **Parameters panel jumbled in record mode:** record mode hid the drawer with `display: none`, so leva measured its folders at zero height and they piled up when it opened. Now it stays laid out off screen, and it's zoomed 1.25× in record mode so it reads on video (`src/ui/ui.css`).
- **Kayak stuck on the rocks:** an autopilot in `src/modules/surface/Kayak.tsx` looks 2.5 units ahead along five headings and turns toward the most open water. It's used in the journey, or when the page is opened with `?autopilot` (for the recording). Paddling by hand is unchanged.
- **Long black gaps:** cuts inside a clip are shorter, and the edit shortens every black stretch over 0.6 s to 0.5 s.
- **Lag:** the stalls were the page freezing the first time something appeared (0.47 s when the jellyfish first moved, 0.37 s when the currents' arrows appeared). Each clip now warms up off camera (debug on/off, a short swim; the journey visits its levels first). Recording also uses the production build (`vite preview`, port 4173) at 30 fps, with the Mac kept awake. One 0.4 s freeze remains when Reef routes switches to Straight line: the routes are recomputed.
- **Recording conditions:** plugged in (on battery macOS slows the GPU), other apps closed, the laptop not used during the run.

## Shot list

Record each clip separately at 1920×1080, Chrome in full screen (⌃⌘F), 60 fps, on the live site https://bioluminescent-ocean.web.app or localhost. Open the step with its URL, press **H**, then **R**, wait 2 s, and record. Record each clip a little longer than its slot and trim in the edit.

### 0:00–0:30 Concept: "You are the disturbance"

| Clip | Step | Do | Length | Burned-in title |
|---|---|---|---|---|
| C1 | `#planet` | H, R, wait 2 s, **Shift+P**. Don't touch anything; it ends on below with "You stir the dark." | 32 s | (the captions carry it; add a title card at 0:00, "Bioluminescent Ocean, an atlas", 2 s) |

### 0:30–2:30 Systems: beauty shot, then the structure (V)

| Clip | Step | Do | Length | Title |
|---|---|---|---|---|
| S1 Planet | `#planet` | Beauty for 4 s (drag slowly to orbit). **V** shows the pinching debug. **O** and switch the sphere: UV → Cube → Ico → Fibonacci (UV pinches at the poles). View → *Flat map* for the unwrap animation, then back to *Planet*. **O** to close. | 18 s | Spherical mapping · four ways to build a sphere |
| S2 Terrain + erosion | `#seafloor`, then PageDown to `#erosion` | **Seafloor:** O, view *2D map* ↔ *3D relief* (animated); noise Perlin → Worley; V for the grayscale heightmap. **Erosion:** let the flows run, V for the change map (carved channels); press *reset* to start it again. | 18 s | Noise heightmaps · particle erosion |
| S3 Tides & flood fill | `#biomes` | R (new moon, low tide: lagoons sealed and glowing). V for the flood-fill regions; O → *animate flood*. | 20 s | Flood fill finds the enclosed lagoons |
| S4 Time-lapse | `#biomes`, then `#planet` | **Bay:** press **T**. The tide rises and falls; the lagoons open, lose their glow and seal again (10 s). Press T to stop. **Planet:** press **Shift+T**. The moon waxes and wanes, and the night-side coast glows (6 s). Press Shift+T to stop. | 16 s | The moon conducts: tides and moonlight over time |
| S5 Currents + moonlight | `#currents`, then `#caustics` (Moonlight, PageDown) | **Currents:** V for the vector-field arrows; O, field Curl noise → Vortex. **Moonlight:** preset near full moon, beauty of the Worley caustics (5 s). | 16 s | Vector fields carry the light · Worley caustics |
| S6 The floor | `#voxels` → `#distributions` → `#paths` | **Caves:** O → *build animation*, V for the voxel boundaries. **Kelp:** O, Random → Poisson disk, V. **Reef routes:** V shows the graph and the sparks migrating along A* routes; O, A* → Straight line to compare. | 20 s | Voxels · Poisson disk · A* routes between reefs |
| S7 The glow rule | `#disturbance` | R (new moon). Swim slowly, then **Shift** for a burst; V shows the excitation wake. | 12 s | One rule: disturbed → glow → fade |

### 2:30–3:00 Interaction

| Clip | Step | Do | Length | Title |
|---|---|---|---|---|
| I1 Kayak | `#surface` | R. Hold **W** and steer with A/D in a curve; the paddle leaves a glowing trail in the plankton. | 12 s | You stir the water |
| I2 Jellyfish | `#world` | R. Swim fast with **Shift** (a big burst), then slow down, then stop: the light fades back to black. *Optional, before H:* O → Cave → *show the cave*, then swim to the cave mouth for the flashlight fish (they're out on dark nights only). | 14 s | You stir the dark |
| I3 Parameters | any step | **O** open for 2 s, drag one slider, **O** close. | 2 s | Every system has its sliders |
| End card | edit | "Bioluminescent Ocean", your name, *bioluminescent-ocean.web.app* | 3 s | |

## Edit

- Short titles burned in, so the reel works with the sound off: bottom left, Outfit Light in white.
- Royalty-free ambient music, quiet.
- Export MP4, H.264, 1080p. Leave about 30 min for export and upload.

## Schedule (today)

- **Until ~1 pm:** freeze the code. Only on-camera fixes. A test take of C1 and S3.
- **1–3 pm:** record every clip, two takes each.
- **3–4:30 pm:** edit.
- **4:30–5 pm:** export, watch it once all the way through, hand in.
