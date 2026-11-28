import { Vector3 } from 'three'

// Where the moon hangs in the bay's sky (a fixed direction, ~10° above the horizon, so
// it's in frame from the kayak; the kayak starts facing it). The water's moonlight
// path points at it too.
export const MOON_SKY_DIR = new Vector3(-0.42, 0.09, -0.9).normalize()
