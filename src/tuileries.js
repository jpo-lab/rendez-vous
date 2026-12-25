// Carrousel garden and Jardin des Tuileries, from the arch to Place de la Concorde. Evidence: references/tuileries.md.
// Garden axes: s from the Grand Bassin towards Place de la Concorde, t towards the Seine. Paths, lawns and hedges come from
// OpenStreetMap, trees from the IGN LiDAR heights (src/tuileries-map.js, made by tools/tuileries.mjs).
import * as THREE from "three";
import { terrain } from "./data.js";
import { frame, balustrade, figure } from "./garnier.js";
import { jet } from "./water.js";
import { TUI } from "./tuileries-map.js";
import * as T from "./textures.js";
import { buildLemonnier } from "./lemonnier-draw.js";
import { railingEdge } from "./lemonnier.js";

const PI = Math.PI, SIDES = [-1, 1], C = 0.99693, N = 0.0783, LO = [1896.66, 1666.79];
export const stWorld = (s, t) => { const u = -523.8 - C * s - N * t, v = -18.7 - N * s + C * t; return [LO[0] + u * 0.9322 - v * 0.362, LO[1] + u * 0.362 + v * 0.9322]; };
export const worldSt = (x, z) => { const dx = x - LO[0], dz = z - LO[1], a = dx * 0.9322 + dz * 0.362 + 523.8, b = -dx * 0.362 + dz * 0.9322 + 18.7; return [-a * C - b * N, -a * N + b * C]; };
// Frames use p = -s (towards the Louvre) and t, so that they are not mirrored.
const O = stWorld(0, 0), P1 = stWorld(-1, 0), T1 = stWorld(0, 1);
export const SITE = { O, EX: [P1[0] - O[0], P1[1] - O[1]], EZ: [T1[0] - O[0], T1[1] - O[1]] };
export const ground = (s, t) => terrain(...stWorld(s, t));
const rnd = (a) => { const v = Math.sin(a * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

// ---------- what the city map drew here before ----------
const box = (ring) => { let b = [1e9, -1e9, 1e9, -1e9]; for (const p of ring) { const [s, t] = worldSt(...p); b = [Math.min(b[0], s), Math.max(b[1], s), Math.min(b[2], t), Math.max(b[3], t)]; } return b; };
const near = (p) => Math.abs(p[0] - 1200) < 900 && Math.abs(p[1] - 1300) < 900;
export function parkSurface(ring) { // true: this mapped surface becomes sand
  if (!near(ring[0])) return false; const b = box(ring), c = [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2];
  if (b[0] > -182 && b[1] < -118 && b[2] > -92 && b[3] < 92) return true; // the terrace over the underpass
  return b[0] > -372 && b[1] < 566 && b[2] > -232 && b[3] < 165 && b[1] - b[0] > 28 && ring.length > 30; // the six green areas
}
export function parkOpen(x, z) { // railings and walls of the city map that the garden's own gates and terraces replace
  if (!near([x, z])) return false; if (railingEdge(x, z)) return true; const [s, t] = worldSt(x, z);
  return s > 535 && s < 570 && t > -160 && t < 156 || s > -165 && s < -105 && t > -86 && t < 86 || s > -400 && s < -308 && Math.abs(t) < 62;
}
export function parkBlock(cx, cz) { // statues, kiosks and the two museums, redrawn here or in src/carrousel.js
  if (!near([cx, cz])) return false; const [s, t] = worldSt(cx, cz); return s > -335 && s < 562 && t > -145 && t < 134 && !(s < -150 && Math.abs(t) > 100);
}
export const inGarden = (x, z) => { if (!near([x, z])) return false; const [s, t] = worldSt(x, z); return s > -372 && s < 556 && Math.abs(t) < 160; };

// ---------- materials ----------
function flowerMap() { // four clumps of stems and blossom, side by side
  if (typeof document === "undefined") return null; const c = document.createElement("canvas"); c.width = 1024; c.height = 256; const g = c.getContext("2d"), r = T.rng(7);
  const kinds = [["#e8485a", "#ffd23a", "#fff2df"], ["#9a86bd", "#7f86b4", "#e4dfea"], ["#ef8fb0", "#d5447c", "#fbe3ea"], ["#7d6a9c", "#8f7fb0", "#675a86"]];
  kinds.forEach((k, i) => { const x0 = i * 256; for (let n = 0; n < 230; n++) { const x = x0 + 20 + r() * 216, h = 60 + r() * 170, v = 50 + r() * 60; g.strokeStyle = `rgb(${v * 0.6 | 0},${v | 0},${v * 0.35 | 0})`; g.lineWidth = 2 + r() * 4; g.beginPath(); g.moveTo(x, 256); g.quadraticCurveTo(x + (r() - 0.5) * 30, 256 - h * 0.6, Math.max(x0 + 8, Math.min(x0 + 248, x + (r() - 0.5) * 60)), 256 - h); g.stroke(); }
    for (let n = 0; n < 150; n++) { g.fillStyle = k[Math.floor(r() * 3)]; const x = x0 + 18 + r() * 220, y = 18 + Math.pow(r(), 0.8) * 150, q = 4 + r() * 7; g.beginPath(); g.ellipse(x, y, q, q * (i === 3 ? 2 : 0.8), 0, 0, 7); g.fill(); } });
  const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 4; return m;
}
function materials(M) {
  const K = new THREE.Color(1.25, 1.25, 1.25), leaves = typeof document === "undefined" ? null : T.leaves();
  M.leafCard = new THREE.MeshStandardMaterial({ map: leaves, vertexColors: true, color: new THREE.Color(1.9, 1.9, 1.9), alphaTest: 0.42, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.88 });
  M.sand = M.gravel.clone(); M.sand.roughness = 1; M.sand.roughnessMap = null; M.sand.color = new THREE.Color(1.2, 0.93, 0.66); // the pale ochre sand of the walks (photos view, aut)
  M.lawn = M.grass.clone(); M.lawn.color = new THREE.Color(0.62, 0.95, 0.3); M.lawn.polygonOffset = true; M.lawn.polygonOffsetFactor = -6; M.lawn.polygonOffsetUnits = -40;
  M.canopy = new THREE.MeshStandardMaterial({ vertexColors: true, color: K, roughness: 1 });
  M.bloom = new THREE.MeshStandardMaterial({ map: flowerMap(), vertexColors: true, color: K, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 });
}

// ---------- foliage ----------
const GREENS = [[0.78, 0.86, 0.62], [0.88, 0.94, 0.66], [0.7, 0.82, 0.6], [0.95, 0.92, 0.6]];
function card(g, c, n, size, t, seed, uv = [0, 1, 0, 1]) { // one spray of leaves at c, leaning around the direction n
  let a = [n[2], 0, -n[0]]; const l = Math.hypot(a[0], a[2]); a = l < 0.2 ? [1, 0, 0] : [a[0] / l, 0, a[2] / l]; const w = (rnd(seed) - 0.5) * 1.1, tilt = (rnd(seed + 3) - 0.5) * 0.9;
  const b = [a[1] * n[2] - a[2] * n[1], a[2] * n[0] - a[0] * n[2], a[0] * n[1] - a[1] * n[0]].map((v) => -v), cs = Math.cos(w), sn = Math.sin(w), x = a.map((v, i) => (v * cs + b[i] * sn) * size + n[i] * tilt * size * 0.6), y = a.map((v, i) => (b[i] * cs - v * sn) * size);
  const P = (i, j) => c.map((v, k) => v + x[k] * i + y[k] * j); g.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), [n[0] * 0.8, n[1] * 0.8 + 0.25, n[2] * 0.8], uv, t);
}
function canopy(geo, W) {
  const c = TUI.canopy, bin = atob(c.b64), h = new Float32Array(c.nx * c.nt); for (let i = 0, k = 0; i < bin.length; i++) { const v = bin.charCodeAt(i); if (v) h[k++] = v * c.unit; else k += bin.charCodeAt(++i); }
  const at = (i, j) => (i < 0 || j < 0 || i >= c.nx || j >= c.nt ? 0 : h[j * c.nx + i]), dark = [0.05, 0.085, 0.026], low = [0.012, 0.018, 0.007], inner = (i, j) => at(i - 1, j) && at(i + 1, j) && at(i, j - 1) && at(i, j + 1);
  const V = (i, j) => { const q = stWorld(c.s0 + i * c.step, c.t0 + j * c.step); return { x: q[0], z: q[1], g: terrain(...q), h: at(i, j), w: 0 }; };
  const under = (v) => v.g + Math.min(v.h * 0.55, v.h > 10.5 ? 3.6 : 2.7), top = (v) => v.g + v.h - 0.35;
  for (let j = -1; j < c.nt; j++) for (let i = -1; i < c.nx; i++) { // marching squares: a soft outline, tops at the measured height
    const id = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], on = id.map((q) => at(...q) > 0); if (!on.some(Boolean)) continue;
    const vs = id.map((q) => V(...q)), poly = [], cut = [];
    for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; if (on[k]) poly.push(vs[k]); if (on[k] !== on[m]) { const a = on[k] ? vs[k] : vs[m], b = on[k] ? vs[m] : vs[k], f = 0.36 + 0.24 * rnd(a.x * 3.1 + b.z), e = { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, g: a.g, h: a.h * 0.96, edge: on[k] ? 1 : 2 }; poly.push(e); cut.push(e); } }
    const mx = vs[0].x, mz = vs[0].z, G = geo(mx, mz, "canopy"), L = geo(mx, mz, "leafCard"), seed = i * 7.13 + j * 3.77, tone = GREENS[Math.floor(rnd(Math.floor(i / 5) * 5.1 + Math.floor(j / 5) * 9.7) * 4)], k0 = 0.75 + 0.35 * rnd(seed);
    const t = tone.map((v) => v * k0);
    for (let k = 1; k + 1 < poly.length; k++) { const [a, b, d] = [poly[0], poly[k], poly[k + 1]]; { const p = [b.x - a.x, top(b) - top(a), b.z - a.z], q = [d.x - a.x, top(d) - top(a), d.z - a.z]; let m = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; const l = Math.hypot(...m) || 1; m = m.map((v) => (m[1] < 0 ? -v : v) / l); G.quad([a.x, top(a), a.z], [b.x, top(b), b.z], [d.x, top(d), d.z], [d.x, top(d), d.z], m, [0, 1, 0, 1], dark.map((v) => v * (0.35 + 0.45 * m[1]))); } G.quad([a.x, under(a), a.z], [b.x, under(b), b.z], [d.x, under(d), d.z], [d.x, under(d), d.z], [0, -1, 0], [0, 1, 0, 1], low); }
    if (on.filter(Boolean).length > 2) { const v = vs[0].h ? vs[0] : vs[2], e = 0.5 / c.step, q = (x, y) => at(x, y) || v.h - 1.2, gi = (q(i + 1, j) - q(i - 1, j)) * e, gj = (q(i, j + 1) - q(i, j - 1)) * e, [ox, oz] = [stWorld(gi, gj), stWorld(0, 0)].reduce((p, w) => [p[0] - w[0], p[1] - w[1]]), m = Math.hypot(gi, gj, 1), n = [ox / m, 1 / m, oz / m];
      const rows = Math.min(5, Math.max(1, Math.round(m * 1.15))), ex = stWorld(1, 0), e0 = stWorld(0, 0), ez = stWorld(0, 1);
      for (let k = 0; k < rows; k++) { const di = rows > 1 ? (rnd(seed + 1 + k * 3) - 0.5) * 0.8 : rnd(seed + 1) - 0.5, dj = rows > 1 ? (rnd(seed + 2 + k * 3) - 0.5) * 0.8 : rnd(seed + 2) - 0.5, f = rows > 1 ? (k + 0.5) / rows - 0.5 : 0, gg = (gi * gi + gj * gj) || 1, ai = (di + (gi / Math.sqrt(gg)) * f) * c.step, aj = (dj + (gj / Math.sqrt(gg)) * f) * c.step, up = Math.max(-v.h * 0.4, Math.min(1.2, gi * ai + gj * aj));
        card(L, [v.x + (ex[0] - e0[0]) * ai + (ez[0] - e0[0]) * aj, v.g + v.h - 0.2 + up, v.z + (ex[1] - e0[1]) * ai + (ez[1] - e0[1]) * aj], n, 1.1 + 0.15 * Math.min(2, m - 1), t.map((q) => q * (0.85 + 0.35 / m)), seed + k * 5); }
      if (rnd(seed + 9) < 0.4) card(L, [v.x + rnd(seed + 6), under(v) - 0.1, v.z + rnd(seed + 7)], [0.2, -1, 0.1], 1.1, t.map((q) => q * 0.1), seed + 8); }
    if (cut.length === 2) { const [a, b] = cut, dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, inn = vs.find((_, k) => on[k]); let n = [dz / l, 0, -dx / l]; if ((inn.x - a.x) * n[0] + (inn.z - a.z) * n[2] > 0) n = n.map((v) => -v);
      G.quad([a.x, under(a), a.z], [b.x, under(b), b.z], [b.x, top(b), b.z], [a.x, top(a), a.z], n, [0, 1, 0, 1], low, dark);
      const y0 = Math.min(under(a), under(b)), y1 = Math.max(top(a), top(b)), r = Math.max(1, Math.round((y1 - y0) / 1.15)); // leaves all over the sides
      for (let q = 0; q <= r; q++) { const f = (q + 0.15 + 0.5 * rnd(seed + q)) / (r + 0.6), up = 0.12 + 0.75 * Math.pow(f, 4), y = y0 + (y1 - y0) * f, m = 0.25 + 0.5 * rnd(seed + q * 3.3), shade = 0.5 + 0.55 * f; card(L, [a.x + dx * m + n[0] * 0.12, y, a.z + dz * m + n[2] * 0.12], [n[0] * (1 - up * 0.4), up - 0.15, n[2] * (1 - up * 0.4)], 0.9 + 0.3 * rnd(seed + q * 5), t.map((v) => v * shade), seed + q * 11); } }
  }
  for (let i = 0; i < TUI.trunks.length; i += 2) { const s = TUI.trunks[i] / 10, t = TUI.trunks[i + 1] / 10, [x, z] = stWorld(s, t), H = at(Math.round((s - c.s0) / c.step), Math.round((t - c.t0) / c.step)) || 6, r = Math.min(0.46, 0.07 + H * 0.021), y = terrain(x, z) - 0.15, y1 = y + Math.min(H * 0.6, 4.2) + 0.4, g = geo(x, z, "canopy"), n = 9, tb = [0.1, 0.075, 0.048], tt = [0.045, 0.034, 0.022];
    for (let k = 0; k < n; k++) { const a = (k / n) * 2 * PI, b = ((k + 1) / n) * 2 * PI, m = (a + b) / 2, f = (q, w) => [x + Math.cos(q) * w, z + Math.sin(q) * w], [ax, az] = f(a, r * 1.25), [bx, bz] = f(b, r * 1.25), [dx, dz] = f(b, r * 0.8), [ex, ez] = f(a, r * 0.8); g.quad([ax, y, az], [bx, y, bz], [dx, y1, dz], [ex, y1, ez], [Math.cos(m), 0, Math.sin(m)], [0, 1, 0, 1], tb, tt); }
    W.colliders.addSeg(x, z, x, z, "t", Math.max(0.2, r)); }
}
export function hedge(geo, W, a, b, h, w, seed) { // clipped yew or box: a solid core under a skin of leaves
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.3) return; const n = Math.max(1, Math.ceil(l / 4)), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], e = [-d[1] * w / 2, d[0] * w / 2];
  const A = stWorld(...a), B = stWorld(...b); W.colliders.addSeg(A[0], A[1], B[0], B[1], "wall", w / 2);
  for (let i = 0; i < n; i++) { const p = [a[0] + d[0] * l * i / n, a[1] + d[1] * l * i / n], q = [a[0] + d[0] * l * (i + 1) / n, a[1] + d[1] * l * (i + 1) / n], c = [[p, 1], [q, 1], [q, -1], [p, -1]].map(([o, s]) => { const x = stWorld(o[0] + e[0] * s, o[1] + e[1] * s); return [x[0], terrain(...x), x[1]]; }), g = geo(c[0][0], c[0][2], "canopy"), L = geo(c[0][0], c[0][2], "leafCard"), up = (v, k) => [v[0], v[1] + k, v[2]], dk = [0.02, 0.03, 0.012], lt = [0.04, 0.06, 0.024];
    g.quad(...c.map((v) => up(v, h)), [0, 1, 0], [0, 1, 0, 1], lt); c.forEach((v, k) => { const o = c[(k + 1) % 4], x = o[2] - v[2], z = -(o[0] - v[0]), m = Math.hypot(x, z) || 1, mx = (c[0][0] + c[2][0]) / 2, mz = (c[0][2] + c[2][2]) / 2, s = x * (v[0] - mx) + z * (v[2] - mz) > 0 ? 1 : -1; g.quad(up(v, -0.2), up(o, -0.2), up(o, h), up(v, h), [s * x / m, 0, s * z / m], [0, 1, 0, 1], dk, lt);
      if (k % 2) return; const nx = s * x / m, nz = s * z / m, ln = Math.hypot(o[0] - v[0], o[2] - v[2]), step = 0.5; for (let u = step / 2; u < ln; u += step) for (let y = 0.22; y < h + 0.05; y += 0.5) { const f = u / ln, sd = seed + u * 3.1 + y * 7.7 + i * 1.3 + k; card(L, [v[0] + (o[0] - v[0]) * f + nx * 0.03, v[1] + (o[1] - v[1]) * f + Math.min(y, h - 0.12), v[2] + (o[2] - v[2]) * f + nz * 0.03], [nx, 0.25, nz], 0.42, [0.42, 0.56, 0.36].map((q) => q * (0.55 + 0.5 * y / h) * (0.8 + 0.4 * rnd(sd))), sd); } });
    for (let u = 0.3; u < l / n; u += 0.7) { const sd = seed + u + i * 5; card(L, up([c[0][0] + (c[1][0] - c[0][0]) * u * n / l + (c[3][0] - c[0][0]) * rnd(sd), c[0][1], c[0][2] + (c[1][2] - c[0][2]) * u * n / l + (c[3][2] - c[0][2]) * rnd(sd)], h - 0.06), [0.1, 1, 0.1], 0.42, [0.5, 0.64, 0.4], sd); } }
}

// ---------- ground ----------
const pts = (q) => { const l = []; for (let i = 0; i < q.length; i += 2) l.push([q[i] / 10, q[i + 1] / 10]); return l; };
const mirror = (l) => l.map(([s, t]) => [s, -t]).reverse();
const EXTRA = [ // lawns the map lacks: mirrored from the north side, checked on the aerial photo
  [[-9, 70.5], [-53, 70.5], [-70, 86], [-70, 127], [-28, 127], [-9, 119]], [[-318, -48], [-272, -48], [-272, -43], [-318, -43]], [[-309, -80], [-280, -80], [-280, -51], [-309, -51]]];
export function parkGround(surface, M) { // called with the surface painter of src/world.js
  materials(M); const lawns = [...TUI.lawns.map(pts), ...EXTRA, mirror(pts(TUI.lawns.find((q) => { const c = pts(q); return c.length > 12 && c.every((p) => p[0] < -8 && p[0] > -72 && p[1] < -8); }) || [0, 0]))].filter((l) => l.length > 3);
  for (const l of lawns) surface([l.map((p) => stWorld(...p))], 0.1, "lawn", 5);
  return lawns;
}
function edging(geo, lawns) { // low iron hoops round the lawns (photo view)
  for (const l of lawns) for (let i = 0; i < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 1 || Math.abs(a[0]) > 330) continue; const n = Math.max(1, Math.round(len / 4));
    for (let k = 0; k < n; k++) { const p = stWorld(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n), q = stWorld(a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n), g = geo(p[0], p[1], "lvPlain"), y = terrain(...p), y2 = terrain(...q), t = [0.05, 0.075, 0.06], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / d, nz = -(q[0] - p[0]) / d;
      g.quad([p[0], y + 0.4, p[1]], [q[0], y2 + 0.4, q[1]], [q[0], y2 + 0.44, q[1]], [p[0], y + 0.44, p[1]], [nx, 0.3, nz], [0, 1, 0, 1], t);
      for (const [ox, oz] of [[0.025, 0], [0, 0.025]]) g.quad([p[0] - ox, y - 0.1, p[1] - oz], [p[0] + ox, y - 0.1, p[1] + oz], [p[0] + ox, y + 0.47, p[1] + oz], [p[0] - ox, y + 0.47, p[1] - oz], [oz * 40, 0, ox * 40], [0, 1, 0, 1], t); } }
}
function beds(geo) {
  const inside = (p, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const plant = (l, gap, kind, size) => { const x0 = Math.min(...l.map((p) => p[0])), x1 = Math.max(...l.map((p) => p[0])), y0 = Math.min(...l.map((p) => p[1])), y1 = Math.max(...l.map((p) => p[1])); let n = 0;
    for (let s = x0; s < x1; s += gap[0]) for (let t = y0; t < y1; t += gap[1]) { const sd = s * 3.3 + t * 17.1, p = [s + rnd(sd) * gap[0] * 0.7, t + rnd(sd + 1) * gap[1] * 0.7]; if (!inside(p, l)) continue; const [x, z] = stWorld(...p), y = terrain(x, z), k = kind === 3 ? 3 : Math.floor(rnd(sd + 6) < 0.55 ? rnd(Math.floor(s / 4) + Math.floor(t / 3) * 7.7) * 3 : rnd(sd + 7) * 4), h = size * (0.45 + 0.95 * rnd(sd + 2) * rnd(sd + 8) + 0.25 * rnd(sd + 9)), a = rnd(sd + 4) * PI, c = Math.cos(a) * h * 0.75, q = Math.sin(a) * h * 0.75, v = 0.6 + 0.5 * rnd(sd + 5), g = geo(x, z, "bloom");
      for (const [dx, dz] of [[c, q], [-q, c]]) g.quad([x - dx, y, z - dz], [x + dx, y, z + dz], [x + dx, y + h, z + dz], [x - dx, y + h, z - dz], [0, 1, 0], [k / 4 + 0.004, (k + 1) / 4 - 0.004, 0, 1], [v, v, v]); n++; } return n; };
  for (const q of TUI.beds) plant(pts(q), [0.62, 0.62], 0, 0.8);
  const north = TUI.lawns.map(pts).filter((l) => l.length > 14 && l.every((p) => p[0] > 435 && p[1] < 0)).sort((a, b) => b.length - a.length)[0], south = TUI.hedgeAreas.map(pts).filter((l) => l.every((p) => p[0] > 435 && p[1] > 0)).sort((a, b) => b.length - a.length)[0];
  for (const l of [north, south]) if (l) plant(l, [1.1, 0.8], 3, 0.6); // lavender rows of the two rose gardens (photo conc)
}

// ---------- stone ----------
const pale = [0.5, 0.46, 0.38], wallT = [0.72, 0.68, 0.6], marble = [0.36, 0.34, 0.29], bronze = [0.1, 0.105, 0.085], green = [0.045, 0.085, 0.06], gold = [0.5, 0.33, 0.1];
function walls(geo, W) {
  for (const [area, q] of TUI.walls) { const l = pts(q); if (area || l.length < 2) continue;
    for (let i = 0; i + 1 < l.length; i++) { const a = l[i], b = l[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 0.4 || a[0] > 560 || a[0] < -330) continue; const d = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], n = [-d[1], d[0]], k = Math.max(1, Math.ceil(len / 8));
      for (let j = 0; j < k; j++) { const p = [a[0] + d[0] * len * j / k, a[1] + d[1] * len * j / k], r = [a[0] + d[0] * len * (j + 1) / k, a[1] + d[1] * len * (j + 1) / k], m = [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2], h1 = ground(m[0] + n[0] * 5.5, m[1] + n[1] * 5.5), h0 = ground(m[0] - n[0] * 5.5, m[1] - n[1] * 5.5), side = h1 > h0 ? -1 : 1, rise = Math.abs(h1 - h0);
        const lo = (o) => ground(o[0] + n[0] * side * 5.5, o[1] + n[1] * side * 5.5), hi = (o) => ground(o[0] - n[0] * side * 5.5, o[1] - n[1] * side * 5.5), off = rise > 0.9 ? 2.3 : 0, Q = (o, e, y) => { const [x, z] = stWorld(o[0] + n[0] * side * e, o[1] + n[1] * side * e); return [x, y, z]; };
        const y0 = [p, r].map((o) => (off ? Math.min(lo(o), ground(...o), ground(o[0] + n[0] * side * 2.5, o[1] + n[1] * side * 2.5)) : Math.min(ground(...o), h0, h1)) - 0.4), y1 = [p, r].map((o) => (off ? hi(o) + 0.12 : ground(...o) + 0.55)), nn = (() => { const A = stWorld(0, 0), B = stWorld(n[0] * side, n[1] * side); return [B[0] - A[0], 0, B[1] - A[1]]; })(), back = nn.map((v) => -v), g = geo(...stWorld(...m), "lvStone"), G = geo(...stWorld(...m), "lvPlain"), u = [0, len / k / 4, 0, (y1[0] - y0[0]) / 4];
        g.quad(Q(p, off + 0.3, y0[0]), Q(r, off + 0.3, y0[1]), Q(r, off + 0.3, y1[0 + 1]), Q(p, off + 0.3, y1[0]), nn, u, wallT); if (!off) g.quad(Q(p, -0.3, y0[0]), Q(r, -0.3, y0[1]), Q(r, -0.3, y1[1]), Q(p, -0.3, y1[0]), back, u, wallT);
        const cap = (e0, e1, t) => { G.quad(Q(p, e0, y1[0] + t), Q(r, e0, y1[1] + t), Q(r, e1, y1[1] + t), Q(p, e1, y1[0] + t), [0, 1, 0], [0, 1, 0, 1], pale); for (const [e, w] of [[e0, nn], [e1, back]]) G.quad(Q(p, e, y1[0]), Q(r, e, y1[1]), Q(r, e, y1[1] + t), Q(p, e, y1[0] + t), w, [0, 1, 0, 1], pale); };
        cap(off + 0.4, off - (off ? 0.12 : 0.4), off ? 0.3 : 0.14); if (off) geo(...stWorld(...m), "sand").quad(Q(p, off, y1[0] - 0.05), Q(r, off, y1[1] - 0.05), Q(r, -3.4, y1[1] - 0.05), Q(p, -3.4, y1[0] - 0.05), [0, 1, 0], [0, len / k / 3, 0, 1.9], [1, 1, 1]);
        const A = Q(p, off, 0), B = Q(r, off, 0); W.colliders.addSeg(A[0], A[2], B[0], B[2], "wall", 0.3); } } }
}
const at = (geo, s, t, ns = 0, nt = 1, y = ground(s, t)) => frame(geo, y, {}, -s, t, -ns, nt, { ...SITE, keys: { opStone: "lvStone", opPlain: "lvPlain", opGlass: "lvGlass", opGilt: "gilt" } });
export const gardenFrame = at;
export function horse(F, y, t, k = 1, rear = 1, x0 = 0, z0 = 0, key = "opPlain") { // towards +x; rear: 1 on its hind legs, 0 walking
  const tilt = 0.5 * rear, c = Math.cos(tilt), q = Math.sin(tilt), P = (l) => F.tube(key, l.map(([x, h, z, r]) => [x0 + k * (x * c - h * q), y + k * (1.15 + x * q + h * c), z0 + k * z, k * r]), t, 8);
  P([[-1.1, 0, 0, 0.3], [-0.85, 0.12, 0, 0.46], [-0.2, 0.05, 0, 0.42], [0.45, 0.12, 0, 0.44], [0.8, 0.35, 0, 0.32], [1.05, 0.85, 0, 0.22], [1.2, 1.18, 0, 0.17]]); P([[1.1, 1.25, 0, 0.17], [1.35, 1.12, 0, 0.14], [1.68, 0.86, 0, 0.09]]); // neck and head
  for (const s of SIDES) { F.tube(key, [[-0.95, 0.1, 0.22, 0.25], [-0.75, -0.45, 0.24, 0.13], [-1.0, -0.8, 0.24, 0.075]].map(([x, h, z, r]) => [x0 + k * (x * c - h * q), y + k * (1.15 + x * q + h * c), z0 + s * k * z, k * r]).concat([[x0 + k * (-0.72 - 0.2 * rear), y + 0.05, z0 + s * k * 0.24, k * 0.09]]), t, 6); P([[0.55, 0, s * 0.22, 0.2], [0.95 + s * 0.12, -0.42 + 0.2 * rear, s * 0.24, 0.1], [0.75 + s * 0.2 + 0.2 * rear, -0.95 + 0.3 * rear, s * 0.24, 0.065]]); P([[1.12, 1.36, s * 0.08, 0.05], [1.12, 1.55, s * 0.1, 0.02]]); }
  P([[-1.15, 0.1, 0, 0.1], [-1.5, -0.1, 0, 0.13], [-1.55, -0.75, 0, 0.05]]);
}
const MODERN = /Méditerranée|L'Air|Rivière|Nuit|allongée|Pomone|histoire|Victorieuse|Couchee|Crowd|Foule|Musicienne|Hands/i;
function statues(geo, W) {
  let k = 0; for (const [name, a, b, big] of TUI.art) { const s = a / 10, t = b / 10; if (s > 548 || s < -335 || t < -150 || t > 127 || big && Math.abs(t) < 45 && s > 455 || Math.hypot(s, t) < 16 || /Pégase|bassin|Obélisque/i.test(name)) continue;
    const toC = Math.atan2(-s, -t), F = at(geo, s, t, Math.sin(toC), Math.cos(toC)), mod = s < -140 || MODERN.test(name), tone = mod ? bronze : marble, n = k++, small = s < -140 && Math.abs(t) > 5 && !/Victorieuse|histoire/.test(name), h = small ? 0.35 : 1.7, w = small ? 0.75 : 0.62;
    if (/L'Echiquier|voyelles|Ferry|Perrault|Rousseau|Lion|Tigre|Rhino|Sphinx/i.test(name) || big) { F.box("opStone", -1.1, 1.1, -0.2, 1.5, -0.8, 0.8, pale, true); F.box("opPlain", -1.2, 1.2, 1.5, 1.65, -0.9, 0.9, marble, true); if (/Lion|Tigre|Rhino|Sphinx/i.test(name)) { F.tube("opPlain", [[-0.9, 2.2, 0, 0.3], [-0.3, 2.35, 0, 0.4], [0.5, 2.5, 0, 0.42], [0.95, 2.9, 0, 0.32], [1.25, 2.85, 0, 0.16]], bronze, 9); for (const x of [-0.7, 0.6]) for (const z of SIDES) F.tube("opPlain", [[x, 2.2, z * 0.22, 0.16], [x + 0.12, 1.65, z * 0.24, 0.1]], bronze, 6); } else figure(F, "opPlain", 0, 1.65, 0, 1.25, 0, tone).seated(1, [[-0.3, 0.5, 0.3], [0.35, 0.45, 0.3]]); }
    else { F.box("opStone", -w - 0.12, w + 0.12, -0.3, 0.32, -w - 0.12, w + 0.12, pale, true); if (!small) { F.box("opStone", -w, w, 0.32, h - 0.18, -w, w, wallT, true); F.box("opPlain", -w - 0.1, w + 0.1, h - 0.18, h, -w - 0.1, w + 0.1, marble, true); }
      const f = figure(F, "opPlain", 0, h, 0, small ? 0.95 : 1.2, 0, tone), H = [[[-0.28, 0.95, 0.2], [0.2, 1.62, 0.1]], [[-0.36, 0.8, 0.05], [0.32, 1.1, 0.22]], [[-0.2, 1.25, 0.24], [0.36, 0.78, 0.04]]][n % 3], L = [[[-0.12, 0.48, 0.04], [-0.12, 0.06, 0]], [[0.14, 0.5, 0.14], [0.2, 0.06, 0.06]]];
      if (small && n % 3 === 1) f.seated(1, [[-0.3, 0.4, 0.3], [0.4, 0.3, 0.3]]); else if (n % 2 || mod) f.bare(H, L, 0.03); else f.robed(H); }
    const r = small ? 0.8 : 1; const c = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([x, z]) => F.L(x, 0, z)); c.forEach((p, i) => W.colliders.addSeg(p[0], p[2], c[(i + 1) % 4][0], c[(i + 1) % 4][2], "wall")); }
}
function urns(geo, W) { // great vases on the axis and orange-tree boxes along the ramps (photos sep3, pond, conc)
  for (const s of [-58, -88, 58, 82]) for (const t of [-13.6, 13.6]) { const F = at(geo, s, t); F.box("opStone", -0.65, 0.65, -0.3, 1.15, -0.65, 0.65, wallT, true); F.box("opPlain", -0.75, 0.75, 1.15, 1.3, -0.75, 0.75, marble, true); F.lathe("opPlain", 0, 0, [[0.3, 1.3], [0.16, 1.5], [0.42, 1.7], [0.5, 2], [0.42, 2.5], [0.72, 2.75], [0.7, 2.8]], marble, 16); const c = F.L(0, 0, 0); W.colliders.addSeg(c[0], c[2], c[0], c[2], "wall", 0.7); }
  for (const k of SIDES) for (const [r0, n] of [[31, 11], [44, 13]]) for (let i = 0; i < n; i++) { const s = 480 + i * (r0 < 40 ? 5 : 4.7), f = (s - 482) / 50, t = k * (r0 + Math.sin(Math.max(0, Math.min(1, f)) * PI) * (r0 < 40 ? 0 : 5) - (r0 < 40 ? Math.abs(f - 0.5) * 12 : 0)), F = at(geo, s, t); // [Inferred] boxes stand along both sides of each ramp in the aerial photo
    F.box("opPlain", -0.55, 0.55, 0, 1.05, -0.55, 0.55, green, true); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) F.ball("opPlain", x * 0.52, 1.15, z * 0.52, 0.08, 0.1, 0.08, green, 6, 4); F.tube("opPlain", [[0, 1, 0, 0.06], [0, 2, 0, 0.05]], [0.12, 0.1, 0.08], 5); const [x, z] = stWorld(s, t), y = ground(s, t) + 2.5, L = geo(x, z, "leafCard"); for (let q = 0; q < 14; q++) { const u = rnd(q + s) * 2 - 1, a = rnd(q * 3 + t) * 2 * PI, e = Math.sqrt(1 - u * u), d = [e * Math.cos(a), u, e * Math.sin(a)]; card(L, [x + d[0] * 0.45, y + d[1] * 0.45, z + d[2] * 0.45], d, 0.42, [0.5, 0.62, 0.4].map((v) => v * (0.8 + 0.3 * u)), q + s); } const c = F.L(0, 0, 0); W.colliders.addSeg(c[0], c[2], c[0], c[2], "wall", 0.6); }
}
function chairs(geo) { // the green iron chairs, in small groups round the pools (photos view, pond)
  const put = (s, t, a) => { const F = at(geo, s, t, Math.sin(a), Math.cos(a)), g = [0.11, 0.2, 0.12], q = (p) => F.tube("opPlain", p, g, 4, 0, false); for (const x of SIDES) { q([[x * 0.25, 0, 0.28, 0.014], [x * 0.25, 0.42, 0.24, 0.014], [x * 0.25, 0.62, 0.2, 0.014], [x * 0.25, 0.62, -0.25, 0.014]]); q([[x * 0.25, 0, -0.32, 0.014], [x * 0.25, 0.4, -0.2, 0.014], [x * 0.23, 0.92, -0.42, 0.014]]); }
    F.box("opPlain", -0.25, 0.25, 0.4, 0.42, -0.2, 0.24, g, true); for (let i = 0; i < 4; i++) F.box("opPlain", -0.23, 0.23, 0.52 + i * 0.1, 0.57 + i * 0.1, -0.27 - i * 0.045, -0.25 - i * 0.045, g, true); };
  for (let i = 0; i < 46; i++) { const a = (i / 46) * 2 * PI + rnd(i) * 0.2, r = 22.5 + rnd(i + 5) * 3; if (Math.abs(Math.sin(a) * r) < 6 || Math.abs(Math.cos(a) * r) < 6) continue; put(Math.cos(a) * r, Math.sin(a) * r, Math.atan2(-Math.cos(a), -Math.sin(a)) + (rnd(i + 9) - 0.5)); }
  for (let i = 0; i < 40; i++) { const a = (i / 40) * 2 * PI, r = 36.5 + rnd(i + 2) * 2.5; if (Math.abs(Math.sin(a) * r) < 9) continue; put(417 + Math.cos(a) * r, Math.sin(a) * r, Math.atan2(-Math.cos(a), -Math.sin(a)) + (rnd(i + 7) - 0.5) * 1.2); }
}
function pools(geo) { // jets: a tall one in the octagon, bouquets in the round pools (photos pond, view)
  const J = (s, t, h, w, n) => { const [x, z] = stWorld(s, t), g = geo(x, z, "jet"), y = ground(s, t) + 0.36; for (let i = 0; i < n; i++) { const r = i ? w * (0.5 + 0.5 * rnd(i)) : 0, a = i * 2.4; jet(g, x + r * Math.cos(a), z + r * Math.sin(a), y, y + h * (i ? 0.55 + 0.3 * rnd(i + 3) : 1), 0.12, 0.3 + h * 0.03, rnd(i + s)); } };
  J(417, 0, 9.5, 0.25, 4); for (let k = 0; k < 8; k++) { const a = (k / 8 + 1 / 16) * 2 * PI; const y0 = ground(417, 0), at = (f) => { const r = 29 - 11 * f, [x, z] = stWorld(417 + r * Math.cos(a), r * Math.sin(a)); return [x, y0 + 0.4 + 9 * f * (1 - f), z, 0.05 + 0.13 * f]; };
    for (let i = 0; i < 12; i++) { const p = at(i / 12), q = at((i + 1) / 12), g = geo(p[0], p[2], "jet"), c = [rnd(k), 1, 1], l = Math.hypot(q[0] - p[0], q[2] - p[2]), sx = (q[2] - p[2]) / l, sz = -(q[0] - p[0]) / l, V = [i / 20, (i + 1) / 20]; for (const [ex, ey, ez] of [[0, 1, 0], [sx, 0, sz]]) g.quad([p[0] - ex * p[3], p[1] - ey * p[3], p[2] - ez * p[3]], [p[0] + ex * p[3], p[1] + ey * p[3], p[2] + ez * p[3]], [q[0] + ex * q[3], q[1] + ey * q[3], q[2] + ez * q[3]], [q[0] - ex * q[3], q[1] - ey * q[3], q[2] - ez * q[3]], [0, 1, 0], [0, 1, ...V], c); } } // jets arching in from the rim (photo pond)
  J(0, 0, 5, 1.1, 12); J(-72, -64, 2.6, 0.5, 7); J(-72, 68, 2.6, 0.5, 7);
}
function gate(geo, W) { // Place de la Concorde: two pedestals with winged horses, gilded railings, the middle standing open
  const y = ground(557, -1), T0 = -1.5, F = at(geo, 557, T0, 1, 0, y), q = 15.5; // F: x towards the Seine, z towards the square
  for (const s of SIDES) { const S = at(geo, 555.4, T0 + s * q, 1, 0, y); S.box("opStone", -2.3, 2.3, -0.4, 5.1, -1.6, 1.6, wallT, true); S.box("opPlain", -2.5, 2.5, 0, 0.5, -1.8, 1.8, pale, true); S.box("opPlain", -2.65, 2.65, 5.1, 5.5, -1.95, 1.95, pale, true); S.box("opPlain", -2.1, 2.1, 5.5, 5.85, -0.95, 0.95, marble, true);
    // Fame with her trumpet on the Seine side, Mercury on the other, each riding inwards over a trophy of arms (photos gatew, conc12). [Inferred] the north one mirrors the south one
    const B = at(geo, 555.4, T0 + s * q, -s, 0, y); horse(B, 5.85, marble, 1.35, 1); B.ball("opPlain", 0.35, 6.55, 0, 0.7, 0.75, 0.5, marble, 10, 6); B.tube("opPlain", [[0.1, 5.9, -0.5, 0.2], [0.9, 6.2, 0.1, 0.3], [1.3, 6.0, 0.5, 0.15]], marble, 6);
    figure(B, "opPlain", -0.25, 7.75, 0, 1.15, PI / 2, marble).seated(1, [[-0.2, 0.9, 0.35], [0.3, 0.7, 0.4]]);
    for (const z of SIDES) for (let i = 0; i < 4; i++) B.tube("opPlain", [[0.1, 7.75 - i * 0.12, z * 0.5, 0.13], [-0.9, 8.15 - i * 0.24, z * 0.85, 0.16], [-1.9 + i * 0.2, 8.25 - i * 0.34, z * 1.05, 0.05]], marble, 5);
    if (s > 0) B.tube("opPlain", [[0.1, 9.0, 0.15, 0.03], [0.85, 9.4, 0.3, 0.1]], marble, 6);
    const c = [[-2.3, 1.6], [2.3, 1.6], [2.3, -1.6], [-2.3, -1.6]].map(([a, b]) => S.L(a, 0, b)); c.forEach((p, i) => W.colliders.addSeg(p[0], p[2], c[(i + 1) % 4][0], c[(i + 1) % 4][2], "wall")); }
  const rail = (G, x0, x1, h) => { for (let x = x0 + 0.08; x < x1; x += 0.17) { G.box("opPlain", x - 0.016, x + 0.016, 0.1, h, -0.016, 0.016, green, true); G.box("opGilt", x - 0.022, x + 0.022, h, h + 0.3, -0.012, 0.012, gold, true); }
    for (const y0 of [0.12, 0.42, 1.3, 1.62, h - 0.4, h - 0.08]) G.box("opPlain", x0, x1, y0 - 0.03, y0 + 0.03, -0.035, 0.035, green, true); for (const yy of [0.27, 1.46, h - 0.24]) for (let x = x0 + 0.17; x < x1; x += 0.34) for (const k of SIDES) G.band("opGilt", x, yy, 0.07, 0.12, k * 0.02 - 0.01, k * 0.02 + 0.01, gold, 0, 2 * PI, 8); };
  const post = (G, x, h) => { G.box("opPlain", x - 0.26, x + 0.26, 0, 1, -0.26, 0.26, green, true); G.box("opPlain", x - 0.2, x + 0.2, 1, h - 0.4, -0.2, 0.2, green, true); for (const y0 of [1.1, 1.1 + (h - 1.6) / 2]) for (const k of SIDES) { const y1 = y0 + (h - 1.75) / 2; G.box("opGilt", x - 0.14, x + 0.14, y0, y1, k * 0.21 - 0.012, k * 0.21 + 0.012, gold, true); G.box("opPlain", x - 0.09, x + 0.09, y0 + 0.08, y1 - 0.08, k * 0.225 - 0.012, k * 0.225 + 0.012, green, true); for (let y = y0 + 0.2; y < y1 - 0.1; y += 0.26) G.band("opGilt", x, y, 0.03, 0.075, k * 0.235 - 0.012, k * 0.235 + 0.012, gold, 0, 2 * PI, 8); } G.box("opPlain", x - 0.27, x + 0.27, h - 0.4, h - 0.2, -0.27, 0.27, green, true); G.lathe("opGilt", x, 0, [[0.24, h - 0.2], [0.3, h], [0.12, h + 0.25], [0.2, h + 0.5], [0.02, h + 0.85]], gold, 10); };
  for (const s of SIDES) { rail(F, Math.min(s * 5.2, s * 13), Math.max(s * 5.2, s * 13), 4.1); for (const x of [5, 9, 12.95]) post(F, s * x, x === 5 ? 5.2 : 4.4); const a = F.L(s * 4.9, 0, 0), b = F.L(s * 13.3, 0, 0); W.colliders.addSeg(a[0], a[2], b[0], b[2], "wall", 0.2);
    rail(at(geo, 554.6, T0 + s * 4.7, 0, 1, y), -2.2, 2.2, 4.6); const o = F.L(s * 4.7, 0, -0.2), i = F.L(s * 4.7, 0, -4.6); W.colliders.addSeg(o[0], o[2], i[0], i[2], "wall", 0.15); } // the two leaves, folded back into the garden
}
function kiosks(geo, W) {
  const K = (s, t, w, d, h = 3.1) => { const F = at(geo, s, t); F.box("opPlain", -w / 2, w / 2, -0.1, 0.18, -d / 2, d / 2, pale, true); F.box("opPlain", -w / 2 + 0.15, w / 2 - 0.15, 0.18, 1, -d / 2 + 0.15, d / 2 - 0.15, green, true); F.box("opGlass", -w / 2 + 0.2, w / 2 - 0.2, 1, h - 0.35, -d / 2 + 0.2, d / 2 - 0.2, [0.16, 0.15, 0.12], true); for (let x = -w / 2 + 0.15; x <= w / 2; x += (w - 0.3) / 4) for (const z of SIDES) F.box("opPlain", x - 0.05, x + 0.05, 0.18, h, z * (d / 2 - 0.15) - 0.05, z * (d / 2 - 0.15) + 0.05, green, true);
    F.box("opPlain", -w / 2 - 0.5, w / 2 + 0.5, h - 0.3, h, -d / 2 - 0.5, d / 2 + 0.5, green, true); F.sheet("opPlain", [[0.45, h], [0.05, h + 0.9]].map(([e, y]) => [[-1, 1], [1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => ({ p: [i * w * e, y, j * d * e], n: [i * 0.4, 0.8, j * 0.4] }))), [0.2, 0.23, 0.24]); const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => F.L(i * w / 2, 0, j * d / 2)); c.forEach((p, i) => W.colliders.addSeg(p[0], p[2], c[(i + 1) % 4][0], c[(i + 1) % 4][2], "b")); };
  K(313, 39, 8, 10, 3.4); K(313.5, -40, 8, 14, 3.4); K(99.5, 54, 5, 6); K(99.7, -50.5, 5, 5); K(190, -91, 7, 20, 3.8);
  const F = at(geo, 279, -92); F.lathe("opPlain", 0, 0, [[5.3, 0], [5.3, 0.35], [0, 0.35]], [0.5, 0.16, 0.12], 20, { hard: true }); F.shaft("opPlain", 0, 0, 0.3, 3.5, 0.9, 0.9, [0.8, 0.62, 0.3], 12); F.lathe("opPlain", 0, 0, [[5.8, 3.0], [5.8, 3.6], [5.6, 3.7], [0.3, 5.4], [0, 5.9]], [0.8, 0.74, 0.62], 20, { hard: true }); // the merry-go-round
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * PI, x = Math.cos(a) * 4.1, z = Math.sin(a) * 4.1; F.box("opGilt", x - 0.03, x + 0.03, 0.35, 3.2, z - 0.03, z + 0.03, gold, true); horse(F, 0.5, [0.75, 0.72, 0.66], 0.42, 0.2, x, z); } const c = F.L(0, 0, 0); W.colliders.addSeg(c[0], c[2], c[0], c[2], "b", 5.4);
}
function steps(geo) { // broad low steps from the terrace over the underpass down to the garden
  for (let i = 0; i < 9; i++) { const s = -129.5 + i * 1.45; for (let t = -13; t < 13; t += 6.5) { const [a, b, c, d] = [[s, t], [s + 0.32, t], [s + 0.32, t + 6.5], [s, t + 6.5]].map(([p, q]) => { const w = stWorld(p, q); return [w[0], terrain(...w) + 0.055, w[1]]; }); geo(a[0], a[2], "lvPlain").quad(a, b, c, d, [0, 1, 0], [0, 1, 0, 1], pale); } }
}
export function buildTuileries(geo, W, lawns) {
  buildLemonnier(geo, W); // the underpass below the terrace, its ramps, and the sand above it
  canopy(geo, W); TUI.hedges.forEach(([h, q], i) => { const l = pts(q); if (l[0][0] > 548) return; const ray = l[0][0] < -165 && l[0][0] > -262, w = ray ? 1.5 : h > 16 ? 1.1 : 0.8; for (let k = 0; k + 1 < l.length; k++) hedge(geo, W, l[k], l[k + 1], h / 10, w, i * 31 + k); });
  for (const q of TUI.hedgeAreas) { const l = pts(q); if (l[0][0] > 430) for (let k = 0; k + 1 < l.length; k++) hedge(geo, W, l[k], l[k + 1], 0.75, 0.7, k * 3.1); }
  edging(geo, lawns); beds(geo); walls(geo, W); statues(geo, W); urns(geo, W); chairs(geo); pools(geo); gate(geo, W); kiosks(geo, W); steps(geo);
}
