// Holes and humps in the road, without opening the game (3 seconds): the height along five lines of every street at ground level.
// Fails on a sudden dip or hump of more than 35 cm within 30 m of Lelouch's route, and on any step at the Concorde corner of Quai des Tuileries.
// Usage: node test/holes.mjs [all]   (all: lists the places away from the route too; most are the walls of the périphérique and the low quays)
import { readFileSync } from "node:fs"; import assert from "node:assert/strict";
globalThis.window = globalThis; new Function(readFileSync(new URL("../dist/paris-data.js", import.meta.url), "utf8"))();
const M = await import("../src/data.js"), { unpackRoads, buildGraph, computeRoute } = await import("../src/graph.js"), D = await M.loadMap(() => {});
const y = M.terrain, line = computeRoute(buildGraph(unpackRoads(D)), M.ROUTE, M.project).line, CELL = 40, cells = new Map();
const inside = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [p, q] = r[j]; if (b > z !== q > z && x < ((p - a) * (z - b)) / (q - b) + a) c = !c; } return c; };
for (const p of D.surf.ch) { const r = p.r.map(M.unflat), xs = r[0].map((q) => q[0]), zs = r[0].map((q) => q[1]), e = { r, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
  for (let a = Math.floor(e.x0 / CELL); a <= e.x1 / CELL; a++) for (let c = Math.floor(e.z0 / CELL); c <= e.z1 / CELL; c++) { const k = a + "," + c; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(e); } }
const paved = (x, z) => (cells.get(Math.floor(x / CELL) + "," + Math.floor(z / CELL)) || []).some((e) => x >= e.x0 && x <= e.x1 && z >= e.z0 && z <= e.z1 && inside(e.r[0], x, z) && !e.r.slice(1).some((q) => inside(q, x, z)));
const places = [];
for (const r of D.roads) { if (r.l) continue; const p = M.unflat(r.p);
  for (const o of [-0.8, -0.4, 0, 0.4, 0.8].map((v) => (v * r.w) / 20)) for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], L = Math.hypot(p[i][0] - a, p[i][1] - b); if (L < 0.5) continue; const u = (p[i][0] - a) / L, v = (p[i][1] - b) / L;
    for (let s = 0; s < L; s++) { const x = a + u * s - v * o, z = b + v * s + u * o, d = (y(x - u * 3, z - v * 3) + y(x + u * 3, z + v * 3)) / 2 - y(x, z); if (Math.abs(d) < 0.35 || !paved(x, z) || !paved(x - u * 3, z - v * 3) || !paved(x + u * 3, z + v * 3)) continue;
      const g = places.find((q) => Math.hypot(q.x - x, q.z - z) < 18); if (!g) places.push({ x, z, d, n: D.names[r.n] || "" }); else if (Math.abs(d) > Math.abs(g.d)) Object.assign(g, { x, z, d }); } } }
for (const q of places) q.away = Math.min(...line.map((p) => Math.hypot(p[0] - q.x, p[1] - q.z)));
places.sort((a, b) => a.away - b.away); for (const q of places) if (process.argv[2] === "all" || q.away < 60) console.log(q.d > 0 ? "dip " : "hump", Math.abs(q.d).toFixed(2), "m,", q.away.toFixed(0), "m from the route,", M.unproject(q.x, q.z).map((v) => v.toFixed(5)).join(", "), q.n);
// Known and wanted: the mouth of the tunnel at Porte Dauphine, and the hump where Avenue du Maréchal Fayolle meets it (37 cm)
const known = (q) => q.x < -2600, bad = places.filter((q) => q.away < 30 && !known(q)); let step = 0; for (let x = 716; x < 830; x++) for (let z = 1290; z < 1340; z++) if (paved(x, z) && paved(x + 1, z) && paved(x, z + 1)) step = Math.max(step, Math.abs(y(x + 1, z) - y(x, z)), Math.abs(y(x, z + 1) - y(x, z)));
console.log(places.length, "places in the city; steepest metre at the Concorde corner", step.toFixed(2)); assert.deepEqual(bad.map((q) => M.unproject(q.x, q.z)), []); assert.ok(step < 0.3, "the hole at 48.86413, 2.32034 is back"); console.log("passed");
