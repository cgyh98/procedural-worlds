# Presentation script: talking over the reel

**For:** the final presentation. The reel (`vault/assets/final-reel.mp4`, 3:30) plays in the background while I talk about how the world is *procedural*. The timecodes come from the reel's cuts, so the text lines up with what's on screen. About 440 words, which is a calm pace with room to breathe. Linked from [[video-plan]] and [[legibility-and-procedural-feedback]].

**How to read it**
- *Italics* = what's on screen. Use it as your cue if you drift.
- **[→ cue]** = say the next sentence when that appears.
- Sentences marked (optional) can be dropped if you're running behind.
- One idea runs through the whole talk: **nothing is placed by hand: rules, parameters and a seed.**

---

## 0:00–0:39 · The concept

*Title card, then the short journey: moon → bay → surface → below.*

This is Bioluminescent Ocean: an atlas of a sea that stays dark until something disturbs it. It comes from real dinoflagellates: they flash when the water around them moves, then fade back to black.

**[→ the moon]** The moon decides when you can see them. A full moon washes the glow out; on a new moon it shines.

**[→ the bay]** The light collects in enclosed bays. **[→ the surface]** At the surface, a kayak stirs it. **[→ below]** And below, you are the disturbance.

Nothing in this world is placed by hand. Every part of it is a rule, a few parameters, and a seed.

## 0:39–1:01 · Noise, seeds, erosion

*The terrain: octaves added one by one, then three seeds, then erosion.*

The seafloor starts as noise. Each octave adds finer detail on top of the last.

**[→ the shape changes]** Same rules, new seed: a new seafloor. **[→ seed 7 again]** Seed 7 again, and I get exactly the same one back. That's what makes it procedural, and reproducible.

**[→ erosion]** Then thousands of simulated sediment flows run downhill and carve canyons.

## 1:01–1:19 · Flood fill

*The bay at low tide, then the coloured regions and the flood animation.*

To find where the light collects, I flood-fill the water from the open sea. Water the flood can't reach is an enclosed lagoon, like the real bioluminescent bays. Each colour is one connected region, and the distance from the sea becomes the tidal current.

## 1:19–1:37 · Change over time

*The time-lapse: the tide rises over the bay, then a moon cycle on the planet.*

Everything runs on one clock. The tide is two waves, the moon's and the sun's, added together. As the water rises, the lagoons open and their glow drains out. **[→ the planet]** And over a whole cycle, the moon waxes and wanes.

## 1:37–1:54 · Currents and moonlight

*Plankton with the orange field arrows, curl noise then a vortex; then the moonlight caustics.*

The water moves through a vector field: every point has an arrow, and the plankton follow the arrows. Here, curl noise, then a vortex.

**[→ moonlight]** The moonlight on the floor is a GPU shader drawing the edges of Worley cells.

## 1:55–2:23 · The floor

*Caves built from voxels, then kelp (random vs. Poisson disk), then reef routes.*

The caves are a 3D grid of voxels: each cell is rock or water, and only the faces between the two are drawn.

**[→ kelp]** Kelp uses Poisson disk sampling: random, but never too close together, and only where the depth and slope allow it.

**[→ reef routes]** The reefs become nodes in a graph, and A* finds migration routes that bend around the ridges. (optional) Compared here with straight lines.

## 2:23–2:34 · One rule

*The jellyfish with its orange wake.*

And one rule lights all of it. When you pass close and fast, excitation rises; then it decays. Brightness is excitation.

## 2:35–2:48 · The surface

*The kayak paddling through the bay.*

That one rule is the whole interaction. At the surface, every paddle stroke wakes the plankton, and the trail fades behind you.

## 2:48–3:00 · Below

*The jellyfish: a burst, then it slows down and stops.*

Below, you're a jellyfish. Swim fast and you get a burst of light. Slow down, stop, and the sea goes dark again.

## 3:00–3:30 · Everything, one night

*The kayak; the glide down; the jellyfish swimming slowly among the reefs; the end card.*

You choose the scale: one key glides from the surface down into the water.

**[→ below]** Down here, every system runs together on the same night: the terrain, the reefs and their routes, the kelp, the currents, all driven by one clock.

None of it was drawn. Small local rules add up to something large, and that's how bioluminescence works too. The only thing that isn't generated is the path of light you leave behind.

**[→ end card]** Thank you.

---

## If you get asked

- **"Is it the same every time?"** Yes, for the same seed. Every random choice comes from a seeded generator, so a seed is a whole world, and changing it gives a new one.
- **"What's simulated and what's just noise?"** Noise gives the starting shapes. Erosion, the flood fill, the currents and the glow are simulations that run step by step, frame by frame.
- **"How does it connect to the class?"** Each step carries its syllabus number in the depth gauge, and the last stop, ✦ how it's made, maps the whole course back onto the atlas.
