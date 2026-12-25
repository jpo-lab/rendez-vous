// Compare a hand-made landmark with the laser survey. Usage: node tools/lidar-diff.mjs "<name part>" ox oz tiltDeg baseY qmin qmax pmin pmax [step]
// Prints model width and laser width at several heights, along both axes.
import { readFileSync } from "node:fs"; import * as THREE from "three"; import { build } from "esbuild";
import { openMNH } from "./mnh.mjs";
const LV = (process.env.LEVELS || "20,32,42,52,62,72").split(",").map(Number);
const [name, ...n] = process.argv.slice(2), [ox, oz, tilt, base, q0, q1, p0, p1, step = 0.5] = n.map(Number);
const b = await build({ stdin: { contents: "export {buildWorld} from './src/world.js'; export {loadMap,terrain,unflat} from './src/data.js'; export {unpackRoads} from './src/graph.js'", resolveDir: process.cwd() }, format: "esm", bundle: true, write: false, loader: { ".png": "dataurl" }, platform: "node" });
const { buildWorld, loadMap, terrain, unpackRoads, unflat } = await import("data:text/javascript;base64," + Buffer.from(b.outputFiles[0].text).toString("base64"));
globalThis.window = { RDV_DATA: readFileSync("data/paris.json.gz").toString("base64") };
const pen = new Proxy(() => pen, { get: (o, k) => (k === Symbol.toPrimitive ? () => 0 : pen), set: () => true }); globalThis.document ??= { createElement: () => ({ getContext: () => pen }) };
const D = await loadMap(() => {}), roads = unpackRoads(D), scene = new THREE.Scene(), mats = new Proxy({}, { get: (o, k) => (o[k] ??= Object.assign(new THREE.MeshBasicMaterial(), { name: String(k) })) });
const keep = (process.env.BLD || "").split(" ").filter(Boolean).map((s) => s.split(",").map(Number)); // BLD="x,z x,z": keep the map buildings whose first corner is there
D.bld = D.bld.filter((b) => { if (!keep.length) return false; const [x, z] = unflat(b.r[0])[0]; return keep.some((k) => Math.hypot(k[0] - x, k[1] - z) < 0.5); }); D.landmarks = D.landmarks.filter((m) => m.n.normalize("NFC").includes(name)); await buildWorld(scene, D, roads, mats, () => {});
const C = Math.cos(tilt / 57.2958), S = Math.sin(tilt / 57.2958), w = Math.round((q1 - q0) / step) + 1, h = Math.round((p1 - p0) / step) + 1, top = new Float32Array(w * h).fill(-99);
scene.updateMatrixWorld(true); const v = [0, 1, 2].map(() => new THREE.Vector3());
scene.traverse((o) => { if (!o.geometry?.attributes?.position || o.isInstancedMesh) return; const P = o.geometry.attributes.position, I = o.geometry.index, N = I ? I.count : P.count;
  for (let i = 0; i < N; i += 3) { const t = v.map((u, k) => { u.fromBufferAttribute(P, I ? I.getX(i + k) : i + k).applyMatrix4(o.matrixWorld); const x = u.x - ox, z = u.z - oz; return [(C * x - S * z - q0) / step, (S * x + C * z - p0) / step, u.y - base]; });
    const [A, B, E] = t, x0 = Math.max(0, Math.ceil(Math.min(A[0], B[0], E[0]))), x1 = Math.min(w - 1, Math.floor(Math.max(A[0], B[0], E[0]))), y0 = Math.max(0, Math.ceil(Math.min(A[1], B[1], E[1]))), y1 = Math.min(h - 1, Math.floor(Math.max(A[1], B[1], E[1]))); if (x1 < x0 || y1 < y0) continue;
    const d = (B[0] - A[0]) * (E[1] - A[1]) - (E[0] - A[0]) * (B[1] - A[1]); if (Math.abs(d) < 1e-9) continue;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const s = ((x - A[0]) * (E[1] - A[1]) - (E[0] - A[0]) * (y - A[1])) / d, r = ((B[0] - A[0]) * (y - A[1]) - (x - A[0]) * (B[1] - A[1])) / d; if (s < -1e-6 || r < -1e-6 || s + r > 1.000001) continue; const H = A[2] + s * (B[2] - A[2]) + r * (E[2] - A[2]); if (H > top[y * w + x]) top[y * w + x] = H; } } });
const mnh = openMNH(), las = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = q0 + x * step, p = p0 + y * step, X = ox + C * q + S * p, Z = oz - S * q + C * p; las[y * w + x] = mnh.at(X, Z) + terrain(X, Z) - base; }
const span = (g, y, lv) => { let a = -1, z = -1; for (let x = 0; x < w; x++) if (g[y * w + x] > lv) { if (a < 0) a = x; z = x; } return a < 0 ? "   -          " : `${(q0 + a * step).toFixed(1).padStart(6)}${(q0 + z * step).toFixed(1).padStart(6)}  `; };
console.log("west to east extent above a height: model | laser"); const sum = {};
for (let p = Math.ceil(p0 / 4) * 4; p <= p1; p += 4) { const y = Math.round((p - p0) / step); console.log(String(p).padStart(4), LV.map((l) => `>${l}: ${span(top, y, l)}|${span(las, y, l)}`).join(" ")); }
for (const l of [10, 20, 26, 32, 38, 44, 50, 56, 62, 68, 74, 80]) { let a = 0, c = 0; for (let i = 0; i < top.length; i++) { if (top[i] > l) a++; if (las[i] > l) c++; } console.log("area above", l, "model", (a * step * step).toFixed(0), "laser", (c * step * step).toFixed(0), "ratio of widths", Math.sqrt(a / c).toFixed(3)); }
