[← Debug layers](06-debug-layers.md) · [Contents](../README.md#table-of-contents) · Next: [AI, libraries and assets →](08-ai-and-assets.md)

# 7. Learning journey

**On this page:** where I started, how the project changed, what went wrong, what I learned, and where it ended up.

## Where I started

I was new to procedural generation and learned it through this course. My starting point was a class prototype: a terrain made of layered noise, with droplet erosion running on it. It generated landscapes, but it had no theme.

On 4 October I chose a theme, bioluminescence and the moon, and began again with an empty scene. The first things in it weren't terrain. They were drifting plankton, a glowing ball, and the rule that made the plankton light up as the ball passed. That rule is still at the centre of the project.

## How it changed

| 4 October: a ball of light | 5 October: the first combined world |
|---|---|
| ![A white orb among faint plankton](images/journey-1-orb.jpg) | ![Seafloor with caustics, kelp and reef routes](images/journey-2-world.jpg) |

| 6 October: the jellyfish | December: choosing a style |
|---|---|
| ![A glowing jellyfish with a trail](images/journey-3-jellyfish.jpg) | ![Three versions of the dive side by side: live, velvet, blend](images/journey-4-look-study.jpg) |

And where it ended up:

![The final painted world](images/world.jpg)

```mermaid
timeline
    title From separate labs to one world
    October : One lab per course topic : Midterm, a procedural atlas
    Early November : A game with a story and a hero
    Mid November : Back to an atlas : One lunar clock for moon and tides
    Late November : Four levels, from the moon to the seafloor : The depth gauge
    December : The painted night : This documentation
```

The midterm version is recorded in [this video](https://youtu.be/j5PGsqhtCrc).

## What went wrong

### I turned it into a game
After the midterm I added a play mode: a hero, a story, sleeping reefs to wake. My professor's feedback was that the atlas was more interesting and left more room to try things, so I removed the whole game layer.

**What I learned:** the game hid the thing the course is about. An atlas lets each algorithm have its own space. I kept the parts that helped the atlas, such as the moonlit atmosphere and a seafloor you can't swim through. → [Decision note](../vault/decisions/atlas-over-game.md)

### I forced everything into one place
Next I tried to set every scene inside the same bay, with one long camera fall from space. It was consistent on paper and worse to use. The water was too shallow to swim in, the cave was in the way, and the fall felt abrupt. Three days later I undid most of it and built four separate levels with soft transitions.

**What I learned:** a story can connect places that don't share the same geometry. → [Journal, 28 November](../vault/journal/2026-11-28.md)

### Erosion destroyed the bays
The bays are where the glow collects, and eroding the terrain made them disappear. It took a measurement to see why: with enough flows, every basin gets an outlet. It's what rivers do to lakes.

**What I learned:** a "bug" can be the algorithm telling the truth. Two systems that work alone can cancel each other out. → [The numbers](03-bay.md#what-i-found-too-much-erosion-removes-the-bays)

### The screen went black
More than once, the whole image disappeared with no error message. The cause was a single pixel whose colour wasn't a number, from an impossible calculation in a shader. The glow effect blurs each pixel into its neighbours, so it spread that one pixel over the entire screen.

**What I learned:** one bad value can travel through a whole pipeline, so the place where a problem shows isn't always where it starts.

### I "unified" the colour away
I asked Claude for an art critique and applied its advice to make the palette more consistent, mostly blue and black. The scenes lost their green, so I brought it back.

**What I learned:** consistency shouldn't remove what makes the work mine.

### Smaller ones
- **A physics sign was backwards** in my class prototype: flows slowed down going downhill. I found it when moving the code over.
- **Tentacles spread out like a spider** at high speed. Slowed-down test images had hidden it; it only showed in real time.
- **The first click did nothing useful.** On a fresh visit, "down one level" replayed the moon instead of going to the bay. It only happened when the page opened without a step in its address, so it went unnoticed until the last days.

## What I learned

**About procedural generation**
- **Parameters are design decisions.** Persistence, capacity and spacing each have a visual character. Learning what one does means moving it and looking.
- **Random doesn't look natural.** Two random kelp plants landed 0.019 units apart. Natural-looking spacing needs a rule.
- **Systems become interesting when they feed each other.** Flood fill gave me the bays, and its distance map gave me the tidal current for free.
- **Data structure decides what's possible.** A heightmap can't hold a cave, however good the noise is.

**About working**
- **Measure as well as look.** Sphere pinching, kelp spacing and erosion strength all made sense once they had numbers.
- **Undoing is part of the work.** The game, the single place, and several visual styles are gone, and each one clarified the next version.
- **Save in small steps.** One large commit that mixed the game with other changes made it much harder to remove.

## Where I ended up

The project has 12 working steps and an index of the course, connected by one terrain, one clock and one rule for light.

**Not finished:**
- The seafloor is finite, with its edge hidden by a slope and fog. Streaming it in pieces was the plan.
- No level of detail, and no clouds on a wind field.
- Voxel terrain isn't wrapped onto the planet.
- The map can't be painted by hand, and settings can't be saved online.
- It needs a keyboard, so it doesn't work on a phone.

**Next:** adapt it for touch screens and simplify the interface, so the image and the systems speak before the text does.

## Reading the original notes

The [journal](../vault/journal) has an entry for most work sessions, with what was done, learned and still open. The [decisions](../vault/decisions) folder records the options behind each larger choice, including the ones I reversed.
