// The one-way rule on the whole street map, without a browser: silent on Lelouch's line and on lawful drives, awake on wrong ones.
// Usage: node test/one-way.mjs [number of lawful drives]
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadMap, project, unproject } from "../src/data.js"; import { unpackRoads, buildGraph, computeRoute } from "../src/graph.js"; import { ROUTE } from "../src/route.js"; import { createRules } from "../src/rules.js";
globalThis.window = { RDV_DATA: readFileSync(new URL("../data/paris.json.gz", import.meta.url)).toString("base64") };
const N = +process.argv[2] || 600, D = await loadMap(() => {}), all = unpackRoads(D), nodes = buildGraph(all), route = computeRoute(nodes, ROUTE, project).line, grid = new Map(), C = 40;
for (const r of all) for (let i = 0; i + 1 < r.pts.length; i++) { const [a, b] = [r.pts[i], r.pts[i + 1]], s = { ax: a[0], az: a[1], bx: b[0], bz: b[1], data: r }; for (let u = Math.floor(Math.min(a[0], b[0]) / C); u <= Math.floor(Math.max(a[0], b[0]) / C); u++) for (let v = Math.floor(Math.min(a[1], b[1]) / C); v <= Math.floor(Math.max(a[1], b[1]) / C); v++) { const k = u * 4096 + v; (grid.get(k) || grid.set(k, []).get(k)).push(s); } }
const roads = (x, z) => { const o = new Set(), a = Math.floor(x / C), b = Math.floor(z / C); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const s of grid.get((a + i) * 4096 + b + j) || []) o.add(s); return o; };
const rules = createRules({ route, roads, liftAt: () => 0 });
// drives a line at 12 m/s, `side` metres to its right, and lists the fines; corners are cut as a car would
function drive(pts, side = 0, v = 12) {
  rules.reset(); const p = []; for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 0; d < L; d += 1) p.push([a[0] + ((b[0] - a[0]) * d) / L - ((b[1] - a[1]) / L) * side, a[1] + ((b[1] - a[1]) * d) / L + ((b[0] - a[0]) / L) * side]); }
  const q = p.map((_, i) => { let x = 0, z = 0, n = 0; for (let k = Math.max(0, i - 4); k <= Math.min(p.length - 1, i + 4); k++) { x += p[k][0]; z += p[k][1]; n++; } return [x / n, z / n]; }), fines = [];
  for (let i = 1; i < q.length; i++) { const dx = q[i][0] - q[i - 1][0], dz = q[i][1] - q[i - 1][1], l = Math.hypot(dx, dz); if (l < 1e-6) continue; if (rules.oneWay({ x: q[i][0], z: q[i][1], ph: Math.atan2(dx, -dz), v }, l / v)) fines.push({ at: unproject(...q[i]).map((c) => +c.toFixed(6)).join(","), street: rules.against?.label }); }
  return { fines, metres: q.length };
}
for (const side of [-6, -3, 0, 3, 6]) { const f = drive(route, side); console.log("Lelouch's line,", side, "m to the right:", f.fines.length, "fines", f.fines.slice(0, 3)); assert.equal(f.fines.length, 0); }
let seed = 5; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296), list = [...nodes.values()].filter((n) => n.e.some((e) => e.fwd && !e.road.ped && e.road.lvl >= 0));
let metres = 0, wrong = [], drives = 0;
for (let k = 0; k < N; k++) { // lawful drives of about a kilometre, turning at random, never against a sign
  let n = list[Math.floor(rnd() * list.length)], from = null; const pts = [[n.x, n.z]]; let len = 0;
  while (len < 1000) { const o = n.e.filter((e) => e.fwd && !e.road.ped && e.road.lvl >= 0 && e.to !== from && (!from || (e.to.x - n.x) * (n.x - from.x) + (e.to.z - n.z) * (n.z - from.z) > -0.5 * e.len * Math.hypot(n.x - from.x, n.z - from.z))); if (!o.length) break; const e = o[Math.floor(rnd() * o.length)]; from = n; n = e.to; len += e.len; pts.push([n.x, n.z]); }
  if (len < 200) continue; drives++; const f = drive(pts, [-1.5, 0, 1.5, 3][k % 4]); metres += f.metres; wrong.push(...f.fines);
}
console.log(drives, "lawful drives,", Math.round(metres / 1000), "km:", wrong.length, "false fines", wrong.slice(0, 12));
let caught = 0, tried = 0; const missed = [];
for (const r of all) { // one-way streets driven the wrong way from end to end, away from Lelouch's line
  if (!r.oneway || r.ped || r.lvl < 0 || r.kind === 4) continue; const pts = r.oneway === 1 ? [...r.pts].reverse() : r.pts, L = pts.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0); if (L < 80 || pts.some((p) => route.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 60))) continue;
  tried++; if (drive(pts).fines.length) caught++; else missed.push(r.label + " " + unproject(...pts[1]).map((c) => c.toFixed(5)));
}
console.log("wrong way down", tried, "one-way streets of 80 m and more:", caught, "fined; missed", missed.slice(0, 8));
assert.ok(wrong.length <= metres / 100000, "more than one false fine per 100 km"); assert.ok(caught / tried > 0.9);
