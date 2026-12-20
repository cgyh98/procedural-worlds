# Portfolio UI and copy review

**Date:** 2026-12-18. A UX and copy pass before the atlas goes public and gets linked from a portfolio. The class version has already been presented, so this note asks a new question: what does a stranger see who clicks a portfolio link with no context, maybe on a phone?

Grounded in screenshots of the running app at 1440×900 and 390×844: `#planet` (landing), `#biomes`, `#surface`, `#world`, `#disturbance` with debug on, `#made`, Adjust open, and More open. No code was changed.

Builds on [[depth-gauge-ui]], [[ui-directions]], [[caption-copy]], [[legibility-and-procedural-feedback]], [[atlas-structure-brainstorm]], [[painted-night-style]].

---

## 1. What a portfolio visitor sees now

### The first 10 seconds (landing on `#planet`, desktop)

- **No title, no author, no "what is this".** The page title is `Procedural Worlds` (`index.html`) and there's no meta description. On screen, the only name is the small mono kicker `☾ you are the disturbance`.
- **No caption on first load.** The top glass strip (`JourneyOverlay`) appears only after a journey move. The landing, the one moment you most need a headline, has none.
- **About 70 words in the left column:**
  - `the moon`, `Ocean planet 06`;
  - the gold question *When is the sea dark enough to shine?*;
  - the concept *A sphere is made of triangles; how you lay them out decides where a flat map stretches.*;
  - the techniques *Sphere meshes (UV · cube · ico · Fibonacci) · lon/lat mapping · the lunar clock*;
  - `More: the real thing`;
  - then four more stops.
- **The placard sits on top of the moon.** At 1440 wide, the moon is right behind the question and the concept line. The second most important object in the frame (the moon "conducts") is covered by text.
- **The question and the line answer different things.** The question is about darkness and the moon. The line under it is about triangle layouts. A visitor reads two unrelated ideas in a row.
- **The bottom bar is an instrument panel:** play, `1 night = 20 s`, a scrubber, `night 8 · 02:12 · 0.53 waxing gibbous tide ▼ +0.23`, and three dropdowns (`phase: cosine`, `tide: moon + sun`, `clock`).
  - These are model choices for a professor, not for a visitor.
- **The night isn't dark.** The clock starts at first quarter (`clock.ts`, `SYNODIC * 0.25`), and presets apply only in record mode. So the landing shows a half-lit moon, and the core idea (dark nights reveal the glow) isn't visible yet.
- **The main action is hard to find.** Going down is a 20 px `↓` icon next to the kicker, or the Enter key. Nothing says "start here".

### What dominates and where text competes

| Step | What competes |
|---|---|
| **Moon** | The placard over the moon; the timeline readout across the bottom |
| **Bay (Tides & flood fill)** | Fine at rest, because the island is centred. With More open, the gauge becomes a 25-line column (legend with 9 swatches, the real thing, a 100-word paragraph) running behind the timeline. |
| **Surface** | The control hint (`W S paddle · A D turn · Enter next level`) sits right over the kayak's wake, the thing you're meant to watch |
| **Below (World)** | The gauge opens 9 steps under 3 sub-headings. With the question and placard, the left 25 % of the screen is text, and the control hint covers the jellyfish's tentacles. |
| **Debug (V)** | The best image in the project: wake sphere, plankton box, flow lines. But you only reach it with an unlabelled key, and the Score panel then stacks a second bar above the timeline. |
| **How it's made** | A course table: `Where each class module lives`, 25 rows with `shown / partly / planned / not here` statuses |

### On a phone (390×844)

- **The gauge covers about 75 % of the screen.** `--gauge-w: 280px` at ≤760 px. On `#world` the jellyfish is almost entirely behind the step list and placard.
- **Text overlaps text.** The control hint overlaps the placard.
- **The timeline wraps to two rows.** It still shows all three model dropdowns.
- **You can't move on a touchscreen.** The kayak and the jellyfish only respond to W A S D, E Q and Shift. There's no touch input anywhere, so the levels whose whole point is "you are the disturbance" don't work on a phone.
  - Portfolio links get opened on phones a lot.

### What's class-specific (fine for the jury, noise for a visitor)

- **Syllabus badges** next to every step: `06`, `05–09`, `10`, `11`, `12–14`, `07–08`, `15–16`, `21–22`.
  - In More, they come back as `module 06`, plus `step 3 of 3` and `I · The bay`.
- **Presenter vocabulary:**
  - "plate" (*Every plate together*), "take", "record mode";
  - the kicker's tooltip lists `PageDown / PageUp`, `H record mode`, `R restart the step`.
- **The coda is the course itself:** the stop `how it's made` → step `The syllabus`, *How was it made?*, *The atlas follows the light; this index follows the course, module by module.*
  - The table admits `planned` (*Clouds on a wind field… (if time allows)*) and `not here` (*LOD: Not in this atlas*).
  - That reads like a grading rubric.
- **Long texts name leva controls and code:**
  - *Player body: glow or painted-illustration style*, *switch to Sphere to compare*, *switch to raw to compare*;
  - *Cave → show the cave*, *World → show the cave*;
  - *Modules join once they are marked inWorld*.
- **Modules 1–3 as content.** The planet's long text ends with *Modules 1–3 (HTML/CSS/JS, React, three.js) are the atlas itself*.

---

## 2. UI alternatives: from lightest touch to boldest

All three keep:
- the four-level journey (moon → bay → surface → below) and its glides;
- the depth-line idea;
- the bioluminescent palette (#e6f4ff text, #7fe6ff cyan, #f2dca0 moon gold);
- Outfit + IBM Plex Mono.

The main change in all three is to treat **"see the system" (the debug layer) as a first-class, labelled action** instead of a hidden V key. For a portfolio, *the debug view is the proof*: the same frame flipping from "beautiful night" to "here are the rules" is the single best demonstration of procedural generation in the project.

### Option A: Quiet placard (lightest touch)

Keep the layout and cut the text in half.

```
☾ Bioluminescent Ocean            [↓ Begin the descent]      [◐ See the system] [Adjust]
○ the moon
● the bay
    Terrain · Erosion · ▸Tides
    Where does the light collect?
    The tide carries plankton into lagoons;
    the light stays where the sea can't reach.      (scene)
    [i]
○ the surface
○ below
✦ about
                                   ◐ waxing crescent · 02:10 · tide falling ▼   ▶
```

- **Hidden:**
  - syllabus badges (they move to the course map in About);
  - the `techniques` line (it moves behind `i`, and shows on its own when "See the system" is on);
  - the timeline's three model dropdowns (they move into Adjust);
  - the kicker's presenter-key tooltip.
- **Moved:** the timeline shrinks to a single pill (moon icon, phase name, hour, tide arrow, play). Clicking it expands the full bar.
- **Kept:** the gauge, the placard (question + one line), the level caption (now also shown on first load), Adjust, the control hint (smaller, lower).
- **The procedural side:**
  - a labelled `See the system` toggle beside Adjust;
  - when on, the placard swaps its line for `techniques` + the debug legend.
- **Mobile:** the gauge collapses to the four dots plus the active stop's name. Tapping opens the steps as a sheet from the bottom. No touch movement yet (the kayak and jellyfish stay keyboard-only), which is a known gap.
- **Effort:** about a day.
  - Files: `ConceptCard.tsx`, `Gauge.tsx`, `Timeline.tsx`, `AdjustDrawer.tsx` (add the toggle), `JourneyOverlay.tsx` (caption on load), `ui.css`, `index.html`, plus copy in the module `index.ts` files.
- **Trade-offs:**
  - **Pro:** safest; nothing structural moves; the class version stays intact.
  - **Con:** still a sidebar app. The left quarter is still text, and mobile is still weak.

### Option B: Image-first instrument (medium)

The scene owns the frame. One voice at a time. Two modes: **the night** and **the system**.

```
 ●                                                                         [Adjust]
 │   ☾ Bioluminescent Ocean
 ○   The bay
 │   Light gets trapped.
 ○   Lagoons hold the glowing plankton; the tide opens and closes them.
 │
 ○                          (scene, full bleed)
 ✦
     [Terrain] [Erosion] [Tides ●]      ← the level's labs as chips, only on hover / tap

 ◐ 02:10 · tide ▼          [ ◑ The night | ◐ The system ]              [↑]  [↓ Dive]
```

- **The gauge becomes a thin depth line:**
  - five dots: moon, bay, surface, below, ✦ about;
  - the names only at the active dot (others on hover);
  - no step list in the column.
- **One caption, top left beside the line.**
  - Level title + one line: the current `LEVELS` copy, rewritten below.
  - It stays visible (no 6 s fade) but dims while you move.
- **The placard is gone as a block:**
  - the question folds into the caption;
  - the concept + techniques + legend show **only in "The system" mode**;
  - the real thing + long text live in an `i` sheet.
- **Steps (labs) become chips** under the caption, showing on hover/tap.
  - Below has nine steps, so its chips group as `water · floor · you`.
- **A bottom bar with three things:**
  - the moon/tide pill (expands to the timeline);
  - a big segmented switch **The night | The system** (the V key);
  - `↓ Dive` (Enter).
- **Adjust stays top right**, closed by default.
- **The procedural side:**
  - "The system" is a primary control with equal weight to the night;
  - its legend sits *next to the switch*, so colours are explained where you look;
  - optional later: a `↻ New seed` button in system mode (from [[legibility-and-procedural-feedback]]), the strongest proof that it's generated.
- **Mobile:**
  - the depth line turns horizontal along the top (five dots);
  - the caption sits under it, two lines max;
  - the bottom bar stays (pill · switch · ↓).
  - **Touch movement:** drag to steer, hold to swim or paddle. Or, as a first step, switch on the existing kayak autopilot (`?autopilot`, `Kayak.tsx`) and an idle swim for the jellyfish on touch devices, so the glow still happens.
- **Effort:** about 2–3 days.
  - `Gauge.tsx` (rewrite as `DepthLine` + `Chips`);
  - `ConceptCard.tsx` (becomes `SystemPanel`);
  - `JourneyOverlay.tsx` (persistent caption);
  - `Timeline.tsx` (pill + expand);
  - `App.tsx` (the debug toggle leaves leva, or is mirrored into `useUi`);
  - `ui.css`;
  - a small touch-input hook in `systems/player.ts` or the two controllers;
  - copy everywhere.
- **Trade-offs:**
  - **Pro:** the picture finally leads, and procedural generation gets its own button. It works on a phone. It's still the same app and story.
  - **Con:** the labs are one click further away. The chapter questions are reduced to captions (some get merged). The video's record mode needs a quick re-check.

### Option C: Film first, lab second (boldest)

Split the site in two: **a 30–60 s guided descent** that plays on its own, then **a lab index** of the systems.

```
           ☾ BIOLUMINESCENT OCEAN
     A dark sea that only glows where you stir it.
         [ ▶ Begin ]     [ Explore the labs ]

 (Begin → the short journey, Shift+P, full screen, one caption per level, a skip ×)

  LAB INDEX (after the descent, or from the cover)
  ┌─────────┐┌─────────┐┌─────────┐┌─────────┐
  │ night ⇄ ││ night ⇄ ││ night ⇄ ││ night ⇄ │   each card: a looping thumbnail that
  │ system  ││ system  ││ system  ││ system  │   flips night ↔ system on hover
  │ Terrain ││ Erosion ││ Tides   ││Currents │   title · technique · ↗ open
  └─────────┘└─────────┘└─────────┘└─────────┘
```

- **Hidden:** everything during the film except the caption and a skip button.
- **Moved:**
  - the gauge exists only in explore mode;
  - the steps become a grid of cards (a contact sheet);
  - "how it's made" becomes the page under the grid.
- **The procedural side:**
  - every card is a before/after (night/system);
  - in the lab view, a split slider wipes between the two on the same frame.
- **Mobile:** this one fits phones best. The film plays (autopilot), and the grid becomes one column of cards. Labs open with orbit only.
- **Effort:** about 4–6 days.
  - New `Cover`, `LabIndex` and `LabCard` components;
  - thumbnails (recorded loops from the existing record mode, or live mini-canvases, which are heavy);
  - routing between film, index and lab;
  - the whole UI layer touched.
- **Trade-offs:**
  - **Pro:** the strongest portfolio piece: a cinematic hook plus a clear "here's the craft".
  - **Con:**
    - the most work;
    - autoplay on weak GPUs can stutter;
    - visitors who skip miss the concept;
    - it drifts furthest from the depth gauge decided in [[depth-gauge-ui]].

### Recommendation: B, with two pieces borrowed from C

**Go with Option B** (image-first instrument). Add C's **title card** (`Begin the descent` / `Explore freely`) and make `Begin` run the existing short journey (Shift+P).

- It keeps every decision that works (the four levels, the depth line, the palette, the type).
- It removes the sidebar that covers the scene.
- It makes **The night | The system** the one control that matters: the clearest way to show procedural generation in a portfolio.
- Touch movement (or autopilot on touch) is the one non-UI task that can't be skipped. Without it, the core idea doesn't work on a phone.

---

## 3. Copy review

### Tone and patterns

- **The voice is good.** The captions (*Darkness is the stage. / You stir the water. / You stir the dark.*) are the best copy in the project. Keep them as the backbone.
- **The placards explain twice.** The question, then the concept line, then the techniques line, then More. For a visitor: **one sentence of what, and the techniques only in system view.**
- **Three vocabularies.** "plate" / "step" / "level" / "chapter" / "module" all appear. Public copy should use **levels** (moon, bay, surface, below) and **labs** (the systems), and nothing else.
- **Jargon to keep vs. translate:**
  - Technique names are portfolio gold: Perlin, fBm, flood fill, A*, Poisson disk, curl noise, voxels. Keep them in system view.
  - Translate the internal ones: `excitation`, `advected`, `additive shells`, `M2 + S2`, `inWorld`, `Player body`, `raw`.
- **Remove:**
  - syllabus numbers;
  - "module NN";
  - `step n of m`;
  - presenter keys (PageDown, H, R);
  - `planned` / `not here` statuses;
  - "(if time allows)";
  - references to leva folders (*Cave → show the cave*).
- **Address the visitor.** "You" works (*you are the disturbance*). Use it in the hints too: *Swim to stir the water*.

### Current → proposed (most visible strings)

| Where | Current | Proposed |
|---|---|---|
| `index.html` `<title>` | Procedural Worlds | **Bioluminescent Ocean: you are the disturbance** |
| meta description | (none) | *An interactive atlas of a dark ocean that only glows where you stir it. Procedural terrain, erosion, tides, currents and creatures, from the moon down to the seafloor. React + three.js.* (Also add `og:title`, `og:description` and an `og:image` screenshot, so the portfolio link previews well.) |
| Gauge kicker | ☾ you are the disturbance | **☾ Bioluminescent Ocean** (with *you are the disturbance* as the cover's subtitle) |
| Cover (new) | (none; lands on the planet with no headline) | **Bioluminescent Ocean** / *A dark sea that only glows where you stir it.* / `Begin the descent` · `Explore freely` |
| Down button | ↓ (icon, tooltip *Down one level (Enter)*) | **↓ Dive** (or *Go deeper*) |
| Debug toggle | `debug` (leva, collapsed) + V | **The night \| The system** (tooltip: *See the rules behind the picture*) |
| Moon caption | Darkness is the stage. · Moonlight drowns the glow; only dark nights reveal it. | Keep the title. Line: *Moonlight washes out the glow; only dark nights reveal it.* |
| Moon question + concept | When is the sea dark enough to shine? · A sphere is made of triangles; how you lay them out decides where a flat map stretches. | Q: keep. Concept: *A generated ocean planet and its moon. The moon's phase sets how dark every night below will be.* The triangle sentence moves to system view: *Four ways to build a sphere, coloured by how much each triangle stretches.* |
| Bay caption | Light gets trapped. · Enclosed lagoons hold the plankton. The tide decides when. | Keep the title. Line: *Lagoons with narrow mouths trap glowing plankton; the tide opens and closes them.* |
| Bay question + concept | Where does the light collect? · The tide carries plankton in through the mouths; flood fill finds the enclosed water where they stay and glow. | Q: keep. Concept: *The tide carries plankton in. Where the sea can't reach back out, the light stays.* (*flood fill* moves to techniques) |
| Surface caption | You stir the water. · Each stroke wakes the plankton, then lets it sleep. | Keep both. |
| Surface question + concept | What happens when you move? · At the surface, you are the disturbance: every paddle stroke stirs the plankton into light. | Q: *What does one paddle stroke do?* (the jellyfish uses the same question, so make this one its own). Concept: *Paddle. Every stroke wakes the plankton into light, and the dark closes in behind you.* |
| Surface techniques | The excitation rule (as below the surface) · plankton advected by the tidal current · drawn in light like the glow jellyfish (additive shells and lines) | *One glow rule for all life · plankton carried by the tidal current* |
| Below caption | You stir the dark. · Swim, and the sea lights up behind you. | Keep both. |
| Below (World) title + concept | Everything, one night · Every plate together, on the same night: the clock drives them all. | *The whole night* · *Currents, kelp, reefs and caves in one ocean, all timed by the moon.* |
| Jellyfish concept | Nothing glows until you stir it: one excitation rule for every living light. | *Nothing glows until you stir it. One rule lights every living thing.* |
| Placard button | More: the real thing | **The real thing** (and put the long text under a separate *How it works*) |
| Control hint | W S swim · A D turn · E Q up / down · Shift burst of light · Enter next level | Same keys. Lead with the verb: *Swim to stir the water*. On touch: *Drag to steer · hold to swim*. Drop *Enter next level* (the ↓ Dive button says it). |
| Timeline readout | night 8 · 02:12 · 0.53 waxing gibbous tide ▼ +0.23 | **◐ waxing gibbous · 02:12 · tide falling** (numbers only in the expanded bar and in system view) |
| Coda stop | how it's made → The syllabus · How was it made? · The atlas follows the light; this index follows the course, module by module. | **✦ About** · *What's behind the glow?* · *Eleven procedural systems, one ocean. Each one, and where to see it.* |
| Coda table title | Where each class module lives | **Techniques, and where to see them** (keep the course map as a secondary *Course map* link for anyone curious) |

### The About layer (for portfolio visitors)

**Where it lives:**
- **the last dot on the depth line (✦ About);**
- one line on the cover (*Made for a Procedural World Building course · React + three.js · About ↗*).

It's not a modal on load. Let the scene come first.

**What it says (short, three blocks):**

1. **What it is.** *Bioluminescent Ocean is an interactive atlas of a dark sea that only glows where you stir it, like real dinoflagellates in bays such as Mosquito Bay. You travel down four levels: the moon, a tidal bay, the surface in a kayak, and below as a jellyfish.*
2. **How it's made.** *Everything is generated from rules, not modelled by hand. Noise makes the terrain, thousands of particle flows erode it, flood fill finds the lagoons that trap light, vector fields move the plankton, voxels hollow out caves, Poisson disk sampling places kelp and reefs, and A\* finds routes between them. One rule (stir → glow → fade) lights every living thing, and one lunar clock drives the tides and the moonlight. Flip to "The system" on any level to see the rules.*
3. **Credits.** *Made by [name] for a Procedural World Building course, 2026. React, three.js (React Three Fiber), zustand, leva; hosted on Firebase. Source on GitHub ↗.*

Under that, a compact list of the eleven techniques. Each one links to its lab (the current syllabus table, minus the statuses and syllabus numbers). The full 25-row course map stays one click deeper.

### Copy that's unclear or inaccurate relative to the code

1. **`12–14` on Currents is wrong.** `currents` has `syllabus: [12, 14]`, but `formatSyllabus` prints the range, which suggests module 13 (atmosphere) is covered. The syllabus table itself marks 13 as `planned`. (Moot if the badges go.)
2. **The moon's question and concept don't match** (see above). Also, the landing doesn't show a dark night: the clock starts at first quarter, and presets only apply in record mode. Either open on the planet's preset or a darker night, or change the question.
3. **The World legend lists *flashlight fish & cave life (Cave → show the cave)*.** The cave is off by default, so the legend lists something that isn't on screen and points at a leva folder. The syllabus rows 7 and 20 do the same (*World → show the cave*).
4. **The surface techniques say *drawn in light like the glow jellyfish*.** The default jellyfish is now the painted style ([[painted-night-style]]), so on screen the comparison points at a style you don't see.
5. **The surface and the jellyfish share the question *What happens when you move?*** They're two different levels in the gauge, so the repeat reads like a mistake.
6. **The `More: the real thing` button also opens the full legend, the long explanation and the atlas position.** The label undersells it.
7. **The long texts name controls and code:**
   - *Player body…*, *switch to Sphere to compare*, *switch to raw to compare*, *Press reset*;
   - *Modules join once they are marked inWorld*;
   - *Modules 1–3 … are the atlas itself*.
   
   They're fine in the class context, but for the public they need either the control's visible name or no mention.
8. **The syllabus table:**
   - `planned` / *(if time allows)* (13) is stale now that the project is finished;
   - `partly` on 4 (Firebase) and 24 (streaming) invites "unfinished" readings.
   
   In the public version, list only what's there.
9. **Gauge kicker tooltip:** *H record mode · R restart the step* are recording tools. Leave them working, but don't advertise them.

---

## 4. Suggested order of work (if going with B)

Each step is small and shippable on its own.

1. **Metadata and first impression (about 1 h).**
   - `index.html` title, description, Open Graph tags + one screenshot;
   - open on a dark night (apply the planet's preset on first load);
   - show the moon caption on load.
2. **Copy pass (about 2 h).**
   - Apply the table above in the module `index.ts` files and `useDescent.ts` `LEVELS`.
   - Remove syllabus badges from the gauge and the `module NN` part of the placard.
   - Clean the leva/code references out of `about` and the syllabus rows.
3. **"The night | The system" switch (about 2 h).**
   - Move `debug` out of leva into `useUi` (keep V);
   - a labelled segmented control in a bottom bar;
   - the legend + techniques shown beside it only in system mode.
4. **Timeline → pill (about 2 h).** Phase name · hour · tide arrow · play. Click to expand the current bar. The model dropdowns move into Adjust.
5. **Gauge → depth line + caption (about half a day).**
   - Five dots;
   - the persistent caption beside the active dot;
   - the level's labs as chips;
   - `↓ Dive` as a labelled button.
6. **Cover card (about 2 h).** Title, one line, `Begin the descent` (runs the short journey) / `Explore freely`, a credit line with an About link.
7. **About stop (about 2 h).** Replace the syllabus coda with the three blocks above and a list of techniques with links. Keep the course map one click deeper.
8. **Mobile (about 1 day).**
   - The horizontal depth line;
   - the caption under it;
   - the bottom bar;
   - touch steering (drag/hold), or autopilot on touch devices as a first step;
   - test at 390×844.
9. **Check record mode (H) and the video presets still work**, then deploy (`npm run deploy`).
10. **Later, if there's time:** a `↻ New seed` button in system mode (variation is the clearest proof of procedural generation; see [[legibility-and-procedural-feedback]]).
