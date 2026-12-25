// Turns the OpenStreetMap extract of the Carrousel and Tuileries gardens (data/raw/references/tuileries/osm1.json, osm2.json)
// and the LiDAR height map into src/tuileries-map.js. © OpenStreetMap contributors, ODbL. Garden axes: s from the Grand Bassin towards Place de la
// Concorde, t towards the Seine, in decimetres. Run: node tools/tuileries.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { project } from "./area.mjs";
import { openMNH } from "./mnh.mjs";
const dir = "data/raw/references/tuileries/", els = ["osm1.json", "osm2.json"].flatMap((f) => JSON.parse(readFileSync(dir + f, "utf8")).elements);
const C = 0.99693, N = 0.0783, O = [1896.66, 1666.79];
const st = (p) => { const [x, z] = project(p.lat, p.lon), dx = x - O[0], dz = z - O[1], a = dx * 0.9322 + dz * 0.362 + 523.8, b = -dx * 0.362 + dz * 0.9322 + 18.7; return [-a * C - b * N, -a * N + b * C]; };
const dm = (q) => q.flatMap((p) => p.map((v) => Math.round(v * 10)));
const out = { hedges: [], hedgeAreas: [], lawns: [], beds: [], walls: [], fences: [], pools: [], art: [], gates: [], steps: [] };
for (const e of els) {
  const t = e.tags || {}, q = (e.geometry || (e.lat ? [e] : [])).filter(Boolean).map(st); if (!q.length) continue;
  const c = [0, 1].map((k) => q.reduce((s, p) => s + p[k], 0) / q.length); if (c[0] < -345 || c[0] > 570 || c[1] < -172 || c[1] > 163) continue;
  const closed = q.length > 3 && Math.hypot(q[0][0] - q.at(-1)[0], q[0][1] - q.at(-1)[1]) < 0.1;
  if (t.natural === "tree_row") continue; // trees come from the LiDAR heights
  if (t.barrier === "hedge") (closed && (t.area === "yes" || t.landuse) ? out.hedgeAreas : out.hedges).push(dm(q));
  else if (t.amenity === "fountain" && closed) out.pools.push([t.name || "", dm(q)]);
  else if (t.leisure === "garden" && closed && c[0] < -300) out.lawns.push(dm(q));
  else if (t.landuse === "flowerbed") out.beds.push(dm(q));
  else if (t.landuse === "grass" && closed) out.lawns.push(dm(q));
  else if (t.barrier === "retaining_wall" || t.barrier === "wall") out.walls.push([closed && t.area === "yes" ? 1 : 0, dm(q)]);
  else if (t.barrier === "fence" && !t.tourism) out.fences.push(dm(q));
  else if (t.tourism === "artwork" || t.historic === "memorial") out.art.push([t.name || t.artwork_type || "", ...dm([c]), q.length > 1 ? 1 : 0]);
  else if (t.barrier === "gate") out.gates.push([t.name || "", ...dm(q)]);
  else if (t.highway === "steps") out.steps.push([+(t.width || 0), dm(q)]);
}

// ---------- trees and hedges from the LiDAR height map ----------
const H = openMNH(), D = JSON.parse(gunzipSync(readFileSync("data/paris.json.gz")).toString("utf8"));
const flat = (f) => { const o = []; let x = 0, z = 0; for (let i = 0; i < f.length; i += 2) { x += f[i]; z += f[i + 1]; o.push([x / 100, z / 100]); } return o; };
const world = (s, t) => { const u = -523.8 - C * s - N * t, v = -18.7 - N * s + C * t; return [O[0] + u * 0.9322 - v * 0.362, O[1] + u * 0.362 + v * 0.9322]; };
const back = ([x, z]) => { const dx = x - O[0], dz = z - O[1], a = dx * 0.9322 + dz * 0.362 + 523.8, b = -dx * 0.362 + dz * 0.9322 + 18.7; return [-a * C - b * N, -a * N + b * C]; };
const high = (s, t) => { const v = H.at(...world(s, t)); return v > 0 ? v : 0; };
const blds = D.bld.map((b) => flat(b.r[0]).map(back)).filter((q) => q.some((p) => p[0] > -410 && p[0] < 565 && Math.abs(p[1]) < 175) && q.length > 4);
const inside = (p, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const nearBld = (s, t) => blds.some((r) => [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([a, b]) => inside([s + a, t + b], r)));
// tents, stands and scaffolding present on the day of the survey, and the arch: [s0, s1, t0, t1]
const OUT = [[-120, 330, -158, -134.5], [-345, -302, -20, 20], [-308, -270, -21, 19], [-322, -300, -116, -91], [-247, -220, -124, -102], [-285, -276, -120, -106], [382, 398, -26, 16], [398, 447, 18, 44], [436, 448, -30, 20], [322, 342, 84, 106], [340, 382, 79, 106], [-155, -132, -86, -80], [-156, -132, 78, 88], [365, 372, -106, -78], [310, 370, -106, -82], [-262, -230, 96, 116], [-345, -157, 118, 160], [-345, -157, -170, -131]];
const ST = 1.5, S0 = -345, T0 = -176, NX = 602, NZ = 224, g = new Float32Array(NX * NZ);
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const s0 = S0 + i * ST, t0 = T0 + j * ST; if (OUT.some((r) => s0 > r[0] && s0 < r[1] && t0 > r[2] && t0 < r[3])) continue;
  const l = []; for (const a of [-0.5, 0, 0.5]) for (const b of [-0.5, 0, 0.5]) l.push(high(s0 + a, t0 + b)); l.sort((a, b) => a - b); if (l[4] > 3.3 && !nearBld(s0, t0)) g[j * NX + i] = l[6]; }
{ const seen = new Uint8Array(NX * NZ); for (let k = 0; k < g.length; k++) if (g[k] && !seen[k]) { const c = [k]; seen[k] = 1; for (let q = 0; q < c.length; q++) for (const d of [1, -1, NX, -NX]) { const m = c[q] + d; if (g[m] && !seen[m]) { seen[m] = 1; c.push(m); } } if (c.length < 4) for (const m of c) g[m] = 0; } }
// distance to the edge of the foliage, for the trunks: along the middle of clipped rows, under the middle of round crowns
const dist = new Float32Array(NX * NZ).fill(0); let front = []; for (let k = 0; k < g.length; k++) if (g[k]) dist[k] = 99; else front.push(k);
for (let d = 1; front.length; d++) { const next = []; for (const k of front) for (const m of [k + 1, k - 1, k + NX, k - NX]) if (dist[m] === 99) { dist[m] = d; next.push(m); } front = next; }
const trunks = [], order = [...g.keys()].filter((k) => g[k]).sort((a, b) => dist[b] + g[b] * 0.05 - dist[a] - g[a] * 0.05);
for (const k of order) { const s0 = S0 + (k % NX) * ST, t0 = T0 + Math.floor(k / NX) * ST, r = Math.max(4.6, Math.min(8, dist[k] * ST * 1.5)); if (!trunks.some((p) => Math.hypot(p[0] - s0, p[1] - t0) < Math.max(r, p[2]))) trunks.push([s0, t0, r, g[k]]); }
out.trunks = trunks.flatMap((p) => [Math.round(p[0] * 10), Math.round(p[1] * 10)]);
const bytes = []; for (let k = 0; k < g.length; k++) { if (g[k]) { bytes.push(Math.max(1, Math.min(254, Math.round(g[k] / 0.12)))); continue; } let n = 1; while (k + 1 < g.length && !g[k + 1] && n < 255) { n++; k++; } bytes.push(0, n); }
out.hedges = out.hedges.map((q) => { const l = []; for (let i = 0; i + 3 < q.length; i += 2) for (const f of [0.25, 0.5, 0.75]) { let m = 0; const s0 = (q[i] + (q[i + 2] - q[i]) * f) / 10, t0 = (q[i + 1] + (q[i + 3] - q[i + 1]) * f) / 10; for (const a of [-0.5, 0, 0.5]) for (const b of [-0.5, 0, 0.5]) m = Math.max(m, high(s0 + a, t0 + b)); l.push(m); } l.sort((a, b) => a - b); return [Math.round(Math.max(0.5, Math.min(2.8, l[l.length >> 1] || 1)) * 10), q]; });
let s = "// Made by tools/tuileries.mjs. Plan © OpenStreetMap contributors, ODbL; heights IGN LiDAR HD. Garden axes, decimetres. Do not edit.\nexport const TUI = {\n";
for (const [k, l] of Object.entries(out)) s += `  ${k}: ${JSON.stringify(l)},\n`;
s += `  canopy: { s0: ${S0}, t0: ${T0}, nx: ${NX}, nt: ${NZ}, step: ${ST}, unit: 0.12, b64: "${Buffer.from(bytes).toString("base64")}" },\n`;
writeFileSync("src/tuileries-map.js", s + "};\n"); console.log(Object.entries(out).map(([k, l]) => k + " " + l.length).join(", "), "foliage cells", order.length, (s.length / 1024).toFixed(0) + " KB");
