// Outlines to which the map gives a height that the laser survey contradicts, written to src/fronts/lower.json. Run: node tools/heights.mjs
// The map lends kiosks, porches, stair towers and yard sheds the height of the house beside them; drawn like that they are the "pillars" and
// blank towers the author reported on 23 December 2026. Key: first corner in centimetres; value: [height, roof above it], 0 = nothing stands there.
import { readFileSync, writeFileSync } from "fs"; import { gunzipSync } from "zlib"; import { openMNH } from "./mnh.mjs";
const D = JSON.parse(gunzipSync(readFileSync(new URL("../data/paris.json.gz", import.meta.url))).toString()), mn = openMNH(), out = {}, tally = { round: 0, gone: 0, small: 0, guessed: 0, large: 0 };
const un = (f) => { const o = []; let x = 0, z = 0; for (let i = 0; i < f.length; i += 2) { x += f[i]; z += f[i + 1]; o.push([x / 100, z / 100]); } return o; };
const inR = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const area = (r) => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a / 2); };
for (const b of D.bld) {
  if (b.m || b.hf || !b.h) continue; const H = b.h / 10; if (H <= 8) continue; const R = b.r.map(un), o = R[0], a = area(o), alone = !/[xp]/.test(b.f[0]), put = (h, rt = 0) => (out[b.r[0][0] + "," + b.r[0][1]] = [+h.toFixed(1), +rt.toFixed(1)]);
  // Round outlines of 3 to 5 m2, 42 in the city: street photos at four of them (Rue Gluck, Rue Halévy, Place du Louvre, Boulevard des Batignolles) show nothing of the kind
  if (alone && a <= 6 && o.length >= 7) { put(0); tally.round++; continue; }
  const xs = o.map((p) => p[0]), zs = o.map((p) => p[1]), st = a > 400 ? 2 : a > 60 ? 1 : 0.4, v = [];
  for (let x = Math.min(...xs); x <= Math.max(...xs); x += st) for (let z = Math.min(...zs); z <= Math.max(...zs); z += st) if (inR(x, z, o) && !R.slice(1).some((r) => inR(x, z, r))) { const h = mn.at(x, z); if (!Number.isNaN(h)) v.push(h); }
  if (v.length < 4) { if (alone && a < 15 && b.f[0].includes("s")) { put(3); tally.guessed++; } continue; } // no laser here: a free-standing thing this small is a kiosk or a booth [Inference]
  v.sort((p, q) => p - q); const q = (t) => v[Math.min(v.length - 1, Math.floor(t * v.length))], med = q(0.5), p90 = q(0.9);
  if (alone && a < 40 && med < 1.5) { put(0); tally.gone++; } // only pavement, or a tree above it
  else if (alone && a < 15 && b.f[0].includes("s")) { put(3); tally.guessed++; } // a tree above it hides the true height: no house front is this narrow [Inference]
  else if (a < 60 && med < H - 4) { put(Math.max(2.5, med)); tally.small++; }
  else if (a >= 60 && p90 < H - 6) { put(Math.max(2.5, med), p90 - med > 1.2 ? p90 - med : 0); tally.large++; }
}
writeFileSync(new URL("../src/fronts/lower.json", import.meta.url), JSON.stringify(out)); console.log(Object.keys(out).length, "outlines:", tally);
