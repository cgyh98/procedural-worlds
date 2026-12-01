# Depth gauge UI

**Date:** 2026-11-29 · see [[ui-directions]] for the mockups

## Context

The atlas had three navigations at once: a two-level tab bar of chapters and steps (top), the journey's scale rail (top centre), and the step's label as a floating card (bottom left). They told the same story three times, and the tab bar followed the *chapters* while the journey followed *scale*. The surface step sat in chapter IV but came second in the journey.

## Options

The options were mocked up on the canvas, all on the bay view:
- **A, the atlas book:** a contents page plus plates.
- **B, cinematic minimal:** almost no UI.
- **C, the depth gauge:** one vertical line, read like a depth sounding.
- **D, the field notebook.**

A separate study looked at an "aurora + tenebrism" aesthetic.

## Choice

- **C, the depth gauge**, with the **bioluminescent** palette and **Outfit Light** type.
- **The gauge:** one vertical line on the left with the stops moon → bay → surface → below → ✦ how it's made. Only the stop you're at opens. It shows its steps with syllabus numbers, then the label (question, one line, More).
- **Moving:** clicking a level glides there (the journey's move). Clicking a step cuts straight to it. The ↑ ↓ ▶ journey buttons sit in the gauge's header.
- **What it replaces:** the tab bar, the rail and the floating card are gone. The level caption stays at top centre.
- **Palette:**
  - cool white text #e6f4ff (dim #a9c1d4, faint #8aa3b8);
  - cyan #7fe6ff for where you are;
  - moon gold #f2dca0 for the atlas's voice (the question).
- **Type:**
  - Outfit Light for the voice and Outfit regular for text;
  - IBM Plex Mono for level names, syllabus numbers and readouts.
- **Bundled fonts:** the fonts ship with the site (`@fontsource`), so the atlas works offline in an exhibition.
- **Reading order:** PageDown/PageUp now follows the gauge: moon, bay (terrain, erosion, tides), surface, below (the water, the floor, the jellyfish, everything), how it's made. The chapters remain; they give each step its question and the small headings under "below".

## Why

- **One navigation that is also the story:** the gauge *is* the descent, so "where am I" and "how far down" are the same picture. This suits a video, because the viewer always sees the depth.
- **The label beside the place it describes:** it lives under the step in the gauge, so the picture keeps the rest of the frame.
- **The type:** the user wanted "futuristic, yet soft". Outfit's round geometric shapes in a light weight give that. The mono labels keep the instrument feel, and the italic serif question felt too cursive.
