[← The disturbance](05-disturbance.md) · [Contents](../README.md#table-of-contents) · Next: [Learning journey →](07-learning-journey.md)

# 6. Debug layers

**On this page:** what each debug view shows, how to read it, and the mistakes that the debug views and measurements exposed.

Press **`V`** on any step of the site to switch from the picture to the structure behind it. Press **`O`** for the sliders; the panels also show live numbers, such as triangle counts, faces skipped and bays found.

![The slider drawer open beside the terrain](images/ui-sliders.jpg)

## What each view shows

| Step | Debug view | How to read it |
|---|---|---|
| Ocean planet | Triangles coloured by area | Blue = smaller than average, orange = larger. Even white is the goal. |
| Terrain | Raw noise in grey, plus the grid | White = high, black = low |
| Erosion | Change map | Amber = carved, cyan = deposited, white dots = latest flows |
| Tides & flood fill | Each connected region in its own colour | Two patches of one colour are the same region. Arrows show the tidal current. |
| Surface | Tidal current | Arrows point into the bays as the tide rises, and out as it falls |
| Currents | Field arrows and the plankton box | Arrow direction and length = flow direction and speed |
| Moonlight | Worley cells | The light should fall exactly on the borders |
| Caves | Outline of every drawn face | No outlines inside the rock means hidden faces are skipped |
| Kelp | Sampled points with rings | Orange = accepted, red = rejected. Rings shouldn't overlap. |
| Reef routes | Raw graph and visited cells | Compare how far A\* and Dijkstra spread |
| Jellyfish | The wake | The volume of water being stirred |
| Every step | The **score** | The moon and tide curves over a month, with a marker for now |

| Terrain | Erosion | Flood fill |
|---|---|---|
| ![Grey noise values on a grid](images/terrain-debug.jpg) | ![Amber and cyan change map](images/erosion-debug.jpg) | ![Coloured regions](images/bay-debug.jpg) |

| Moonlight | Reef routes | Jellyfish |
|---|---|---|
| ![Worley cells](images/caustics-debug.jpg) | ![Graph and visited cells](images/paths-astar.jpg) | ![Wake shape](images/jelly-debug.jpg) |

## What they helped find

A finished picture can look right while the logic behind it is wrong. These problems only became clear by looking at the structure, or by measuring.

| What looked wrong | What was happening | Fix |
|---|---|---|
| Light appeared in front of a fast swimmer | Plankton leaving the back of the box re-entered at the front still glowing | Reset excitation when a plankton wraps around |
| The trail looked like a glowing tube | A disturbance radius of 2 lit everything within about 4 units | Radius 1 |
| Erosion cut far too deep | With capacity 4, flows carved away almost half the relief | Measured four values, chose 2 |
| Flood regions were hard to tell apart | A simple formula for region colours gave similar, muddy ones | Step the hue by the golden ratio, so neighbours differ |
| No bays stayed enclosed | 60,000 erosion flows opened every rim | Measured enclosed water against flows and lowered the default |
| The kelp debug was unreadable | The terrain's debug was drawn over the points | Each step shows only its own concept |

## Principles

- **One colour for structure.** Debug lines are orange or amber, which stands out against the blue world.
- **Debug shows the real data.** The wake outline uses the same function as the rule itself, so the drawing can't drift from the behaviour.
- **Numbers beside pictures.** "12.8× against 1.6×" says more than two spheres that look alike.
