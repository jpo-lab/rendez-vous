// The back of the Palais Garnier: the administration building with its two wings and forecourt, the gable of the stage behind it,
// and the arched gate on Place Diaghilev. All in the building's own axes; the back faces -z.
// Heights: street photos of 2024 and 2025 laid square to the walls, checked against IGN's aerial-photo heights. The laser survey is right
// for everything except the stage tower, which carried something about 6 m taller that day. Sheet: references/palais-garnier.md.
import { terrain } from "./data.js";
import { panel, cornice, stoneRail, spray } from "./pr-kit.js";
import { pierce } from "./sacre-coeur.js";
import { dentils, figure, ashlar, pale, stone, carved, shade, lead, iron, glass } from "./garnier.js";

const PI = Math.PI, SIDES = [-1, 1], P = "opPlain", Z = -142.7, X = 27.7; // back wall of the court, half width of the whole block
const old = [0.255, 0.235, 0.19], oldL = [0.315, 0.29, 0.235], black = [0.02, 0.022, 0.024], dk = (t, k) => t.map((v) => v * k); // the gate is more weathered than the building
const local = (x, z) => { const a = x - 1613.65, b = z - 515.5; return [a * 0.9621 - b * 0.2728, a * 0.2728 + b * 0.9621]; };
export const operaBlock = (o) => { let x = 0, z = 0; for (const p of o) { const q = local(...p); x += q[0] / o.length; z += q[1] / o.length; } return Math.abs(x) < 6 && z < -138 && z > -152; }; // the map's house here is drawn below
export const operaForecourt = (x, z) => { const [a, b] = local(x, z); return Math.abs(a) < 21 && b < -141.9 && b > -168; };
export const RING = [[33.7, -136], [X, -136], [X, -141.7], [20.5, -152.7], [15.6, -152.7], [15.5, -156.5], [13.8, -160.1], [12.3, -162.3], [10.6, -164.4]]; // what stops the car, on one side

const TOP = 23.4, LINE = 10.45;
function front(F, h, cols, { low = -3.4, corners = [1, 1], ground = true } = {}) { // one wall of the administration building, y from the main entrance's pavement
  const g = -2.3;
  panel(F, -h, h, low, LINE, 0, cols.flatMap((x) => [...(ground ? [{ x, w: 1.35, y0: 3.3, y1: 6.05, rows: 2 }] : []), { x, w: 1.3, y0: 7.75, y1: 9.55, rows: 1 }]), { t: ashlar, depth: 0.4 });
  panel(F, -h, h, LINE, TOP, 0, cols.flatMap((x) => [{ x, w: 1.3, y0: 11.8, y1: 16.6, rows: 3 }, { x, w: 1.15, y0: 18.95, y1: 20.75, rows: 1 }]), { t: ashlar, depth: 0.4 });
  F.box(P, -h, h, low, -0.5, 0, 0.16, stone); F.box(P, -h, h, 2.55, 2.8, 0, 0.12, pale); for (let y = g + 0.6; y < 2.4; y += 0.55) F.quad(P, [-h, y, 0.17 * (y < -0.5)], [h, y, 0.17 * (y < -0.5)], [h, y + 0.05, 0.17 * (y < -0.5)], [-h, y + 0.05, 0.17 * (y < -0.5)], [0, 0, 1], shade);
  F.box(P, -h, h, 6.95, 7.2, 0, 0.16, pale); F.box(P, -h, h, LINE - 0.25, LINE, 0, 0.18, pale); F.box(P, -h, h, LINE, LINE + 0.22, 0, 0.34, pale);
  for (const x of cols) {
    if (ground) { F.box(P, x - 1.15, x + 1.15, 6.4, 6.62, 0, 0.42, pale); for (const s of SIDES) F.box(P, x + s * 0.92 - 0.12, x + s * 0.92 + 0.12, 5.75, 6.4, 0, 0.3, carved); }
    F.box(P, x - 0.85, x + 0.85, 7.5, 7.75, 0, 0.16, pale); stoneRail(F, x - 0.85, x + 0.85, LINE + 0.24, 1.05, 0.12, { step: 0.24 });
    F.box(P, x - 1.05, x + 1.05, 17.05, 17.3, 0, 0.36, pale); F.box(P, x - 0.9, x + 0.9, 16.8, 17.05, 0, 0.18, carved); F.box(P, x - 0.85, x + 0.85, 18.7, 18.95, 0, 0.16, pale); F.box(P, x - 0.85, x + 0.85, 21.0, 21.18, 0, 0.2, pale);
    F.box(P, x - 0.62, x + 0.62, 22.35, 22.7, 0, 0.03, black); F.box(P, x - 0.75, x + 0.75, 22.25, 22.35, 0, 0.09, pale); } // slots under the cornice
  for (const [k, s] of SIDES.entries()) if (corners[k]) for (let i = 0, y = g; y < TOP - 0.3; i++, y += 0.52) { const w = i % 2 ? 0.95 : 0.62; F.box(P, s > 0 ? h - w : -h, s > 0 ? h : -h + w, y + 0.03, y + 0.49, 0, 0.09, i % 2 ? stone : pale); } // quoins
  cornice(F, -h, h, TOP, 24.6, 0.95, { teeth: 0.46, ret: 0.4 }); F.box(P, -h + 0.2, h - 0.2, 24.6, 25.2, -0.9, -0.35, pale, true);
}

function gable(K, eave, ridge) { // the wall of the stage above the roofs. K: x to the viewer's right, z outwards
  const W = 29.2, slope = (ridge - eave) / W, at = (x) => eave + (W - Math.abs(x)) * slope, l = Math.hypot(1, slope);
  for (let k = 0; k < 24; k++) { const a = -W + (k * W) / 12, b = a + W / 12; K.quad("opStone", [a, eave - 0.01, 0], [b, eave - 0.01, 0], [b, at(b), 0], [a, at(a), 0], [0, 0, 1], ashlar, [a / 4, b / 4, 0, 2]); }
  for (const s of SIDES) {
    K.beam(P, s * 24.6, at(24.6) - 0.1, 0, ridge + 0.1, 1.5, -0.6, 1.2, pale); K.beam(P, s * 24.6, at(24.6) - 0.65, 0, ridge - 0.45, 0.55, 0, 0.7, stone); // sloping cornice, its brackets, the carved band under it
    for (let k = 0; k < 34; k++) { const x = s * (0.5 + k * 0.71), y = at(x); K.box(P, x - 0.16, x + 0.16, y - 0.62, y - 0.12, 0.6, 1.1, pale); }
    K.beam(P, s * 23.6, at(23.6) - 3.35, 0, ridge - 3.15, 0.22, 0, 0.22, pale);
    for (let k = 0; k < 11; k++) { const x = s * (1.6 + k * 2.05), y = at(x) - 1.95; K.ball(P, x, y, 0.08, 0.72, 0.62, 0.34, carved, 9, 5); K.ball(P, x, y, 0.36, 0.3, 0.26, 0.18, pale, 7, 4); K.tube(P, [[x + s * 0.62, y - 0.3, 0.1, 0.2], [x + s * 1.02, y - 0.72, 0.14, 0.3], [x + s * 1.42, y - 0.85, 0.1, 0.2]], stone, 6); for (const d of [-0.42, 0.42]) K.ball(P, x + d, y + 0.42 - s * d * 0.35, 0.1, 0.22, 0.2, 0.14, stone, 6, 4); }
  }
  // the great window: three lights under one curve, three square ones below
  const R = 6.06, cy = 39.64, arc = (x) => cy + Math.sqrt(R * R - x * x), dark = glass;
  K.box(P, -5.4, 5.4, 36.3, 46.3, 0, 0.12, pale);
  for (const c of [-3.25, 0, 3.25]) { const w = 1.2; for (let i = 0; i < 6; i++) { const a = c - w + (i * w) / 3, b = a + w / 3; K.quad("opGlass", [a, 41.6, 0.16], [b, 41.6, 0.16], [b, arc(b), 0.16], [a, arc(a), 0.16], [0, 0, 1], dark); }
    for (const x of [-0.4, 0.4]) K.box(P, c + x - 0.04, c + x + 0.04, 41.6, arc(c + x), 0.16, 0.24, iron); for (const y of [42.9, 44]) K.box(P, c - w, c + w, y - 0.04, y + 0.04, 0.16, 0.24, iron);
    K.quad("opGlass", [c - w, 37, 0.16], [c + w, 37, 0.16], [c + w, 39.3, 0.16], [c - w, 39.3, 0.16], [0, 0, 1], dark); for (const x of [-0.6, 0, 0.6]) K.box(P, c + x - 0.05, c + x + 0.05, 37, 39.3, 0.16, 0.24, iron); }
  for (const x of [-4.85, -1.62, 1.62, 4.85]) { K.box(P, x - 0.38, x + 0.38, 41.4, arc(Math.min(4.5, Math.abs(x))), 0.12, 0.5, pale); for (const d of SIDES) K.box(P, x + d * 0.2 - 0.1, x + d * 0.2 + 0.1, 36.9, 39.4, 0.12, 0.42, pale); K.box(P, x - 0.4, x + 0.4, 39.4, 40.4, 0.12, 0.55, carved); }
  K.box(P, -5.4, 5.4, 41.1, 41.45, 0.1, 0.65, pale); K.box(P, -5.4, 5.4, 36.4, 36.75, 0.1, 0.5, pale);
  const a0 = Math.acos(4.95 / R); K.band(P, 0, cy, R, R + 0.55, 0, 0.45, pale, a0, PI - a0, 20); const B = 9.7, by = 37.85, b0 = Math.acos(7.1 / B); K.band(P, 0, by, B - 0.15, B + 0.25, 0, 0.6, stone, b0, PI - b0, 24); K.band(P, 0, by, B + 0.25, B + 0.6, 0, 1.05, pale, b0, PI - b0, 24);
  for (const s of SIDES) { const x = s * 7.3; K.box(P, x - 1.4, x + 1.4, 43.9, 44.45, 0, 1.15, pale); K.box(P, x - 1.05, x + 1.05, 43.4, 43.9, 0, 0.85, stone); K.tube(P, [[x, 43.4, 0.4, 0.62], [x, 42.2, 0.62, 0.7], [x, 40.9, 0.4, 0.5], [x, 39.9, 0.2, 0.25]], carved, 8); // masks on brackets
    K.ball(P, x, 41.9, 0.85, 0.58, 0.8, 0.42, pale, 9, 7); K.ball(P, x, 41.8, 1.24, 0.12, 0.26, 0.14, stone, 6, 4); for (const d of SIDES) { K.ball(P, x + d * 0.23, 42.05, 1.17, 0.13, 0.09, 0.09, shade, 6, 4); K.ball(P, x + d * 0.62, 42.3, 0.6, 0.3, 0.6, 0.3, carved, 7, 5); } K.ball(P, x, 41.4, 1.18, 0.2, 0.1, 0.08, shade, 6, 4); }
  K.ball(P, 0, 48, 0.7, 0.75, 1.05, 0.5, pale, 9, 7); spray(K, 0, 46.9, 0.55, 5.4, 3.3, carved); K.ball(P, 0, 49.3, 0.7, 0.42, 0.5, 0.36, pale, 8, 6); for (const s of SIDES) K.tube(P, [[s * 0.4, 47.6, 0.6, 0.3], [s * 1.7, 48.2, 0.6, 0.34], [s * 2.7, 49.4, 0.5, 0.12]], carved, 6);
  // band of round medallions with lyres, brackets above it
  for (const s of SIDES) { const m = s * 15.6, L = 8.4, x0 = m - L, x1 = m + L; K.box(P, x0, x1, 40.0, 40.4, 0, 0.75, pale); K.box(P, x0, x1, 39.55, 40.0, 0, 0.25, stone); K.box(P, x0, x1, 35.6, 36, 0, 0.35, pale); for (let x = x0 + 0.5; x < x1; x += 1.62) for (const d of [-0.2, 0.2]) K.box(P, x + d - 0.13, x + d + 0.13, 39.35, 40.0, 0.2, 0.66, pale);
    for (const c of [9.8, 16.3, 22.9]) { const x = s * c; K.disc(P, x, 37.75, 0.05, 0.9, shade, 20); K.band(P, x, 37.75, 0.88, 1.2, 0, 0.3, pale, 0, 2 * PI, 22); K.tube(P, [[x - 0.34, 38.25, 0.12, 0.07], [x - 0.42, 37.75, 0.12, 0.08], [x, 37.25, 0.12, 0.1], [x + 0.42, 37.75, 0.12, 0.08], [x + 0.34, 38.25, 0.12, 0.07]], [0.5, 0.36, 0.14], 5); for (const d of [-0.12, 0, 0.12]) K.box(P, x + d - 0.02, x + d + 0.02, 37.3, 38.15, 0.1, 0.14, [0.5, 0.36, 0.14]); }
    for (const c of [13.05, 19.6]) K.box(P, s * c - 0.8, s * c + 0.8, 36.8, 38.7, 0, 0.1, stone); }
  for (const x of [-8.9, -2.4, 0.9, 4.1]) K.box(P, x - 0.16, x + 0.16, 31.4, 34.2, 0, 0.03, black); K.box(P, -W, W, 34.75, 35, 0, 0.22, pale);
  // corner piers with their obelisks, and the carved crown on the point of the gable
  for (const s of SIDES) { const x = s * 26.7; K.box("opStone", x - 2.2, x + 2.2, 28, eave - 1.2, 0, 0.75, ashlar); for (const y of [36, 40]) K.box(P, x - 2.35, x + 2.35, y, y + 0.35, 0, 0.95, pale); K.ball(P, x, 42.6, 0.75, 0.9, 1.5, 0.3, carved, 9, 6); K.box(P, x - 2.6, x + 2.6, eave - 1.2, eave - 0.6, -2.4, 1.2, stone, true); K.box(P, x - 2.95, x + 2.95, eave - 0.6, eave + 0.1, -2.8, 1.6, pale, true);
    const y = eave + 0.1; K.box(P, x - 1.75, x + 1.75, y, y + 0.9, -2.3, 1.1, stone, true); for (const [k, d] of [[1.45, 0.9], [1.1, 1.35]]) K.box(P, x - k, x + k, y + d, y + d + 0.45, -0.6 - k, -0.6 + k, pale, true); for (const a of SIDES) for (const b of SIDES) K.ball(P, x + a * 0.7, y + 2, -0.6 + b * 0.7, 0.24, 0.24, 0.24, stone, 6, 4);
    obelisk(K, x, -0.6, y + 2.2, y + 8.0, 1.0, 0.42, pale); K.box(P, x - 0.03, x + 0.03, y + 8, y + 10.6, -0.63, -0.57, iron, true); }
  K.box(P, -2.1, 2.1, ridge - 0.2, ridge + 1.6, -1.4, 1.2, pale, true); for (const s of SIDES) K.tube(P, [[s * 2, ridge + 0.3, 0.3, 0.45], [s * 2.3, ridge + 1.5, 0.3, 0.5], [s * 1.5, ridge + 2.6, 0.3, 0.45], [s * 1.7, ridge + 3.7, 0.3, 0.35], [s * 0.9, ridge + 4.9, 0.3, 0.3]], carved, 7);
  K.ball(P, 0, ridge + 2.6, 0, 1.35, 1.7, 0.9, stone, 10, 7); K.ball(P, 0, ridge + 4.4, 0, 0.95, 1.1, 0.7, pale, 9, 6); K.ball(P, 0, ridge + 2.5, 0.9, 0.55, 0.75, 0.3, pale, 8, 6); spray(K, 0, ridge + 4.2, 0.3, 2.6, 1.6, carved);
}
function obelisk(F, x, z, y0, y1, a, b, t) { // four sloping sides and a point
  const p = (r, y, i) => [x + (i === 1 || i === 2 ? r : -r), y, z + (i > 1 ? -r : r)], n = [[0, 0.1, 1], [1, 0.1, 0], [0, 0.1, -1], [-1, 0.1, 0]];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; F.quad(P, p(a, y0, i), p(a, y0, j), p(b, y1 - b * 1.2, j), p(b, y1 - b * 1.2, i), n[i], t); F.quad(P, p(b, y1 - b * 1.2, i), p(b, y1 - b * 1.2, j), [x, y1, z], [x, y1, z], [n[i][0] * 0.7, 0.7, n[i][2] * 0.7], t); }
}

function gate(Q, g) { // the rusticated arch, open in the middle but closed by iron gates. g: the pavement
  const D = 2.3, w = 1.68, y = (v) => g + v, arch = [{ c: 0, w: 2 * w, f: y(0.05), s: y(4.35), back: null }];
  pierce(Q, -4.1, 4.1, g - 0.6, y(7.7), 0, arch, { t: dk(ashlar, 0.58), depth: D, ring: 0.42, out: 0.16, rt: oldL, inner: old, edge: old, n: 16 });
  const back = (F) => pierce(F, -4.1, 4.1, g - 0.6, y(7.7), 0, arch.map((a) => ({ ...a, d: 0.02 })), { t: dk(ashlar, 0.58), depth: 0.02, ring: 0.42, rt: oldL, inner: old, edge: old, n: 12 });
  for (const s of SIDES) { for (let i = 0, v = 0.9; v < 7.3; i++, v += 0.62) Q.box(P, s * 3.25 - (i % 2 ? 0.86 : 0.72), s * 3.25 + (i % 2 ? 0.86 : 0.72), y(v + 0.06), y(v + 0.56), -D - 0.12, i % 2 ? 0.4 : 0.26, i % 2 ? old : oldL, true); // banded piers
    Q.box(P, s * 3.25 - 1, s * 3.25 + 1, g - 0.6, y(0.9), -D - 0.2, 0.5, old, true); Q.box(P, s * 3.25 - 0.3, s * 3.25 + 0.3, y(1.9), y(2.9), 0.4, 0.46, [0.3, 0.28, 0.24]);
    Q.quad(P, [s * 4.1, g - 0.6, 0], [s * 4.1, g - 0.6, -D], [s * 4.1, y(7.7), -D], [s * 4.1, y(7.7), 0], [s, 0, 0], old); Q.ball(P, s * 2.25, y(6.95), 0.05, 0.6, 0.5, 0.18, old, 8, 5); }
  Q.box(P, -0.38, 0.38, y(5.9), y(7.5), 0, 0.55, oldL); Q.ball(P, 0, y(6.8), 0.6, 0.32, 0.45, 0.2, old, 8, 6); // keystone with a mask
  Q.box(P, -4.35, 4.35, y(7.7), y(8.15), -D - 0.2, 0.35, old, true); dentils(Q, -4.3, 4.3, y(8.15), y(8.4), 0, 0.5, 0.42, 0.2, oldL); Q.box(P, -4.35, 4.35, y(8.15), y(8.4), -D - 0.2, 0.2, oldL, true); Q.box(P, -4.75, 4.75, y(8.4), y(8.85), -D - 0.6, 0.85, old, true);
  Q.box(P, -2.35, 2.35, y(8.85), y(11), -D * 0.8, -0.1, oldL, true); Q.box(P, -1.55, 1.55, y(9.35), y(10.45), -0.1, -0.02, [0.24, 0.26, 0.24]); for (const e of [[-1.75, -1.55], [1.55, 1.75]]) Q.box(P, e[0], e[1], y(9.2), y(10.6), -0.1, 0.05, old); for (const v of [9.15, 10.5]) Q.box(P, -1.75, 1.75, y(v), y(v + 0.18), -0.1, 0.06, old); // inscription
  for (let i = 0; i < 5; i++) Q.ball(P, -1.4 + i * 0.7, y(9), 0.02, 0.3, 0.16, 0.12, old, 7, 4);
  Q.box(P, -2.65, 2.65, y(11), y(11.25), -D * 0.85, 0.3, old, true); const r = 3.6, c = y(12.75) - r, a0 = Math.acos(2.6 / r); Q.band(P, 0, c, r - 0.28, r, -D * 0.85, 0.35, old, a0, PI - a0, 18); for (let i = 0; i < 10; i++) { const a = -2.5 + i * 0.5, b = a + 0.5, t = (q) => c + Math.sqrt((r - 0.25) ** 2 - q * q); for (const [z, n] of [[-0.05, 1], [-D * 0.8, -1]]) Q.quad(P, [a, y(11.2), z], [b, y(11.2), z], [b, t(b), z], [a, t(a), z], [0, 0, n], oldL); } // curved pediment
  Q.ball(P, 0, y(11.75), 0, 0.42, 0.42, 0.2, old, 8, 6); for (const s of SIDES) { Q.tube(P, [[s * 0.4, y(11.6), 0, 0.16], [s * 1.1, y(11.75), 0.03, 0.16], [s * 1.8, y(11.45), 0, 0.08]], old, 6);
    Q.box(P, s * 3.45 - 0.75, s * 3.45 + 0.75, y(8.85), y(10.2), -1.7, -0.15, old, true); Q.ball(P, s * 3.45, y(9.55), -0.08, 0.38, 0.52, 0.16, oldL, 8, 6); Q.tube(P, [[s * 4.1, y(8.95), -0.5, 0.3], [s * 4.35, y(9.6), -0.5, 0.26], [s * 4.05, y(10.25), -0.5, 0.2]], old, 6); Q.box(P, s * 3.45 - 0.9, s * 3.45 + 0.9, y(10.2), y(10.42), -1.8, 0, oldL, true);
    Q.ball(P, s * 3.45, y(10.62), -0.9, 0.62, 0.22, 0.62, old, 8, 4); obelisk(Q, s * 3.45, -0.9, y(10.8), y(13.5), 0.52, 0.24, oldL); }
  back.D = D;
  const bars = (F, x0, x1, h, z, step = 0.16) => { const n = Math.round((x1 - x0) / step); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; F.box(P, x - 0.018, x + 0.018, y(0.08), y(h), z - 0.018, z + 0.018, black, true); F.ball(P, x, y(h) + 0.05, z, 0.03, 0.08, 0.03, black, 4, 3); } for (const v of [0.12, 1.3, h - 0.35]) F.box(P, x0, x1, y(v), y(v + 0.07), z - 0.03, z + 0.03, black, true); };
  bars(Q, -w, w, 4.3, -1.1);
  const pillar = (F, x, z, top = 5) => { F.box(P, x - 0.55, x + 0.55, g - 0.6, y(0.7), z - 0.55, z + 0.55, old, true); F.box(P, x - 0.45, x + 0.45, y(0.7), y(top - 0.4), z - 0.45, z + 0.45, oldL, true); F.box(P, x - 0.6, x + 0.6, y(top - 0.4), y(top), z - 0.6, z + 0.6, old, true); };
  const urn = (F, x, z, v) => { F.lathe(P, x, z, [[0.3, y(v)], [0.34, y(v + 0.12)], [0.14, y(v + 0.2)], [0.36, y(v + 0.5)], [0.36, y(v + 0.72)], [0.16, y(v + 0.95)], [0.1, y(v + 1.12)], [0, y(v + 1.25)]], old, 12); };
  for (const s of SIDES) { for (const x of [5.35, 6.75]) { pillar(Q, s * x, -0.7); urn(Q, s * x, -0.7, 5); } Q.box(P, Math.min(s * 5.8, s * 6.3), Math.max(s * 5.8, s * 6.3), g - 0.6, y(4), -0.95, -0.45, old, true); pillar(Q, s * 10.05, -0.7);
    Q.lathe(P, s * 10.05, -0.7, [[0.2, y(5)], [0.1, y(5.3)], [0.06, y(6)], [0.12, y(6.1)]], black, 8); Q.lathe("lantern", s * 10.05, -0.7, [[0.12, y(6.1)], [0.22, y(6.75)]], [1, 1, 1], 6); Q.lathe(P, s * 10.05, -0.7, [[0.27, y(6.75)], [0.15, y(6.95)], [0.04, y(7.2)]], black, 6); bars(Q, Math.min(s * 7.2, s * 9.6), Math.max(s * 7.2, s * 9.6), 4.1, -0.7); }
  return back;
}

export function buildBack(at, base, { zB, eave, ridge }) {
  gable(at(0, zB, 0, -1), eave, ridge);
  const N = (x, z, nx = 0, nz = -1) => at(x, z, nx, nz), F = at(0, 0), g = (x, z) => { const p = F.L(x, 0, z); return terrain(p[0], p[2]) - base; };
  front(N(0, Z), 9.6, [-8, -3.6, 0, 3.6, 8], { corners: [0, 0] });
  { const D = N(0, Z); D.box(P, -1.15, 1.15, -2.2, 1.9, 0, 0.3, [0.09, 0.06, 0.04]); D.box(P, -1.6, 1.6, 1.9, 2.4, 0, 0.9, pale); for (const s of SIDES) D.box(P, s * 1.4 - 0.22, s * 1.4 + 0.22, -2.3, 1.9, 0, 0.4, pale); }
  for (const s of SIDES) {
    front(N(s * 15.05, -152.7), 5.45, [-2.25, 2.25]); front(N(s * 9.6, (Z - 152.7) / 2, -s, 0), 5, [-2.4, 2.4], { corners: s > 0 ? [0, 1] : [1, 0] });
    { const dx = X - 20.5, dz = 11, l = Math.hypot(dx, dz); front(N(s * (X + 20.5) / 2, (-141.7 - 152.7) / 2, (s * dz) / l, -dx / l), l / 2, [-2.9, 0, 2.9]); } front(N(s * X, -138.85, s, 0), 2.85, [0]);
    // north end of the long side front
    { const E = N(s * 30.7, -136); panel(E, -3, 3, -3.4, 24.4, 0, [{ x: 0, w: 1.5, y0: 11.4, y1: 16.6, rows: 3 }, { x: 0, w: 1.4, y0: 2.2, y1: 6.2, rows: 2 }], { t: ashlar, depth: 0.4 }); for (const y of [9.4, 17.4]) E.box(P, -3, 3, y, y + 0.4, 0, 0.4, pale); for (const d of SIDES) E.box("opStone", d * 2.2 - 0.6, d * 2.2 + 0.6, 9.8, 20.8, 0, 0.25, ashlar); cornice(E, -3, 3, 22.6, 24.4, 1, { teeth: 0.5, ret: 0.5 }); E.ball(P, 0, 25.3, -0.2, 0.9, 0.9, 0.4, carved, 8, 6); }
    // posters on both wings: the season's, there in every photo looked at (2024, 2025)
    { const B = N(s * 15.05, -152.7), x = s > 0 ? -2.25 : 2.25; B.box(P, x - 1.72, x + 1.72, 5.4, 21.4, 0.44, 0.5, [0.55, 0.55, 0.53]); B.sign(s > 0 ? "banA" : "banB", x - 1.66, x + 1.66, 5.5, 21.3, 0.52); for (const y of [5.4, 21.3]) B.box(P, x - 1.75, x + 1.75, y, y + 0.1, 0, 0.55, iron); }
    // low hipped roofs of the wings
    const E = [[9.9, -142.7], [9.9, -152.3], [20.3, -152.3], [27.3, -141.6], [27.3, -136.2]].map(([x, z]) => [s * x, 24.9, z]), A = [s * 16.2, 26.9, -146.6], C = [s * 16.2, 26.9, -136.2], q = (a, b, c, d, n) => F.quad(P, a, b, c, d, n, lead);
    q(E[0], E[1], A, A, [-s * 0.3, 0.95, 0]); q(E[1], E[2], A, A, [0, 0.93, -0.35]); q(E[2], E[3], A, A, [s * 0.2, 0.96, -0.15]); q(E[3], E[4], C, A, [s * 0.18, 0.98, 0]); q(E[0], A, C, [s * 9.9, 24.9, -136.2], [-s * 0.3, 0.95, 0]);
  }
  F.quad(P, [-9.9, 24.9, -142.4], [9.9, 24.9, -142.4], [9.9, 26.4, -138], [-9.9, 26.4, -138], [0, 0.95, -0.3], lead); F.quad(P, [-16.2, 26.4, -138], [16.2, 26.4, -138], [16.2, 26.9, -131], [-16.2, 26.9, -131], [0, 1, 0], lead);
  const y0 = g(0, -165), Q = N(0, -164.3), back = gate(Q, y0); back(at(0, -164.3 + back.D, 0, 1));
  // the curved walls from the gate back to the wings
  for (const s of SIDES) { const w = [[10.5, -163.6], [12.3, -162], [13.8, -159.9], [14.9, -157.6], [15.4, -155.4], [15.4, -152.7]]; for (let i = 0; i + 1 < w.length; i++) { const [a, b] = [w[i], w[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, V = N((s * (a[0] + b[0])) / 2, (a[1] + b[1]) / 2, s * nx, nz), v = g(s * a[0], a[1]), h = l / 2 + 0.08;
      V.box("opStone", -h, h, v - 0.6, v + 3.5, -0.4, 0, dk(ashlar, 0.55), true); V.box(P, -h, h, v - 0.6, v + 0.7, -0.45, 0.1, old, true); V.box(P, -h, h, v + 3.5, v + 3.85, -0.6, 0.2, old, true); if (i === 1 || i === 3) V.box(P, -0.45, 0.45, v + 1.5, v + 2.5, 0, 0.06, [0.1, 0.1, 0.09]); } }
}
