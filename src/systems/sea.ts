// Shared sea surface: where the water ends, right now.
//
// The tide moves the surface up and down. Written each frame by <SeaSurface> (the
// dive's atmosphere), read by the player (you can't swim out of the water) and the
// plankton (nothing glows in the air).
//
// Infinity = no surface (lab tabs without the dive atmosphere): nothing is capped.

/** The mean sea level in the dive, in world units (the seafloor lies at about −10 … −2). */
export const SEA_LEVEL = 3

export const sea = {
  surfaceY: Infinity,
}
