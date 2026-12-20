[← The water and the floor](04-water-and-floor.md) · [Contents](../README.md#table-of-contents) · Next: [Debug layers →](06-debug-layers.md)

# 5. The disturbance

**On this page:** the rule behind all the glow, the creatures you move as, and the world where everything runs together.

## One rule for every light

Each plankton and each kelp strand stores one number, its **excitation**. Every frame:

```
excitation += your speed × strength × falloff(distance from you) × dt     you stir it
excitation ×= e^(−recovery × dt)                                          it calms down
brightness  = excitation + a faint resting light (plankton also glow a little in fast water)
```

| Calm | Disturbed |
|---|---|
| ![A still jellyfish in dark water](images/jelly-calm.jpg) | ![The jellyfish turning at speed, with lit plankton behind it](images/jelly.jpg) |

**The shape of the disturbance.** The first version was a sphere, which stirred the water equally in all directions. It's now a stretched egg that trails behind you and grows with speed, like a wake. The sphere is still in the dropdown for comparison.

![Debug view: the wake drawn as an orange wireframe around the jellyfish, with current arrows](images/jelly-debug.jpg)

*Debug view. The inner shape is where stirring is strongest; the outer shape is where it ends. The short lines are the current.*

**Why `e^(−recovery × dt)`?** Losing a fixed 5% per frame would make the glow fade twice as fast on a 120 Hz screen as on a 60 Hz one. The exponential fades at the same speed on any screen.

| Parameter | Default | What it changes |
|---|---|---|
| radius | 1 | Size of the stirred water |
| wake | 1 | How far it stretches behind you as you speed up |
| strength | 0.6 | How brightly plankton react |
| recovery | 0.8 | How fast they go dark again |

Code: [`excitation.ts`](../src/systems/excitation.ts)

## The jellyfish

The jellyfish is built and animated in code:

- **Bell:** a generated surface with a scalloped rim. A wave travels from the top to the rim on each pulse, and the pulse speeds up as you swim faster.
- **Tentacles:** 12 chains of 16 points. Each point is pulled along by the one before it, so the chain lags and trails behind.
- **Colour:** turquoise and pale tones run down the body with each pulse. Amber marks disturbance.

Code: [`JellyfishBody.tsx`](../src/hero/JellyfishBody.tsx), [`chains.ts`](../src/hero/chains.ts)

## The surface

The same rule works one level up. Here you're a kayak, and each stroke lights the plankton around it. It uses the bay terrain, the tide and the tidal current from the [flood fill](03-bay.md#3-tides-and-flood-fill).

![A kayak leaving a green trail of light between dark hills](images/surface.jpg)

The scene follows the night kayak tours of Mosquito Bay, Puerto Rico, where each stroke leaves a trail of light.

## Everything, one night

The last step combines terrain, moonlight, kelp, reef routes, currents and the jellyfish in one scene, driven by one clock.

![The combined world](images/world.jpg)

## The look

The final style is the "painted night". Each material keeps its own shape and motion, and a small piece of shader code repaints the result in soft steps of colour. Two rules hold it together:

- **Contrast makes light visible, not size.** Making dots bigger didn't help them read. Making the water around them darker did.
- **Amber mainly means "this was disturbed".** In early tests amber coastlines looked like lava.

Code: [`src/style/paint/`](../src/style/paint)
