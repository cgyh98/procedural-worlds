[← The moon](02-moon.md) · [Contents](../README.md#table-of-contents) · Next: [The water and the floor →](04-water-and-floor.md)

# 3. The bay

**On this page:** three algorithms that share one terrain. Noise builds it, erosion carves it, and flood fill finds where the glow collects.

```mermaid
flowchart LR
    A["Noise<br/>(octaves added up)"] --> B["Heightmap<br/>160 × 160 heights"]
    B --> C["Erosion<br/>sediment flows"]
    C --> D["Flood fill<br/>from the open sea"]
    T["Tide level"] --> D
    D --> E["Enclosed water<br/>plankton stay and glow"]
```

*The terrain images on this page were taken with the fog slider at 0 so the shape is easy to see.*

## 1. Terrain

A **heightmap** is a grid with one height per cell. Coloured, it's a map; pushed upward, it's terrain. Noise fills it, and **fBm** (fractal Brownian motion) adds several layers of noise, each one finer and weaker than the last:

```
height = Σ  persistence^o · noise(position · lacunarity^o / scale)      o = 0, 1, 2 …
```

| 1 octave | 2 octaves | 5 octaves (default) |
|---|---|---|
| ![Smooth, broad hills](images/terrain-octaves-1.jpg) | ![Hills with medium bumps](images/terrain-octaves-2.jpg) | ![Detailed terrain](images/terrain-octaves-5.jpg) |

The first octave decides where the basins are. Later ones add detail without moving them.

**Same rules, new seed.** Only the seed changes between these terrains, and returning to seed 7 gives the first one back exactly.

| Seed 7 | Seed 23 | Seed 104 |
|---|---|---|
| ![Seed 7](images/terrain-octaves-5.jpg) | ![Seed 23](images/terrain-seed-23.jpg) | ![Seed 104](images/terrain-seed-104.jpg) |

The same data can also be seen as a flat map, with contour lines:

![The seafloor as a 2D contour map](images/terrain-map.jpg)

**Algorithm variants:**

| Variant | How it works | Result |
|---|---|---|
| Perlin | Random gradients on a square grid, blended smoothly | Rolling hills |
| Simplex (default) | The same idea on a triangular grid | Similar, with fewer grid-aligned patterns |
| Worley | Distance to the nearest random point | Cells and pits |
| Ridged style | `1 − abs(noise)`, so valleys become sharp crests | Mid-ocean ridges |

| Worley | Ridged |
|---|---|
| ![Worley terrain with pits](images/terrain-worley.jpg) | ![Ridged terrain with sharp crests](images/terrain-ridged.jpg) |

| Parameter | Default | What it changes |
|---|---|---|
| scale | 14 | Width of the biggest shapes |
| octaves | 5 | Layers of detail |
| persistence | 0.5 | Strength of each finer layer: low is smooth, high is rough |
| lacunarity | 2 | How much finer each layer is |
| edge falloff | 0.35 | Slopes the border down so the map has no cut edge |

Code: [`noise.ts`](../src/lib/noise.ts), [`heightmap.ts`](../src/modules/seafloor/heightmap.ts)

## 2. Erosion

Thousands of "droplets" run downhill one at a time. A fast one on a steep slope picks up sediment; when it slows down, it drops it. On land this is rain. Here each droplet is a **turbidity current**, an underwater avalanche of sediment.

Each droplet repeats this for up to 40 steps:

```mermaid
flowchart TD
    S["Start at a random point"] --> G["Read height and slope"]
    G --> M["Move one cell downhill<br/>(keeping a little of the old direction)"]
    M --> Q{"Going uphill, or<br/>carrying too much?"}
    Q -- yes --> D["Deposit sediment"]
    Q -- no --> E["Carve the ground"]
    D --> V["Update speed, lose some flow"]
    E --> V
    V --> G
```

| Before | After 60,000 flows | Debug: what changed |
|---|---|---|
| ![Smooth terrain](images/erosion-before.jpg) | ![Terrain cut by gullies](images/erosion-after.jpg) | ![Amber slopes, cyan basins](images/erosion-debug.jpg) |

**Amber is carved away and cyan is deposited.** Slopes sharpen into gullies and basins fill into flat plains. No line of code says "make a gully"; gullies appear because droplets keep reusing the same paths.

| Parameter | Default | What it changes |
|---|---|---|
| flows | 10,000 | Number of droplets, up to 300,000 |
| capacity | 2 | Sediment a droplet can carry: higher carves deeper |
| inertia | 0.05 | How much a droplet keeps its direction |
| erode / deposit speed | 0.3 / 0.3 | How quickly it picks up and drops sediment |
| gravity | 4 | How much it speeds up downhill |

Code: [`erosion.ts`](../src/modules/erosion/erosion.ts)

## 3. Tides and flood fill

**Flood fill** works like the paint bucket in a drawing app: start somewhere and spread to every matching neighbour. Here it starts from all the water on the map's border, which stands for the open sea. **Any water it can't reach is enclosed, so it's a bay.**

It uses a queue (breadth-first search), so it spreads in rings. That gives a second result for free: each cell's distance from the sea. The tidal current follows that distance, inward as the tide rises and outward as it falls.

| Low tide | High tide | Debug: connected regions |
|---|---|---|
| ![Two bright lagoons cut off from the sea](images/bay-low.jpg) | ![The lagoons have opened and the glow has drained](images/bay-high.jpg) | ![Each region in its own colour](images/bay-debug.jpg) |

At low tide the lagoons are cut off, so plankton stay and glow. As the water rises the lagoons open and the glow drains out.

### What I found: too much erosion removes the bays

I measured how much of the map is enclosed water at the lowest and highest spring tide:

| Erosion | Lowest tide | Highest tide |
|---|---|---|
| none (default for this step) | 2.8% | 0.3% |
| 10,000 flows | 3.1% | ≈0% |
| 20,000 flows | 1.5% | ≈0% |
| 60,000 flows | **≈0%** | ≈0% |

Every flow looks for a way out, so enough of them cut an outlet through every rim, as rivers drain lakes. The step has an erosion slider from 0 to 20,000 to explore this.

| Parameter | Default | What it changes |
|---|---|---|
| mean level | −0.2 | Average water height (−1 is the deepest point, 1 the highest) |
| tidal range | 0.12 | How far the tide moves the water |
| neighbours | 4 | With 8, water also leaks through diagonal gaps, so the result can change |
| classifier | Habitats | Colours the ground by depth, slope and a vent field, or by depth alone |

Code: [`floodFill.ts`](../src/modules/biomes/floodFill.ts), [`classify.ts`](../src/modules/biomes/classify.ts)
