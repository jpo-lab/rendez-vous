// Bumps in the road from the tunnel start to Avenue Foch: height every half metre on three lines. No browser. Usage: node test/profile.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadMap, terrain, project } from "../src/data.js"; import { tunnelFloor } from "../src/peripherique.js"; import { unpackRoads, buildGraph, computeRoute } from "../src/graph.js"; import { ROUTE } from "../src/route.js";
globalThis.window = { RDV_DATA: readFileSync(new URL("../data/paris.json.gz", import.meta.url)).toString("base64") };
const D = await loadMap(() => {}), r = computeRoute(buildGraph(unpackRoads(D)), ROUTE, project).line, bad = [];
for (const o of [-2.5, 0, 2.5]) { let s = 0, py = null;
  for (let i = 0; i < r.length - 1 && s < 765; i++) { const a = r[i], b = r[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 0; d < L; d += 0.5) {
    const x = a[0] + ((b[0] - a[0]) * d) / L - ((b[1] - a[1]) / L) * o, z = a[1] + ((b[1] - a[1]) * d) / L + ((b[0] - a[0]) / L) * o, y = (s < 414 ? tunnelFloor(x, z) : null) ?? terrain(x, z);
    if (py !== null && Math.abs(y - py) > 0.08) bad.push({ line: o, metres: Math.round(s), x: Math.round(x), z: Math.round(z), from: +py.toFixed(2), to: +y.toFixed(2) }); py = y; s += Math.min(0.5, L - d); } } }
console.log(bad.length ? bad : "smooth: no step above 8 cm per half metre"); assert.equal(bad.length, 0);
