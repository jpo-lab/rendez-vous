// Named places to begin a free drive, and the choice of the "Random start" button.
// [name, latitude, longitude, heading in degrees clockwise from north, in the draw of the random start].
// The drawn ones follow the direction of the traffic and have a free road ahead: node test/start-check.mjs checks them.
import { project } from "./data.js";
import { LEMONNIER } from "./lemonnier.js";
import { norm } from "./graph.js";

export const STARTS = [
  ["Guichets du Louvre", 48.85995448, 2.33325512, 19.49, 1],
  ...(LEMONNIER ? [["Tunnel des Tuileries, avenue du Général Lemonnier", 48.861055, 2.330149, 25], ["Tunnel des Tuileries, côté rue de Rivoli", 48.863564, 2.331976, 205]] : []),
  ["Jardin des Tuileries", 48.86152765, 2.33352978, 296],
  ["Jardin des Tuileries, grille de la Concorde", 48.86519555, 2.32202954, 115.7],
  ["Place de la Concorde", 48.86583880, 2.31999274, 115.7, 1],
  ["Place Vendôme", 48.86702082, 2.32900380, 33, 1],
  ["Hôtel Ritz, place Vendôme", 48.867705, 2.329215, 300],
  ["Pont de la Concorde", 48.86407632, 2.32010180, 205.9],
  ["Église de la Sainte-Trinité", 48.87587, 2.33203, 344],
  ["Grand Palais", 48.8669366, 2.3139276, 184.5, 1],
  ["Petit Palais", 48.8653215, 2.3137638, 4.5],
  ["Moulin Rouge", 48.883590, 2.333700, 293, 1],
  ["Place Pigalle", 48.882043, 2.337456, 45],
  ["Caulaincourt bridge", 48.885469, 2.330872, 45, 1],
  ["Avenue Junot", 48.888553, 2.335507, 172, 1],
  ["Rond-Point des Champs-Élysées", 48.869274, 2.309237, 117],
  ["Place Clemenceau", 48.868195, 2.312672, 117],
  ["Place Colette", 48.863303, 2.335439, 61],
  ["Palais-Royal", 48.862889, 2.336570, 111, 1],
  ["Publicis", 48.873131, 2.297066, 116],
  ["Fouquet’s", 48.871937, 2.300809, 116],
  ["Musée d’Orsay", 48.859973, 2.327950, 296, 1],
  ["Institut de France", 48.857638, 2.337429, 288, 1],
  ["Hôtel du Louvre", 48.862826, 2.335329, 52],
  ["Galeries Lafayette Haussmann", 48.872835, 2.333053, 351],
  ["Café de la Paix", 48.870964, 2.332521, 260],
  ["Église Saint-Roch", 48.865012, 2.331825, 124],
  ["19 Saint Roch", 48.86554, 2.33236, 204],
  ["Stand Tora", 48.86551, 2.331906, 206],
  ["La Madeleine", 48.868357, 2.323292, 24],
  ["Printemps", 48.873437, 2.328363, 0],
  ["Théâtre des Deux Ânes", 48.884111, 2.331867, 308],
  ["Arc de Triomphe", 48.873484, 2.295962, 296],
  ["Arcades de la rue de Rivoli", 48.861738, 2.338323, 296, 1],
  ["Rue de Rohan", 48.862790, 2.335303, 23],
  ["Avenue de l’Opéra", 48.863592, 2.33535, 344, 1],
  ["1 Quai Voltaire", 48.85823031, 2.33336837, 295.54],
  ["7 Quai Voltaire", 48.85868184, 2.33193594, 115.54],
  ["13 Quai Voltaire", 48.858717, 2.331871, 297.4],
  ["9 Quai Voltaire", 48.85857661, 2.33226020, 297.1],
  ["17 Quai Voltaire", 48.85893261, 2.33120703, 117.4],
  ["17 bis Quai Voltaire", 48.85893261, 2.33120703, 117.4],
  ["19 Quai Voltaire", 48.85880080, 2.33159472, 297.15],
  ["27 Quai Voltaire", 48.85931146, 2.33008498, 117.15],
  ["Champs-Élysées", 48.871937, 2.300809, 296, 1],
  ["Quai Voltaire", 48.85823031, 2.33336837, 295.54, 1],
  ["Rue de la Paix", 48.869900, 2.331870, 216, 1],
  ["Rue Daunou", 48.869512, 2.331655, 123, 1],
  ["Rue Saint-Roch", 48.866911, 2.333291, 202, 1],
  ["Rue de la Sourdière", 48.866950, 2.332960, 207, 1],
  ["Rue Madame", 48.847620, 2.331609, 182, 1],
  ["Rue Notre-Dame-des-Champs", 48.842380, 2.331931, 161, 1],
  ["Boulevard Saint-Germain", 48.855201, 2.327871, 113, 1],
  ["Place Saint-Sulpice", 48.851250, 2.333780, 274, 1],
  ["Avenue de Breteuil", 48.849982, 2.312339, 7, 1],
  ["Avenue Montaigne", 48.867987, 2.308199, 232, 1],
  ["Pont Neuf", 48.858012, 2.342079, 208, 1],
  ["Rue Lepic", 48.884423, 2.333332, 33, 1],
].map(([label, lat, lon, deg, draw]) => ({ label, lat, lon, deg, draw: !!draw }));

const place = (s) => { const [x, z] = project(s.lat, s.lon); return { x, z, th: (s.deg * Math.PI) / 180, label: s.label }; };
// Any of the drawn places but the last one.
export function randomStart(last) { const l = STARTS.filter((s) => s.draw && s.label !== last); return place(l[Math.floor(Math.random() * l.length)]); }

// A named place, the longest stretch of a street by its name, or { lat, lon, deg, label } (without deg: the nearest street). For tests.
export function findStart(W, nodes, where) {
  if (typeof where !== "string") { const [x, z] = project(where.lat, where.lon), r = W.nearestRoad(x, z, 80); return where.deg === undefined ? { x: r.x, z: r.z, th: r.heading, label: where.label || r.road.label } : place({ label: "", ...where }); }
  const s = STARTS.find((q) => norm(q.label) === norm(where)); if (s) return place(s);
  let best = null, long = 0; for (const n of nodes.values()) for (const e of n.e) if (e.fwd && e.len > long && !e.road.ped && norm(e.road.label) === norm(where)) { long = e.len; best = { x: (n.x + e.to.x) / 2, z: (n.z + e.to.z) / 2, th: Math.atan2(e.to.x - n.x, n.z - e.to.z), label: e.road.label }; }
  if (!best) throw new Error("no such start: " + where); return best;
}
