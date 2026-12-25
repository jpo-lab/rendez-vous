// Checks Lelouch's route against the baked map: prints the streets it follows and its length.
// Usage: node tools/route.mjs
import { readFileSync } from "fs";
import { gunzipSync } from "zlib";
import { fileURLToPath } from "url";
import { project } from "./area.mjs";
import { unpackRoads, buildGraph, computeRoute } from "../src/graph.js";
import { ROUTE } from "../src/route.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const D = JSON.parse(gunzipSync(readFileSync(root + "data/paris.json.gz")).toString("utf8"));
const roads = unpackRoads(D);
const nodes = buildGraph(roads);
const r = computeRoute(nodes, ROUTE, project);
let len = 0; const streets = [];
for (let i = 1; i < r.nodes.length; i++) {
  const a = r.nodes[i - 1], b = r.nodes[i], e = a.e.find((x) => x.to === b);
  const [x, z] = r.line[i], [px, pz] = r.line[i - 1];
  const d = Math.hypot(x - px, z - pz); len += d;
  if (!e) process.exitCode = 1;
  const nm = e ? e.road.label || "(unnamed)" : "!! JUMP " + d.toFixed(0) + " m";
  const last = streets[streets.length - 1];
  if (last && last.n === nm) last.d += d; else streets.push({ n: nm, d, at: len - d, ped: e && e.road.ped, br: e && e.road.lvl > 0 });
}
ROUTE.forEach((w, i) => { const [x, z] = project(w.lat, w.lon), n = r.snapped[i]; const d = Math.hypot(n.x - x, n.z - z); if (d > 60) console.log(`waypoint "${w.n}" snapped ${d.toFixed(0)} m away`); });
for (const l of r.legs) if (!l.ok) { console.log("NO PATH:", l.from, "->", l.to); process.exitCode = 1; }
for (const s of streets) console.log(String(Math.round(s.at)).padStart(6), "m  ", s.n.padEnd(38), Math.round(s.d) + " m", s.ped ? " (pedestrian today)" : "", s.br ? " (bridge)" : "");
console.log("total", (len / 1000).toFixed(2), "km  (film: about 10.6 km)");
