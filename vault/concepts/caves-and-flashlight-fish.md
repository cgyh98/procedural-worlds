# The cave and the flashlight fish

Plan day "caves" of [[atlas-structure-brainstorm]]. Code: `src/modules/voxels/cave/`, `src/systems/caves.ts`. Shown in the World (IV · The disturbance → Everything, one night); the voxel theory stays in III · The floor → Caves.

## The cave: a density function you can swim into
A voxel rock outcrop on the seafloor, 14 × 11 × 14 units in 0.25-unit voxels (≈ 108k voxels). Density at a point (rock where > 0):

```
density = mound + 0.3 · noise − carve
mound   = 1 − distance from the centre in "ellipsoid units" (a dome; below the base a straight skirt into the seafloor)
noise   = 3 octaves of 3D Perlin (rough walls)
carve   = chamber (a sphere) and two tunnels (capsules along line segments), carved on purpose
```
Pure noise caves can pinch shut; carved tunnels are always wide enough to swim through. The mesh uses the same visible-face mesher as the Caves lab.

**Placement:** the outcrop looks for the deepest spot near the start (so the dome stays under the sea surface) and turns so tunnel A opens towards where you start.

## Collision: pushed out along the gradient
- The density is stored per voxel and **blended between the 8 surrounding voxels** (trilinear interpolation, the 3D cousin of the seafloor's bilinear sampling).
- If the jellyfish's centre or any of 6 points around it (radius 0.45) is inside rock, it is pushed a little way along **minus the density gradient** (out of the wall) and the part of its velocity pointing into the wall is removed, so it slides along the wall.
- **Camera spring arm:** walk from the player towards the camera; stop before the first rock. Inside the cave the camera comes in closer instead of sitting in the rock.

## Moonlight can't reach in
Each frame: march straight up from the player; rock above → `caves.covered` eases to 1. The atmosphere multiplies the resting light by `1 − 0.85 · covered`, so inside the cave only your light and the cave life glow, even at full moon. (Moon vs. glow, made into a place.)

**Cave life:** water voxels touching rock with rock above them get a glow spot (~9 % of them); they follow the same excitation rule as everything else.

## Flashlight fish (species + schedule)
- **Real:** *Photoblepharon* / *Anomalops* hide in reef caves by day and come out at night. Bacteria in an organ under each eye make the light; the fish blink by covering it, use it to find prey, to school, and to escape ("blink and run"). They're reported to stay sheltered on bright moonlit nights.
- **Schedule** (`schedule.ts`): `out = min(time, moon)`. Time: from ~1 h after dusk to ~1 h before dawn. Moon: out only when the moon is under ~70 % lit. Soft edges.
- **Behaviour:** each fish has its own threshold, so they leave one by one. A fish moves along a path (chamber → tunnel A → outside): in the chamber it mills in small circles, outside it roams in wider loops. They blink every few seconds.
- **Blink and run:** swim at them fast (< 3.5 units, speed > 2.5) and they switch their lights off and dart away. Swim slowly and they stay lit around you: speed as a choice.
- **On the score:** "flashlight fish out" is a comb of nights with a gap around full moon.

| Time | out |
|---|---|
| new moon 18:15 | 0 (just after dusk) |
| new moon 21:00 / 00:00 | 1 |
| new moon 05:24 | 0 (before dawn) |
| moon 85 % lit, midnight | 0 |
| full moon | 0 |

## Art pass notes
The rock is blocky (visible cubes) and the reveal light makes the walls quite blue; the fish bodies are plain dark ellipsoids. Candidates for the art days: smoother rock (marching cubes, or a softer shading), a warmer/darker wall colour, slimmer fish.

Related: [[voxels]], [[moon-clock]], [[atlas-story-chapters]]
