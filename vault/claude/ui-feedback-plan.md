# UI feedback plan (comments on the design canvas)

> **Not applied (2026-12-01).** After seeing all the comments integrated on the canvas (Inter everywhere, Plus Jakarta / Inter Tight / Manrope / Urbanist, icons, small radii), the user preferred the version from before the comments: Outfit + Plex Mono, as built. Only the new copy and the glass strip caption were kept. This plan stays as a record of the alternative.

**Date:** 2026-12-01. These are the user's eight comments on the "Atlas UI directions" canvas (2026-11-30), turned into changes to the depth gauge UI ([[depth-gauge-ui]]). The copy is decided: the new captions and questions in [[caption-copy]].

## The comments, grouped

| # | Comment | What it means for the app |
|---|---|---|
| 1 | "no mono typeface anywhere", "inter default" (×3) | Drop IBM Plex Mono. Inter becomes the UI face: labels, numbers (with tabular figures), body text. |
| 2 | "this looks like comic sans, find something a bit more elegant without being serif, engaging for storytelling" | Drop Outfit: it's too round. A more elegant sans for the voice (questions, caption titles). |
| 3 | "have visual hierarchies… everything reads on the same level, maybe use icons" | Three clear tiers (below) and a small consistent icon set for feedback. |
| 4 | "smaller radius on corners, not super chip appearance, across the app" | No pills: one radius scale, 4 px for controls and 6 px for panels. |
| 5 | "no em dashes" | None in on-screen text (captions, kickers, the "—" placeholders in the slider readouts). |
| 6 | "bottom box has no padding, feels tight" | The timeline gets real padding and grouped controls. |
| 7 | "better standard slider across all, including the GUIs… on the right panel" | One slider style: the timeline scrub and the leva panel share track, thumb and colours. |
| 8 | (comments placed on board 2, the glass strip) | The caption uses the glass strip layout, with the smaller radius and no mono. |

## Plan, in order (recording is 12-02, so the highest impact comes first)

1. **Type (30 min)**
   - Inter for everything functional. The display face is for the question and the caption title only.
   - Candidates for the display face:
     - **Inter Tight Light / Inter Display:** the safest, one family.
     - **Plus Jakarta Sans:** elegant, with a bit of character; recommended.
     - **Manrope:** calm and technical.
     - **Urbanist:** geometric but not round.
   - A quick canvas row with the real copy, then pick. Bundle with @fontsource as before.
2. **Copy (15 min)**
   - New captions as title + line.
   - New chapter questions.
   - No em dashes, and "02 · the bay" style kickers.
3. **Shape and spacing (30 min)**
   - Radius tokens `--r-sm: 4px` and `--r-md: 6px`, used everywhere.
   - The timeline gets 10–12 px padding, 32 px controls and dividers between groups (play · speed │ scrub │ readout │ models).
4. **Hierarchy (45 min)**
   - **Tier 1, "what am I looking at":** the caption title and the question, in the display face, large and bright.
   - **Tier 2, "where am I":** level names in Inter 500 at 14 px, each with an icon. The active one glows; the others are dim.
   - **Tier 3, "details":** steps, module numbers (a quiet badge), More, readouts. Inter at 12–13 px, dimmer.
5. **Icons (45 min)**
   - One line-icon set at 1.5 px stroke, `lucide-react`, small and tree-shaken.
   - **Levels:** moon, bay, waves for the surface, arrow-down for below, sparkles for how it's made.
   - **Journey buttons:** chevron up / down, play / stop.
   - **Adjust:** sliders.
   - **Timeline:** play / pause, a clock for speed, the tide arrow.
6. **Sliders (40 min)**
   - One custom `input[type=range]` style: thin track, cyan fill up to the value, small round thumb.
   - The leva theme matches it with radii 4 px, its slider colours and row heights, so the right panel looks like the same app.
7. **Caption (30 min)**
   - The glass strip at top centre: a cyan dot, "02 · the bay", a divider, then the title and line.
   - 6 px radius, no pill.
8. **Verify (30 min)**
   - Headless checks at 1024, 1440 and 1920 px, including record mode.
   - A 1080p test take.

About 4–5 hours in total. Steps 1–3 and 7 can ship on their own if time runs short.

## Open decisions

- The display face (step 1).
- Confirm the glass strip for the caption (comment 8 is an inference).
