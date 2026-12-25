// Behind the Opéra: the two Galeries Lafayette buildings of Boulevard Haussmann and the Uniqlo house of Rue Scribe, which no list of route walls holds.
// - 48 Boulevard Haussmann (corner of Rue de Mogador): a pale block of six rows of windows over a wide ribbed canopy, two storeys set back on top.
//   The game drew it as a tower of red brick 37 m high, straight up from the pavement.
// - 35 Boulevard Haussmann: a rounded corner of grey-yellow stone with arches, the shop's name in white script across it.
// Evidence: street photos of 25 June 2024 and 19 February 2025 (Panoramax), IGN laser survey (front 26.5 m, set-back storeys 36.8 m, canopy 7.6 m).
import { terrain, unflat } from "./data.js";
import { PARTS, partKey } from "./low-blocks.js";
import { RECORDS } from "./fronts/index.js";
import { nameCell } from "./street-front.js";
import * as SF from "./street-front.js";
import { side, inset, flat, P } from "./pr-kit.js";
import { glassQuad } from "./champs-kit.js";

const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3, HOMME = [1487.6, 214.83], NAMES = ["script|Galeries", "script|Lafayette"], FRONT = 26.5, TOP = 36.8;
NAMES.forEach(nameCell); let ring = null;
export function trimLafayette(D) { for (const b of D.bld) { const r = unflat(b.r[0]); if (near(r[0], HOMME)) { ring = r; PARTS.set(partKey(r[0]), FRONT); b.rt = 0; b.rf = 1; } } }

const homme = (bays, shops) => ({ wall: "render", color: "#d3c8b0", trim: "#cbbfa5", ground: 7.6, up: 6, bays, win: [1.2, 1.75], last: [1.2, 1.75], panes: 2, frame: "white", balcony: { "*": "none", 2: "each", 3: "run", 4: "run", 5: "run", 6: "each" }, rail: "plain", ledges: "all", cornice: "thin", shops, sure: 0.8 });
const arcs = (n, w, o = {}) => Array.from({ length: n }, (_, i) => ({ x: [(w * i) / n, (w * (i + 1)) / n], k: "gate", w: 2.1, h: 4.4, arch: true, c: "#1d2226", ...o }));
const maison = (bays, more) => ({ wall: "stone", tone: 0.82, warm: 0.75, ground: 8.4, up: 4, bays, win: [1.45, 2.45], panes: 3, frame: "white", balcony: { 1: "each", 2: "each", 3: "run", 4: "each" }, rail: "scroll", heads: { 1: "arch", 2: "flat" }, surround: true, ledges: "all", channel: true, cornice: "big", sure: 0.7, ...more });
const uniqlo = (bays, more) => ({ wall: "stone", tone: 1.05, warm: 0.6, ground: 9, up: 3, bays, win: [1.35, 2.9], panes: 3, frame: "white", balcony: { 1: "run", 3: "run" }, rail: "scroll", heads: { 1: "flat", 2: "flat" }, surround: true, ledges: "all", channel: true, cornice: "big", sure: 0.65, ...more });
Object.assign(RECORDS, {
  "15102,2811": homme(17, [{ x: [0.6, 58], k: "shop", c: "#33201c", h: 5.4, board: 1.2 }]), "15406,2858": homme(1, [{ x: [0.2, 4], k: "shop", c: "#33201c", h: 5.4, board: 1.2 }]), "15440,2645": homme(12, [{ x: [0.6, 39.7], k: "shop", c: "#33201c", h: 5.4, board: 1.2 }]),
  "15255,3262": maison(4, { shops: arcs(4, 12.5, { k: "gate", w: 2.3, h: 4.2, c: "#241d1b" }) }), "15286,3367": maison(3, { shops: arcs(3, 9.4, { w: 2.3, h: 4.2, c: "#241d1b" }) }), "15143,3164": maison(4, { shops: arcs(4, 13.8, { w: 2.3, h: 4.2, c: "#241d1b" }) }),
  "15013,3138": { wall: "stone", tone: 0.8, warm: 0.7, ground: 5.6, up: 5, bays: 4, win: [1.25, 2.2], panes: 6, frame: "white", balcony: { 2: "run", 5: "run" }, rail: "scroll", ledges: "all", cornice: "big", shops: [{ x: [0.4, 12.3], k: "cafe", c: "#22201e" }], sure: 0.3, note: "behind trees in every photo: storeys counted, the rest is a plain period front" },
  "15272,3770": uniqlo(14, { shops: [...arcs(6, 18, { w: 2.0, h: 5.2 }), ...Array.from({ length: 7 }, (_, i) => ({ x: [18.4 + i * 3.4, 21.8 + i * 3.4], k: "window", w: 2.1, h: 6, y: 0.9 }))], note: "17 Rue Scribe, Uniqlo: name on blade signs only, left out" }),
  "15143,3523": uniqlo(11, { shops: [...Array.from({ length: 4 }, (_, i) => ({ x: [0.6 + i * 3.2, 3.8 + i * 3.2], k: "window", w: 2.0, h: 6, y: 0.9 })), { x: [14.5, 34.6], k: "shop", c: "#24262a", h: 5, board: 0.5 }], sure: 0.5, note: "half behind trees" }),
  "15329,3555": uniqlo(1, { shops: [{ x: [0.5, 2.6], k: "gate", w: 1.7, h: 5.2, arch: true, c: "#1d2226" }], sure: 0.5 }),
});

function word(geo, key, A, B, y, h, d, ink, skew = 0) { // letters fixed to a wall; A is its left end seen from the street
  const S = SF.lettering?.(); if (!S) return; const i = nameCell(key), share = S.wide[i] ?? 0.5, w = (h * 1024 * share) / 64, l = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], n = [-u[1], 0, u[0]], m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
  const V = (x, yy) => [m[0] + u[0] * x + n[0] * d, yy, m[1] + u[1] * x + n[2] * d], cu = ((i % 4) + 0.5) / 4, v1 = 1 - Math.floor(i / 4) / S.rows; geo(m[0], m[1], "frSign").quad(V(-w / 2, y - skew), V(w / 2, y + skew), V(w / 2, y + h + skew), V(-w / 2, y + h - skew), n, [cu - share / 8, cu + share / 8, v1 - 1 / S.rows, v1], ink); }

export function buildLafayette(geo, W) {
  if (!ring) return; const base = Math.min(terrain(1542, 284), terrain(1485, 276), terrain(1545, 246)), path = [ring[6], ring[7], ring[8], ring[9]], pale = [0.66, 0.62, 0.53], dark = [0.2, 0.18, 0.15];
  // the canopy: a slab 4.4 m deep along both streets, its edge of five pale ribs over dark gaps
  const D = 4.4, y0 = base + 6.7, y1 = base + 7.75, c = ring.reduce((s, p) => [s[0] + p[0] / ring.length, s[1] + p[1] / ring.length], [0, 0]), seg = path.slice(1).map((q, i) => { const p = path[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [t[1], -t[0]], s = (p[0] - c[0]) * n[0] + (p[1] - c[1]) * n[1] > 0 ? 1 : -1; return { t, n: [n[0] * s, n[1] * s] }; });
  const out = path.map((p, i) => { const a = seg[Math.max(0, i - 1)].n, b = seg[Math.min(seg.length - 1, i)].n, k = D / (1 + a[0] * b[0] + a[1] * b[1]); return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k]; });
  seg.forEach(({ t, n }, i) => { const p = path[i], q = path[i + 1], P2 = out[i], Q2 = out[i + 1], g = geo((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, P), v = (a, y) => [a[0], y, a[1]], quad = (a, b, d, e, nn, col) => { const flip = (b[0] - a[0]) * ((e[1] - a[1]) * 0) >= 0; g.quad(a, b, d, e, nn, [0, 1, 0, 1], col); g.quad(b, a, e, d, nn, [0, 1, 0, 1], col); };
    quad(v(p, y1), v(q, y1), v(Q2, y1), v(P2, y1), [0, 1, 0], pale.map((x) => x * 0.6)); quad(v(p, y0), v(q, y0), v(Q2, y0), v(P2, y0), [0, -1, 0], dark); const nn = [n[0], 0, n[1]], rows = 10; for (let k = 0; k < rows; k++) { const a = y0 + ((y1 - y0) * k) / rows, b = y0 + ((y1 - y0) * (k + 1)) / rows; quad(v(P2, a), v(Q2, a), v(Q2, b), v(P2, b), nn, k % 2 ? pale : dark.map((x) => x * 0.8)); } });
  for (const [i, ends] of [[0, 1], [2, 1]]) { const p = path[i], q = path[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.round(l / 8), g = i; for (let k = 0; k <= m; k++) { const u = 0.8 + ((l - 1.6) * k) / m, x = p[0] + seg[g].t[0] * u + seg[g].n[0] * 0.5, z = p[1] + seg[g].t[1] * u + seg[g].n[1] * 0.5, b = terrain(x, z) - 0.3; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const t = [-dz, dx], r = 0.42, A = [x + dx * r + t[0] * r, z + dz * r + t[1] * r], B = [x + dx * r - t[0] * r, z + dz * r - t[1] * r], q2 = geo(x, z, P); for (const [a, e] of [[A, B], [B, A]]) q2.quad([a[0], b, a[1]], [e[0], b, e[1]], [e[0], y0, e[1]], [a[0], y0, a[1]], [dx, 0, dz], [0, 1, 0, 1], [0.05, 0.026, 0.02]); } } }
  // two storeys set back 4.6 m, with slim concrete fins before the glass
  const R = inset(ring, ring.map((_, i) => (i > 5 && i < 9 ? 4.6 : 0.02))); R.forEach((_, i) => { const { F, h } = side(geo, R, i, base); if (h < 0.4) return; const w = [0.68, 0.65, 0.57]; F.quad("opStone", [-h, FRONT - 0.2, 0], [h, FRONT - 0.2, 0], [h, TOP, 0], [-h, TOP, 0], [0, 0, 1], w, [0, h / 2, 0, 2.5]); if (i < 6 || i > 8) return;
    for (const y of [28.3, 32.7]) { glassQuad(F, -h + 0.5, h - 0.5, y, y + 2.5, 0.02, [0.04, 0.045, 0.05]); const n = Math.max(2, Math.round((2 * h - 1) / 1.5)); for (let k = 0; k <= n; k++) { const x = -h + 0.5 + ((2 * h - 1) * k) / n; F.box(P, x - 0.09, x + 0.09, y - 0.2, y + 2.8, 0, 0.55, w); } F.box(P, -h, h, y - 0.5, y - 0.2, 0, 0.8, w); F.box(P, -h, h, y + 2.75, y + 3, 0, 0.8, w); } F.box(P, -h, h, TOP - 0.3, TOP + 0.2, 0, 0.35, w); });
  flat(geo, R, base + TOP - 0.05, [0.12, 0.125, 0.13]);
  // the name in two lines of white script across both corners, on a dark shadow
  const S = [1527.26, 332.16], N = [1523.8, 320.14], g1 = terrain(1525, 326); for (const [d, dy, ink] of [[0.5, -0.05, [0.04, 0.04, 0.04]], [0.57, 0, [0.9, 0.9, 0.88]]]) NAMES.forEach((k, i) => { word(geo, k, S, N, g1 + 18.6 - i * 1.75 + dy, 1.7, d, ink, 0.2); word(geo, k, ring[8], ring[7], base + 24.6 - i * 1.15 + dy, 1.15, d + 0.1, ink); });
}
