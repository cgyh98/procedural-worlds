# UI directions (2026-11-29)

Exploring a redesign of the atlas UI. Problem today: five UI layers (tab bar, scale rail, card, timeline, Adjust) and two competing navigations (chapters/steps vs. levels); the image gets about half the screen.

Mockups of each direction over real UI-free screenshots: a private Design canvas, "Atlas UI directions" (link in the session; not in the repo).

| Direction | Idea | + | − |
|---|---|---|---|
| **A · The atlas book** | A table of contents in a left margin (chapters, steps, the label under it) | Feels like a printed atlas; everything findable | Still two systems; the margin costs width |
| **B · Cinematic minimal** | Full-bleed image, UI fades after a few seconds; one bottom strip (moon · levels · adjust); subtitle-style captions | Best for the video and an exhibition | Labs and chapters hidden; less of an atlas |
| **C · The depth gauge** | One vertical gauge moon → bay → surface → below, steps as ticks under each level, the label attached to the active level | One navigation; the UI *is* the descent | Questions move onto levels; "below" gets long |
| **D · Field notebook** | Paper-tinted annotations with leader lines pointing into the scene | Most illustrative, portfolio-like | Most work: labels must track 3D points |

Recommendation: C, with B's fade-away; D's leader lines for one or two key annotations later.

## Colour and type (added the same day)
On the depth gauge layout, four pairings (plus a playground that mixes any palette with any type):

| # | Palette (text · dim · accent · active) | Type (display · body · labels) | Mood |
|---|---|---|---|
| 1 Moonlight | warm ivory #efe6d2 · #c3b9a3 · moon gold #e9c46a · #f6e7b8 | EB Garamond · Inter · Inter caps | classic atlas, warm |
| 2 Sea glass | pale aqua #d6f3ee · #9fd0c7 · sea-green #5fe0a0 · #b9f7da | Fraunces · IBM Plex Sans · Plex caps | the green pop, soft and organic |
| 3 Bioluminescent | cool white #e6f4ff · #a9c1d4 · moon gold #f2dca0 · cyan #7fe6ff | Instrument Serif · Inter · IBM Plex Mono (lowercase) | closest to today, more scientific |
| 4 Field journal | parchment #f2e8d2 · #cbbfa5 · amber #f0a640 · #ffd29a | Cormorant Garamond · Work Sans · Work Sans caps | naturalist's notebook |

All four are Google Fonts. Text colours were picked to stay readable on the dark veil.

## A different aesthetic: aurora + tenebrism (sample)
One sample view: the bay pushed to near-black (tenebrism: deep shadow, a few lit areas), a faint violet-teal aurora wash at the top, cyan pointillist plankton patches dense in the lagoons, a faint graph-paper grid, dashed sketch contours around the island, dimension callouts ("lagoon · 1.4 km", "tidal range · 0.24"), frosted-glass panels for the depth gauge (with scale distances) and the readouts (night, time, moon %, tide), and thin type (Jost 200/300 + IBM Plex Mono 300).

## Choice (2026-11-29)

**C · the depth gauge** with the **bioluminescent** palette (cool white text, cyan active, moon-gold accent) and IBM Plex Mono labels. The italic Instrument Serif question felt too cursive, so four upright alternatives for the question line are on the canvas:

- **A · Instrument Serif, upright:** same voice, no slant.
- **B · Newsreader:** a calm editorial serif, the easiest to read on video.
- **C · Jost Light:** a thin geometric sans, the voice of the aurora sample.
- **D · Plex Mono:** the question as an instrument readout, fully technical.

### Futuristic, yet soft

The upright serifs weren't the brief, which became *futuristic, yet soft*. The answer is a rounded geometric sans, used for both the question and the body text, with Plex Mono kept for labels and numbers. The light weights look futuristic, and the round shapes keep them soft.

- **Sora Light:** soft geometric, quietly technical.
- **Outfit Light:** round and airy, the gentlest futuristic.
- **Quicksand:** rounded terminals, the softest; it can tip into cute.
- **Unbounded ExtraLight:** wide, the most sci-fi, with an Outfit body (Unbounded is too wide for paragraphs).
