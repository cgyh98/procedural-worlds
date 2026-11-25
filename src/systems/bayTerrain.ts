// The bay pipeline: step 1 (Terrain) → step 2 (Erosion) → step 3 (Tides & flood fill).
//
// The Erosion step publishes the terrain it is carving here (the same array, updated
// as it carves), tagged with the key of the terrain it started from. The flood fill
// step uses it when the key matches the current terrain, so the bay you flood is the
// bay you eroded. Plain object, read on mount: nothing here changes per frame for
// React.
export const bayTerrain: { key: string; heights: Float32Array | null; flows: number } = {
  key: '',
  heights: null,
  flows: 0,
}
