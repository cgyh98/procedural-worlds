# Final presentation: routes for the atlas (brainstorm, 2026-11-15)

After [[atlas-over-game]]. Final due ~2026-11-23.

**Already strong:** noise / heightmaps (5), sphere + wrap (6), flat voxels (7), 2D map (9), erosion (10), biomes + flood fill (11), currents (12–14), distribution (15–16), networks (21–22), jellyfish species (19).
**Gaps:** backend unused (4), voxels on sphere (8), clouds / winds (13), procedural foliage (17–18), schedules (20), LOD (23), streaming (24); Erosion, Biomes, Voxels don't feed the World yet.

| Route | Idea | Fills | Effort | Risk |
|---|---|---|---|---|
| 1. One world, all layers | The World as a visible pipeline: seafloor → erosion → biomes → kelp/reefs → routes → currents → creatures, with a layer-stack panel (toggle each step + its debug) | ties 5–22 together | Medium | Low |
| 2. Planet scale | Systems on the ocean planet: wrapped seafloor/biomes, voxel reefs on the sphere, currents/winds on the globe, planet→dive zoom with LOD + chunk streaming | 8, 13, 23, 24 | High | Medium–high |
| 3. Bestiary | Species lab (genome → jellyfish, fireworm, lanternfish, siphonophore; glow / painted), L-system coral and kelp, spread by biome/depth, generated field-guide pages | 16–19 | Medium | Low–medium |
| 4. The moon conducts | Global clock + moon cycle with a timeline scrubber: live tides + bay flood fill, vertical migration, clouds on a wind field blocking moonlight, lunar-timed fireworm display | 11, 13, 20 | Medium | Low |
| 5. Atlas of worlds | Firebase: save a world (seed, settings, painted map) as a link; small gallery | 4 | Small–medium | Low |

## Recommendation
Route 1 as the spine (answers "where does concept X show up?"), plus one deep extension (4 for the moon theme and motion, or 3 for illustrated creatures), plus 5 if time allows. Route 2 last, or as a partial lab: it's the riskiest in a week.

Related: [[final-presentation-plan]], [[procedural-atlas-overview]], [[infinite-seafloor]]
