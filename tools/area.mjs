// The game area and the map projection, shared by the download and bake scripts and by the game.
// Local flat projection in metres around (LAT0, LON0): x = east, z = south.
export const LAT0 = 48.876, LON0 = 2.31;
const rad = (LAT0 * Math.PI) / 180;
// Metres per degree on the WGS84 ellipsoid at LAT0.
export const KZ = 111132.92 - 559.82 * Math.cos(2 * rad) + 1.175 * Math.cos(4 * rad);
export const KX = 111412.84 * Math.cos(rad) - 93.5 * Math.cos(3 * rad) + 0.118 * Math.cos(5 * rad);
export const project = (lat, lon) => [(lon - LON0) * KX, -(lat - LAT0) * KZ];

// v0.3 covered S 48.8565, E 2.348. Since 2026-11-23 the box also takes in the 5th, 6th and 7th arrondissements and
// the Garibaldi / Lecourbe / Lourmel triangle of the 15th; the bake keeps only those parts (see REGION in bake.mjs).
const box = { S: 48.8345, W: 2.27, N: 48.8905, E: 2.368 };
export const OLD_BOX = { S: 48.8565, W: 2.27, N: 48.8905, E: 2.348 };
export const GARDEN = { S: 48.8432, W: 2.3300, N: 48.8500, E: 2.3412 }; // Jardin du Luxembourg, mapped in more detail
export const AREA = {
  KX, KZ, box,
  // elevation grid: a margin around the box, one sample every `step` metres
  dtm: { S: box.S - 0.002, W: box.W - 0.003, N: box.N + 0.002, E: box.E + 0.003, step: 4 },
};
