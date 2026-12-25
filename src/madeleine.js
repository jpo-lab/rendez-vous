// La Madeleine, seen up Rue Royale from the Concorde. The podium and inner walls stay from the OpenStreetMap parts
// (their 36.2 m agrees with the laser survey); columns, entablature, pediments, steps and roof are drawn here.
// Sources and doubts: references/listed-buildings.md.
import { STP, P, SIDES, carved, facing, dim, pale, black, letter } from "./block-kit.js";
import { leafCap } from "./pr-kit.js";
import { person } from "./trinite.js";
import { terrain } from "./data.js";

const O = [1038.75, 710.65], N = [-0.432, 0.9019], grey = [0.44, 0.39, 0.3], bronze = [0.07, 0.085, 0.075], roof = [0.34, 0.42, 0.36];
export const madeleineEdge = (x, z) => { const a = x - O[0], b = z - O[1], u = a * 0.9019 + b * 0.432, v = -a * 0.432 + b * 0.9019; return Math.abs(u) < 26 && v > 9 && v < 20; }; // the map draws a garden wall across the steps
const col = (p) => p.m === 44 && p.ring.length < 14;
export const madeleineDrop = (parts) => (i) => i === 0 || i === 3 || i === 6 || col(parts[i]);
export function buildMadeleine(geo, W, parts) {
  let base = Infinity; for (const p of parts) for (const q of p.ring) base = Math.min(base, terrain(q[0], q[1]));
  const { F, w } = facing(geo, O, base, ...N), A = 4.4, C = 24.2, E = 27.8, zs = -1.6, zn = -101.4, xs = 20.6;
  for (const p of parts.filter(col)) { // 52 fluted Corinthian columns
    let x = 0, z = 0; for (const q of p.ring) { x += q[0] / p.ring.length; z += q[1] / p.ring.length; } const a = x - O[0], b = z - O[1], u = a * 0.9019 + b * 0.432, v = -a * 0.432 + b * 0.9019, r = 0.98;
    F.box(P, u - 1.35, u + 1.35, A, A + 0.35, v - 1.35, v + 1.35, pale, true); F.lathe(P, u, v, [[1.3, A + 0.35], [1.34, A + 0.55], [1.1, A + 0.75], [1.2, A + 0.95], [r, A + 1.1], [r, A + 7], [r * 0.93, A + 12], [r * 0.84, C - 2.2]], grey, 20);
    for (let k = 0; k < 12; k++) { const t = (k * Math.PI) / 6, c = Math.cos(t), s = Math.sin(t), L = (R, d) => [u + c * R - s * d, 0, v + s * R + c * d], q = (R, d, y) => { const m = L(R, d); m[1] = y; return m; }; F.quad(P, q(r + 0.012, 0.09, A + 1.2), q(r + 0.012, -0.09, A + 1.2), q(r * 0.84 + 0.014, -0.08, C - 2.3), q(r * 0.84 + 0.014, 0.08, C - 2.3), [c, 0, s], dim(grey, 0.62)); }
    F.lathe(P, u, v, [[r * 0.84, C - 2.2], [r * 0.95, C - 2.1], [r * 0.86, C - 2], [r * 0.95, C - 1.2], [1.3, C - 0.25]], carved, 16); leafCap(F, u, C - 2.1, C - 0.1, 2.1, v + 0.72, 0.3); F.box(P, u - 1.3, u + 1.3, C - 0.25, C, v - 1.3, v + 1.3, pale, true); }
  F.quad(P, [-xs, C, zs], [xs, C, zs], [xs, C, zn], [-xs, C, zn], [0, -1, 0], dim(pale, 0.5)); // ceiling behind the columns
  const face = (x, z, nx, nz) => { const p = w(x, z), q = w(x + nx, z + nz); return facing(geo, p, base, q[0] - p[0], q[1] - p[1]).F; }, len = (zs - zn) / 2, mid = (zs + zn) / 2;
  const S = face(0, zs, 0, 1), K = face(0, zn, 0, -1); for (const [G, h] of [[S, xs], [K, xs], [face(xs, mid, 1, 0), len], [face(-xs, mid, -1, 0), len]]) { // entablature all round
    G.box("opStone", -h, h, C, C + 1.25, -1.8, 0, STP, true); for (const y of [0.4, 0.82]) G.box(P, -h, h, C + y, C + y + 0.05, 0, 0.06, pale); G.box("opStone", -h, h, C + 1.25, C + 2.45, -0.6, -0.06, STP); G.box(P, -h, h, C + 1.2, C + 1.32, -0.1, 0.12, pale);
    if (G !== S) for (let x = -h + 1.6; x < h - 1; x += 2.86) { G.ball(P, x, C + 1.85, -0.02, 0.32, 0.34, 0.12, carved, 7, 5); for (const s of SIDES) G.ball(P, x + s * 0.75, C + 1.75, -0.04, 0.5, 0.18, 0.1, carved, 7, 4); }
    G.box(P, -h, h, C + 2.45, C + 2.6, -0.3, 0.2, pale); for (let x = -h + 0.25; x < h; x += 0.95) G.box(P, x - 0.2, x + 0.2, C + 2.6, C + 2.95, 0, 0.75, carved); G.box(P, -h - 1.05, h + 1.05, C + 2.95, E, -0.6, 1.1, pale, true); }
  const R = E + 8.4, W1 = xs + 1.05; for (const G of [S, K]) { G.quad("opStone", [-xs, E, -0.5], [xs, E, -0.5], [0, R - 0.5, -0.5], [0, R - 0.5, -0.5], [0, 0, 1], dim(STP, 0.8)); for (const s of SIDES) { G.beam(P, s * W1, E, 0, R, 0.75, -1, 1.1, pale); for (let i = 1; i < 21; i++) { const x = (s * W1 * i) / 21, y = R - (8.4 * i) / 21 - 1; G.box(P, x - 0.2, x + 0.2, y, y + 0.4, -0.5, 0.75, carved); } } }
  // Last Judgement on the south pediment: Christ in the middle, figures shrinking towards the corners. No single figure is copied.
  person(S, 0, E, 0.1, 3.05, 0, pale); for (const s of SIDES) [[1.9, 2.3], [3.3, 2.15], [4.6, 2.2], [5.9, 1.95], [7.2, 1.85], [8.5, 1.6], [9.9, 1.35], [11.4, 1.15], [12.9, 0.95]].forEach(([x, k], i) => person(S, s * x, E, i % 2 ? 0.15 : -0.05, k, -s * 0.35, i % 3 ? pale : dim(pale, 0.85))); for (const s of SIDES) S.tube(P, [[s * 14, E + 0.45, 0, 0.5], [s * 15.6, E + 0.4, 0.1, 0.42], [s * 17.2, E + 0.25, 0.1, 0.22]], pale, 6);
  letter(S, "D·O·M·SVB·INVOC·S·M·MAGDALENAE", 0, C + 1.4, 0.05, 0.95, [0.9, 0.85, 0.75], 1); for (const s of SIDES) for (let x = 9.6; x < 20; x += 2.6) { S.ball(P, s * x, C + 1.85, -0.02, 0.35, 0.34, 0.12, carved, 7, 5); S.ball(P, s * x + 1.2, C + 1.75, -0.04, 0.6, 0.18, 0.1, carved, 7, 4); }
  for (const s of SIDES) F.quad(P, ...(s > 0 ? [[W1, E, zs + 1], [W1, E, zn - 1], [0, R, zn - 1], [0, R, zs + 1]] : [[-W1, E, zn - 1], [-W1, E, zs + 1], [0, R, zs + 1], [0, R, zn - 1]]), [s * 0.36, 0.93, 0], roof);
  // south wall under the portico: bronze doors; long walls: a saint in every bay
  const D = face(0, -13.2, 0, 1); D.box(P, -2.7, 2.7, A, A + 10.6, -0.1, 0.12, bronze); for (const x of [-2.7, 0, 2.7]) D.box(P, x - 0.1, x + 0.1, A, A + 10.6, 0.12, 0.2, dim(bronze, 1.7)); for (const y of [0.2, 2.8, 5.4, 8, 10.5]) D.box(P, -2.7, 2.7, A + y, A + y + 0.14, 0.12, 0.2, dim(bronze, 1.7)); D.box(P, -3.7, 3.7, A + 10.6, A + 11.6, -0.1, 0.6, pale, true); for (const s of SIDES) D.box(P, s * 3.2 - 0.45, s * 3.2 + 0.45, A, A + 10.6, -0.1, 0.35, pale, true);
  for (const s of SIDES) { const G = face(s * 15.45, mid, s, 0), H = face(s * 20.9, mid, s, 0); for (let i = 0; i < 13; i++) { const x = -34.35 + i * 5.725; G.box(P, x - 1, x + 1, A + 3.2, A + 7.4, 0, 0.06, dim(carved, 0.3)); G.box(P, x - 1.2, x + 1.2, A + 7.4, A + 7.65, 0, 0.2, pale); G.box(P, x - 1.2, x + 1.2, A + 2.95, A + 3.2, 0, 0.35, pale); person(G, x, A + 3.2, 0.25, 1.75, 0, [0.2, 0.18, 0.15]); }
    for (let i = 0; i < 17; i++) { const x = -45.8 + i * 5.725; for (const y of [0.15, 0.95]) H.box(P, x - 1.45, x + 1.45, A + y, A + y + 0.07, -0.05, 0.02, black); H.beam(P, x - 1.45, A + 0.18, x + 1.45, A + 1, 0.05, -0.05, 0, black); H.beam(P, x - 1.45, A + 1, x + 1.45, A + 0.18, 0.05, -0.05, 0, black); } }
  for (let i = 0; i < 28; i++) { const lower = i < 13, z = lower ? 12.6 - i * 0.36 : 5.2 - (i - 13) * 0.36, y = ((i + 1) * A) / 28; F.box("opStone", -18.3, 18.3, i ? y - A / 28 - 0.02 : -0.8, y, -0.1, z, i % 2 ? STP : dim(STP, 0.93), true); } // two flights of steps with a landing
  const a = w(-18.3, 12.6), b = w(18.3, 12.6); W.colliders.addSeg(a[0], a[1], b[0], b[1], "b");
}
