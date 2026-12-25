// Map loading, projection and ground height.
import { project, LAT0, LON0, KX, KZ } from "../tools/area.mjs";
import { cutGround } from "../src/peripherique.js";
import { fixDecks, clearUnder } from "./bridge-heights.js";
import { prepareQuays, quayGround } from "./quay-walls.js";
import { levelPavements } from "./level-pavements.js";
import { fillRampDents } from "./ramp-dents.js";
export { project };
export { ROUTE, TARGET_SECONDS } from "./route.js";
export { norm } from "./graph.js";

export const unproject = (x, z) => [LAT0 - z / KZ, LON0 + x / KX];

// ---------- baked map ----------
// dist/paris-data.js sets window.RDV_DATA to a base64 string of gzipped JSON (see tools/bake.mjs).
export async function loadMap(onProgress) {
  const b64 = window.RDV_DATA;
  if (!b64) throw new Error("The map file paris-data.js is missing. It must sit next to this page.");
  onProgress("Unpacking the map of Paris…");
  await new Promise((r) => setTimeout(r, 20));
  const bin = atob(b64), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const text = await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
  const D = JSON.parse(text);
  window.RDV_DATA = null;
  setTerrain(D);
  return D;
}

export const unflat = (f) => { const o = []; let x = 0, z = 0; for (let i = 0; i < f.length; i += 2) { x += f[i]; z += f[i + 1]; o.push([x / 100, z / 100]); } return o; };

// ---------- ground height ----------
let G = null, GX0 = 0, GZ0 = 0, GSX = 1, GSZ = 1, GNX = 0, GNZ = 0, GMIN = 0;
const decks = new Map(); // bridge deck segments in a coarse grid
const DC = 40;

function setTerrain(D) {
  const d = D.dtm, bin = atob(d.b64), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  G = new Uint16Array(u8.buffer); GX0 = d.x0; GZ0 = d.z0; GSX = d.sx; GSZ = d.sz; GNX = d.nx; GNZ = d.nz; GMIN = d.min;
  d.b64 = null;
  const edit = (x0, x1, z0, z1, fn) => { for (let j = Math.max(0, Math.floor((z0 - GZ0) / GSZ)); j <= Math.min(GNZ - 1, Math.ceil((z1 - GZ0) / GSZ)); j++) for (let i = Math.max(0, Math.floor((x0 - GX0) / GSX)); i <= Math.min(GNX - 1, Math.ceil((x1 - GX0) / GSX)); i++) { const k = j * GNX + i, h = GMIN + G[k] / 100, q = fn(GX0 + i * GSX, GZ0 + j * GSZ, h); if (q !== h) G[k] = Math.max(0, Math.round((q - GMIN) * 100)); } };
  levelPavements(edit, ground); clearUnder(edit);
  decks.clear(); fixDecks(D); prepareQuays(D, ground, unflat);
  for (const b of D.bridges) {
    const p = b.p, wl = b.wl / 100 + 0.6, wr = b.wr / 100 + 0.6, R = Math.max(wl, wr);
    for (let i = 0; i + 5 < p.length; i += 3) {
      const s = { ax: p[i] / 100, az: p[i + 1] / 100, ah: p[i + 2] / 100, bx: p[i + 3] / 100, bz: p[i + 4] / 100, bh: p[i + 5] / 100, wl, wr };
      for (let a = Math.floor((Math.min(s.ax, s.bx) - R) / DC); a <= Math.floor((Math.max(s.ax, s.bx) + R) / DC); a++)
        for (let c = Math.floor((Math.min(s.az, s.bz) - R) / DC); c <= Math.floor((Math.max(s.az, s.bz) + R) / DC); c++) {
          const k = a * 4096 + c; let l = decks.get(k); if (!l) decks.set(k, (l = [])); l.push(s);
        }
    }
  }
  fillRampDents((D.surf.ra || []).map((p) => unflat(p.r[0])), edit, terrain, onBridge, GSX, GSZ);
}

// Height of the natural ground (streets already levelled across their width by the bake).
export function ground(x, z) {
  let fx = (x - GX0) / GSX, fz = (z - GZ0) / GSZ;
  fx = fx < 0 ? 0 : fx > GNX - 1.001 ? GNX - 1.001 : fx; fz = fz < 0 ? 0 : fz > GNZ - 1.001 ? GNZ - 1.001 : fz;
  const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * GNX + i;
  return GMIN + ((G[k] * (1 - u) + G[k + 1] * u) * (1 - v) + (G[k + GNX] * (1 - u) + G[k + GNX + 1] * u) * v) / 100;
}

// Height of whatever one drives on: the ground, or a bridge deck where there is one.
export function terrain(x, z) {
  const l = decks.get(Math.floor(x / DC) * 4096 + Math.floor(z / DC));
  if (l) for (const s of l) {
    const dx = s.bx - s.ax, dz = s.bz - s.az, L = dx * dx + dz * dz;
    const t = ((x - s.ax) * dx + (z - s.az) * dz) / L;
    if (t < -0.02 || t > 1.02) continue;
    const side = ((x - s.ax) * dz - (z - s.az) * dx) / Math.sqrt(L); // + = right of travel direction
    if (side > s.wr || side < -s.wl) continue;
    return s.ah + (s.bh - s.ah) * Math.max(0, Math.min(1, t));
  }
  return quayGround(x, z, cutGround(x, z, ground(x, z), ground)); // vertical again at the tunnel mouths of Porte Dauphine
}
// The ground without bridges, but with the walls and mouths of Porte Dauphine cut into it.
export const land = (x, z) => quayGround(x, z, cutGround(x, z, ground(x, z), ground));
export const quayHeight = (x, z, side) => { const y = terrain(x, z); return side > 0 && y !== land(x, z) ? y : quayGround(x, z, cutGround(x, z, ground(x, z), ground), side); }; // at the foot or at the top of a quay wall
const onBridge = (x, z) => terrain(x, z) !== land(x, z);
export const onDeck = (x, z) => terrain(x, z) !== ground(x, z);
// Something placed from flat map data inside a bridge deck, away from its edges, really stands on the quay below.
export function underDeck(x, z, margin = 3.5) {
  const l = decks.get(Math.floor(x / DC) * 4096 + Math.floor(z / DC));
  if (l) for (const s of l) {
    const dx = s.bx - s.ax, dz = s.bz - s.az, L = dx * dx + dz * dz, t = ((x - s.ax) * dx + (z - s.az) * dz) / L;
    if (t < -0.02 || t > 1.02) continue;
    const side = ((x - s.ax) * dz - (z - s.az) * dx) / Math.sqrt(L);
    if (side < s.wr - margin && side > -s.wl + margin) return true;
  }
  return false;
}
