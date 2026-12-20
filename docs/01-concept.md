[← Contents](../README.md#table-of-contents) · Next: [The moon →](02-moon.md)

# 1. Concept and structure

**On this page:** the idea, the four levels, how the systems connect, and where each course module appears.

## The idea

The ocean is dark and the visitor makes it visible. Each stroke or swim lights the water, then the light fades back to black. The moon competes with that light: a full moon washes the glow out, and a new moon lets it show.

Each choice follows something real:

| In nature | In the atlas |
|---|---|
| Dinoflagellates flash when the water around them is stirred | Every glowing thing follows one [excitation rule](05-disturbance.md) |
| Bioluminescence is easiest to see on new-moon nights | A lunar clock sets how much calm light there is |
| Glowing bays, such as Mosquito Bay in Puerto Rico, have narrow mouths that keep plankton in | [Flood fill](03-bay.md#3-tides-and-flood-fill) finds the enclosed water |
| Avalanches of sediment carve canyons underwater | [Erosion](03-bay.md#2-erosion) is read as sediment flows instead of rain |

## The structure

The atlas follows the light downward through four levels. Each step isolates one system, with its own sliders, algorithm variants and debug view.

![The opening view: the depth gauge on the left, the planet and its moon, and the timeline at the bottom](images/ui-landing.jpg)

*The depth gauge on the left is the navigation. The timeline at the bottom is the lunar clock that every step shares.*

| Level | Steps | Question |
|---|---|---|
| **The moon** | Ocean planet | When is the sea dark enough to shine? |
| **The bay** | Terrain · Erosion · Tides & flood fill | Where does the light collect? |
| **The surface** | Kayak | What happens when you move? |
| **Below** | Currents · Moonlight · Caves · Kelp · Reef routes · Jellyfish · Everything | What moves the light, who lives here, and what do you do to it? |

## How the systems connect

Most systems read the output of another one, so changing the terrain seed also changes the bays, the kelp and the reef routes.

```mermaid
flowchart TD
    Clock["Lunar clock<br/>one number, t, in nights"] --> Phase["Moon phase"]
    Clock --> Tide["Tide: moon + sun waves"]
    Phase --> Dark["How dark the calm water is"]

    Seed["Seed"] --> Height["Heightmap<br/>noise in octaves"]
    Height --> Erosion["Erosion"]
    Height --> Flood["Flood fill"]
    Erosion -. "optional slider" .-> Flood
    Tide --> Flood
    Flood --> Bays["Enclosed bays that glow"]
    Flood --> Flow["Distance from the sea<br/>= tidal current"]

    Height --> Kelp["Kelp: Poisson disk<br/>+ depth and slope"]
    Height --> Reefs["Reefs: nodes"]
    Reefs --> Routes["Graph + A* routes"]

    You(["You: kayak or jellyfish"]) --> Rule["Excitation rule"]
    Rule --> Glow["Plankton and kelp light up, then fade"]
    Dark --> Glow
```

In code, each system is a self-contained folder in [`src/modules/`](../src/modules), listed in [`registry.ts`](../src/modules/registry.ts). Values that several systems share, such as the player and the clock, live in [`src/systems/`](../src/systems) and [`src/clock/`](../src/clock).

**Everything is seeded.** No code in `src/` uses `Math.random()`. Random choices come from a [seeded generator](../src/lib/random.ts), so the same seed and settings always give the same generated world.

## Where each course module appears

| # | Topic | Where | Status |
|---|---|---|---|
| 1–3 | HTML/CSS/JS, React, three.js | The whole site | Done |
| 4 | Backend | Firebase Hosting only; no login or database | Partly |
| 5 | Perlin noise, heightmaps | [Terrain](03-bay.md#1-terrain) | Done |
| 6 | Spherical mapping | [Ocean planet](02-moon.md) | Done |
| 7 | Voxel structures | [Caves](04-water-and-floor.md#3-caves) | Done |
| 8 | Voxels over a sphere | Voxel terrain is flat; it is not wrapped onto the planet | Partly |
| 9 | 2D maps | 2D map ↔ 3D relief; no painting tool | Partly |
| 10 | Particle erosion | [Erosion](03-bay.md#2-erosion) | Done |
| 11 | Biomes, flood fill | [Tides & flood fill](03-bay.md#3-tides-and-flood-fill) | Done |
| 12 | Vector fields | [Currents](04-water-and-floor.md#1-currents) | Done |
| 13 | Clouds and winds | Planned, not built | Not done |
| 14 | Ocean systems | [Currents](04-water-and-floor.md#1-currents), tidal flow | Done |
| 15–16 | Distribution, custom maps | [Kelp](04-water-and-floor.md#4-kelp) | Done |
| 17–18 | Foliage | Procedural kelp strands, one plant type | Partly |
| 19 | Species | [Jellyfish](05-disturbance.md#the-jellyfish), flashlight fish | Done |
| 20 | Schedules | Flashlight fish leave their cave on dark nights | Done |
| 21–22 | Networks | [Reef routes](04-water-and-floor.md#5-reef-routes) | Done |
| 23 | Level of detail | Not built | Not done |
| 24 | Streaming | Plankton wrap around the player; the seafloor is finite | Partly |
| 25 | Line of sight, fog | Depth fog and the player's own light | Done |
