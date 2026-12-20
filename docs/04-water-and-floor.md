[← The bay](03-bay.md) · [Contents](../README.md#table-of-contents) · Next: [The disturbance →](05-disturbance.md)

# 4. The water and the floor

**On this page:** five systems below the surface: currents, moonlight, caves, kelp and reef routes.

## 1. Currents

A **vector field** gives every point in space an arrow: which way the water moves there, and how fast. Each of the 8,000 plankton reads the arrow at its position and takes a small step along it every frame. This is called advection:

```
position += field(position, time) × dt
```

| The plankton | Debug: the field | Vortex variant, debug |
|---|---|---|
| ![Plankton drifting](images/currents-curl.jpg) | ![Orange arrows showing the curl-noise field](images/currents-curl-debug.jpg) | ![Arrows circling a whirlpool](images/currents-vortex-debug.jpg) |

| Variant | What it does |
|---|---|
| Uniform | The same arrow everywhere, for comparison |
| Vortex | A whirlpool: fastest at the edge of its core |
| **Curl noise** (default) | Swirling currents that never bunch up |

**Why curl noise?** Following plain noise, particles collect in some places and leave holes in others. The *curl* of a noise field has no sources or drains, so the flow behaves like water, which can't be compressed. I checked by measuring the divergence (how much flow appears or disappears at a point) at 2,000 random points. It averaged 0.00005, against a typical speed of 0.42, so it is practically zero.

| Parameter | Default | What it changes |
|---|---|---|
| size | 5 | Width of the swirls |
| strength | 1 | Speed |
| vertical | 0.15 | Flat currents (0) to fully 3D (1). Real ocean currents are mostly horizontal. |
| evolution | 0.5 | How fast the field changes shape |

Code: [`fields.ts`](../src/modules/currents/fields.ts)

## 2. Moonlight

Ripples focus moonlight into moving nets of light called **caustics**. This one is a shader, a small program that the graphics card runs for every pixel at once.

| The light | Debug: the cells behind it |
|---|---|
| ![A web of moonlight over the seafloor](images/caustics.jpg) | ![Coloured cells with bright borders](images/caustics-debug.jpg) |

It scatters drifting points (Worley noise) and compares each pixel's distance to the nearest point, `F1`, and the second nearest, `F2`. Where they are almost equal, the pixel is on a border between two cells, so it lights up:

```
light = (1 − (F2 − F1) · 1.6) ^ sharpness
```

The default adds a second, finer web moving another way, so the lines cross as real caustics do. **Sharpness** (6.5) thins the lines, and **size** (2.5) sets the width of the cells.

Code: [`causticsShader.ts`](../src/modules/caustics/causticsShader.ts)

## 3. Caves

A heightmap stores one height per spot, so it can make hills but never a cave. **Voxels** are 3D pixels: each cube in a 3D grid is rock or water, so rock can sit above water.

| Voxel reef | Debug: the faces that get drawn | Sliced open |
|---|---|---|
| ![Voxel reef with glowing cave life](images/voxels.jpg) | ![Every drawn face outlined](images/voxels-debug.jpg) | ![The reef cut through the middle](images/voxels-slice.jpg) |

A **density function** decides each cube. The default is solid ground minus 3D noise:

```
rock if  (ground height − y) · 1.2 + noise3D(x, y, z)  >  threshold
```

**Only visible faces are built.** A face touching another rock cube can never be seen, so it's skipped:

| Resolution | Voxels | Faces drawn | Faces skipped |
|---|---|---|---|
| 48 | 55,296 | 13,406 | 90% |
| **96 (default)** | 442,368 | 55,110 | **95%** |
| 128 | 1,048,576 | 98,256 | 96% |

The saving grows with resolution, because volume grows faster than surface.

The step also has two other density functions (floating noise caves, and spheres) and an animation that builds the grid layer by layer. The combined world has an optional cave you can swim inside: open the sliders, then *Cave → show the cave*. Flashlight fish live there and come out only on dark nights, as the real ones are reported to do.

Code: [`voxelGrid.ts`](../src/modules/voxels/voxelGrid.ts), [`voxelMesh.ts`](../src/modules/voxels/voxelMesh.ts), [`schedule.ts`](../src/modules/voxels/cave/schedule.ts)

## 4. Kelp

Where should plants go? Purely random points clump and leave gaps. **Poisson disk sampling** keeps every pair at least a set distance apart, which looks like plants competing for space.

| Random | Poisson disk (default) |
|---|---|
| ![Random points overlapping in clumps](images/kelp-random.jpg) | ![Evenly spaced points that never overlap](images/kelp-poisson.jpg) |

*Debug view on the 2D map. Orange points are accepted; red points were rejected for being too deep or too steep. Each ring is half the minimum spacing, so overlapping rings mean plants that are too close.*

Measured with spacing 1 on the 40 × 40 map:

| Method | Points | Closest pair | Accepted by the terrain |
|---|---|---|---|
| Random | 1,600 | 0.019 | 203 |
| Jittered grid | 1,600 | 0.050 | 191 |
| **Poisson disk** | 1,023 | **1.000** | 112 |

**Two rules decide where kelp may grow:** the height band −0.2 to 1 (kelp needs light) and a slope of 40° at most (it has to hold on).

![Kelp growing on the upper slopes of the seafloor](images/kelp.jpg)

Each accepted point grows its own strand, with a seeded length and sway. The strands lean with the tidal current.

Code: [`sampling.ts`](../src/modules/distributions/sampling.ts)

## 5. Reef routes

This is the course's "towns and roads" topic, read as ocean life: reefs are the towns, and migration routes are the roads.

![Reefs joined by glowing routes that follow the terrain](images/paths.jpg)

1. **Nodes.** Reefs are placed with Poisson disk sampling, on ground that is high enough.
2. **Graph.** A rule decides which reefs connect. With the default settings there are 6 reefs:

| Rule | Connections | Character |
|---|---|---|
| Minimum spanning tree | 5 | The shortest total length, with no loops |
| k nearest (k = 2) | 8 | Local links; can leave groups disconnected |
| **Gabriel graph** (default) | 9 | Links two reefs if no other reef lies in the circle between them |

3. **Routes.** Each connection is walked over a grid where climbing costs extra, so routes bend around ridges:

```
cost of a step = distance + slope cost × |height change|
```

| A\* | Dijkstra |
|---|---|
| ![A* explores part of the map](images/paths-astar.jpg) | ![Dijkstra explores nearly all of it](images/paths-dijkstra.jpg) |

*Thin straight lines are the raw graph, curves are the final routes, and small dots are the cells each search visited.*

**A\* and Dijkstra find equally cheap routes, but A\* searches less**, because it also uses the straight-line distance to the goal as a guide. I measured how much that helps on all 9 routes:

| Slope cost | A\* cells visited | Dijkstra cells visited | A\* saves |
|---|---|---|---|
| 0 | 1,250 | 15,389 | 92% |
| **6 (default)** | 6,573 | 12,089 | 46% |
| 20 | 9,417 | 12,013 | 22% |

The more climbing costs, the less A\* gains: its guess only knows about distance, so on expensive terrain it becomes a poor guess.

At the default, the terrain-aware routes are longer than straight lines (132 against 108 units) but 37% cheaper (336 against 532).

Code: [`graph.ts`](../src/modules/paths/graph.ts), [`pathfinding.ts`](../src/modules/paths/pathfinding.ts)
