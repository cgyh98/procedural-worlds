[← Concept](01-concept.md) · [Contents](../README.md#table-of-contents) · Next: [The bay →](03-bay.md)

# 2. The moon

**On this page:** how to build a sphere out of triangles, how a flat map becomes a planet, and the clock that drives the moon and tides.

![The ocean planet and its moon, with glowing coasts on the night side](images/planet.jpg)

## Four spheres, measured

A sphere on screen is a mesh of flat triangles, and the layout decides where the detail goes. I compared four layouts at nearly the same triangle count. The debug view colours each triangle by its area: **blue is smaller than average, white is average, orange is larger.**

| UV sphere | Cube sphere |
|---|---|
| ![UV sphere with a blue knot at the pole](images/sphere-uv.jpg) | ![Cube sphere with blue corners](images/sphere-cube.jpg) |
| Latitude and longitude lines. Triangles pinch at the pole. | A cube inflated to a ball. Triangles shrink near the corners. |

| Icosphere | Fibonacci sphere |
|---|---|
| ![Icosphere, almost even](images/sphere-ico.jpg) | ![Fibonacci sphere, fully even](images/sphere-fibonacci.jpg) |
| A subdivided icosahedron. Faint marks at its 12 original corners. | Points spiralled by the golden angle (≈137.5°). Almost perfectly even. |

Largest triangle ÷ smallest triangle, so 1× would be perfectly even:

| Sphere | ≈1,000 triangles | ≈6,300 triangles (default) |
|---|---|---|
| UV | 5.2× | **12.8×** |
| Cube | 4.4× | 4.9× |
| Icosphere | 1.7× | 1.9× |
| Fibonacci | 1.6× | **1.6×** |

**What this shows:** adding triangles makes the UV sphere's problem worse, because the extra ones crowd the pole. The other three stay about the same. The planet uses the icosphere by default.

Code: [`sphereGeometries.ts`](../src/modules/planet/sphereGeometries.ts)

## From map to planet

| Planet | Unwrapping | Flat map |
|---|---|---|
| ![Planet](images/planet.jpg) | ![The planet opening into a map](images/planet-unwrapping.jpg) | ![The flat map](images/planet-map.jpg) |

The animation lays the map on a much bigger sphere, where a surface looks almost flat, then shrinks that sphere until the map closes into the planet. With `t` going from 0 (flat) to 1 (planet), planet radius `R` and current radius `Rt = R / t`:

```
angles:  lon·t, lat·t
point  = (0, 0, R − Rt) + (Rt + height) · direction(lon·t, lat·t)
```

It only needs each vertex's longitude, latitude and height, so it works for all four spheres.

**Where the heights come from** is a dropdown:
- **3D noise sampled on the sphere** (default) has no seam and no stretching.
- **The flat seafloor map, wrapped** shows the classic problem: a visible seam where its edges meet, and smearing at the poles.

| Parameter | Default | What it changes |
|---|---|---|
| sphere | Icosphere | The triangle layout |
| detail | 5 | Number of triangles |
| scale | 1.6 | Noise frequency: higher gives more, smaller continents |
| sea level | 0.2 | How much of the noise is under water |
| relief | 0.35 | How high the land rises |

Code: [`planetMesh.ts`](../src/modules/planet/planetMesh.ts), [`Scene.tsx`](../src/modules/planet/Scene.tsx)

## One clock for everything

Time is one number, `t`, counted in nights. `13.4` means night 13, 40% of the way to dawn. Other time-based values are calculated from it, so systems can't disagree.

```
moon phase = (1 − cos(2π · t / 29.53)) / 2          0 = new moon, 1 = full
tide       = (cos(2π·f_moon·t) + 0.46·cos(2π·f_sun·t)) / 1.46
```

The tide adds two waves with slightly different periods, one for the moon and one for the sun. They drift in and out of step:
- **In step**, at new and full moon: **spring tides**, with the biggest range.
- **Out of step**, at the quarter moons: **neap tides**, with 37% of that range.

![Debug view with the score panel: the tide curve swells and shrinks under the moon curve](images/ui-debug.jpg)

*The "score" along the bottom of the debug view draws the moon phase and the tide over one lunar month. The tide's swelling and shrinking is the two waves beating.*

Both models have a simpler variant in the timeline (a linear phase, a single-wave tide), which makes it easy to see what the better one adds.

Code: [`clock.ts`](../src/clock/clock.ts), [`tides.ts`](../src/clock/tides.ts)
