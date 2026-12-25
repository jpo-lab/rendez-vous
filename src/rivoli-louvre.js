// The Louvre's front on Rue de Rivoli, from the Pavillon de Marsan (src/carrousel.js) to the end of the Richelieu wing.
// Positions and heights measured on round street photographs, checked against the laser survey: references/rue-de-rivoli.md.
import { terrain } from "./data.js";
import { frame, figure, balustrade } from "./garnier.js";
import { roof, chimney, column } from "./louvre.js";
import { kit, st, xz, NORTH, IRON, PI, UP, UNIT, PAINT, tone, rivoliMaterials } from "./rivoli-kit.js";

const FOOT = -0.9, SIDES = [-1, 1], KEYS = { opStone: "lvStone", opPlain: "lvPlain", opGlass: "lvGlass" }, slate = [0.15, 0.17, 0.2], lead = [0.22, 0.25, 0.28];
const T0 = 620.3, T1 = 1060, FRONT = 16.6; // the stretch drawn here, and how far back its mapped walls lie
export const rivoliLouvreWall = (a, b) => [a, b].every((p) => { const [s, t] = st(...p); return s > T0 && s < T1 && t > 13 && t < FRONT; });
export const rivoliStub = (x, z) => { const [s, t] = st(x, z); return Math.hypot(s - 622.3, t - 15.4) < 1; }; // 80 cm of mapped fence that would stick out of the wall
// The four lanes under the Rohan pavilion, at the court (t 38) and at the street (t 15). The map puts two of them up to 1.7 m beside the
// archways seen in the photographs: this moves the openings a car can use, and the lanes traffic follows, onto the archways as drawn.
const LANES = [[821.3, 821.4], [829.1, 829.3], [837.9, 836.8], [846.8, 844.9]], laneAt = ([c, f], t) => f + ((c - f) * Math.min(1, Math.max(0, (t - 15) / 23)));
export function alignRohan(D) {
  const near = (s, t) => (t > 10 && t < 43 && s > 818 && s < 850 ? LANES.find((l) => Math.abs(laneAt(l, t) - s) < 2.4) : null);
  for (const p of D.passages) { const a = st(p[0] / 100, p[1] / 100), b = st(p[2] / 100, p[3] / 100), l = near(...a); if (!l || near(...b) !== l) continue; const A = xz(laneAt(l, a[1]), a[1]), B = xz(laneAt(l, b[1]), b[1]); [p[0], p[1], p[2], p[3]] = [...A, ...B].map((v) => Math.round(v * 100)); p[4] = 500; }
  for (const r of D.roads) { let x = 0, z = 0, hit = false; const q = []; for (let i = 0; i < r.p.length; i += 2) { x += r.p[i]; z += r.p[i + 1]; const [s, t] = st(x / 100, z / 100), l = near(s, t); if (l && i > 0 && i < r.p.length - 2) { hit = true; q.push(xz(laneAt(l, t), t).map((v) => Math.round(v * 100))); } else q.push([x, z]); }
    if (hit) r.p = q.flatMap(([u, v], i) => (i ? [u - q[i - 1][0], v - q[i - 1][1]] : [u, v])); }
}
// The flat roofs of the palace stop short of the street, where the eaves are lower.
export const rivoliInset = (ring) => ring.map((p) => { const [s, t] = st(...p); return s > T0 && s < T1 && t > 13 && t < 21 ? xz(s, 22.5) : p; });

const mul = (c, k) => c.map((v) => v * k);
function site(geo, left, t, base, stone, k) { // left: the east end, which is on the left seen from the street
  const [x, z] = xz(left, t), K = kit(geo, x, z, NORTH, base, stone, 0.5), F = frame(geo, base, null, x, z, NORTH[0], NORTH[2], { O: [0, 0], EX: [1, 0], EZ: [0, 1], keys: KEYS });
  return { K, F, k, X: (s) => left - s, trim: mul([0.47, 0.405, 0.3], k), carved: mul([0.37, 0.315, 0.23], k), statue: mul([0.56, 0.53, 0.46], 0.35 + 0.65 * k), wall: mul([1, 0.965, 0.88], k) };
}
const level = (a, b) => { let h = 0; for (let i = 0; i <= 6; i++) h += terrain(...xz(a + ((b - a) * i) / 6, 14.6)) / 7; return h + 0.13; };

// ---------- openings ----------
const DARK = [0.05, 0.06, 0.07], BLIND = [0.24, 0.31, 0.31];
export function glazing({ K, F }, c, hw, y0, y1, d, { round = 0, blind = false, bar = [0.075, 0.07, 0.055], step = 1.25 } = {}) { // steel or oak grid behind the wall face; round: height of the springing
  const top = round || y1, g = blind ? BLIND : DARK; F.quad("opGlass", [c - hw, y0, d], [c + hw, y0, d], [c + hw, top, d], [c - hw, top, d], [0, 0, 1], g); if (round) F.disc("opGlass", c, round, d, hw, g, 24);
  const rise = (x) => (round ? round + Math.sqrt(Math.max(0, hw * hw - x * x)) : y1), P = (x, X, y, Y) => K.paint(c + x, c + X, y, Y, d + 0.04, bar); P(-hw, -hw + 0.09, y0, top); P(hw - 0.09, hw, y0, top); P(-0.05, 0.05, y0, rise(0)); if (hw > 1.2) for (const s of SIDES) P(s * hw * 0.5 - 0.03, s * hw * 0.5 + 0.03, y0, rise(hw * 0.5));
  const n = Math.max(2, Math.round((top - y0) / step)); for (let i = 0; i <= n; i++) { const y = y0 + ((top - y0) * i) / n; P(-hw, hw, y - 0.035, y + 0.035); }
}
let made = 0;
export function niche(S, c, r, y0, spring, h, hood) { // half-round recess with a standing figure
  const { K, F } = S, n = 8, m = 3, deep = 0.8, ink = (i) => tone(K.tint, 0.5 + 0.28 * (i / n)), P = (q, a, y) => [c - q * Math.cos(a), y, -deep * q * Math.sin(a)];
  for (let i = 0; i < n; i++) { const a = (i / n) * PI, b = ((i + 1) / n) * PI, e = (a + b) / 2; K.quad(P(r, a, y0), P(r, b, y0), P(r, b, spring), P(r, a, spring), K.dir(Math.cos(e), 0, Math.sin(e)), ink(i));
    for (let j = 0; j < m; j++) { const u = (j / m) * PI / 2, v = ((j + 1) / m) * PI / 2, w = (u + v) / 2, q = r * Math.cos(u), p = r * Math.cos(v), y = spring + r * Math.sin(u), Y = spring + r * Math.sin(v); K.quad(P(q, a, y), P(q, b, y), P(p, b, Y), P(p, a, Y), K.dir(Math.cos(e) * Math.cos(w), -Math.sin(w), Math.sin(e) * Math.cos(w)), tone(ink(i), 0.85)); } }
  K.quad([c - r, y0, 0], [c + r, y0, 0], [c + r, y0, -deep * r], [c - r, y0, -deep * r], UP, tone(K.tint, 0.8)); K.band(c - r - 0.22, c + r + 0.22, y0 - 0.22, 0.22, 0.2);
  if (hood) for (const s of SIDES) K.box(c + s * (r + 0.16) - 0.16, c + s * (r + 0.16) + 0.16, spring - 0.25, spring, 0, 0.14);
  const k = made++ % 5, f = figure(F, "opPlain", c, y0 + 0.28, -0.12, h / 1.8, (k - 2) * 0.16, S.statue); F.box("opPlain", c - 0.42, c + 0.42, y0, y0 + 0.28, -0.5, 0.18, S.statue);
  f.robed([[[-0.26, 1.02, 0.2], [0.1, 1.18, 0.24]], [[-0.34, 0.8, 0.1], [0.2, 1.24, 0.22]], [[-0.1, 1.2, 0.26], [0.3, 0.86, 0.14]], [[-0.16, 1.08, 0.24], [0.36, 1.3, 0.2]], [[-0.3, 0.82, 0.12], [0.14, 1.0, 0.26]]][k]);
}
export function railings({ K }, c, r, foot, top) { // iron gate with gilt points
  for (let x = -r + 0.09; x < r; x += 0.165) { K.paint(c + x - 0.016, c + x + 0.016, foot, top, -0.62, IRON); K.paint(c + x - 0.026, c + x + 0.026, top, top + 0.16, -0.62, [0.62, 0.44, 0.14]); }
  for (const y of [foot + 0.15, 1.3, top - 0.35, top - 0.05]) K.paint(c - r, c + r, y, y + 0.06, -0.6, IRON); for (const x of [-r, -0.05, r - 0.08]) K.paint(c + x, c + x + 0.09, foot, top + 0.1, -0.58, IRON);
}
function gateway(S, c, r, spring, foot, open) { // jambs of a passage; an open one meets the vault built from the courtyard
  const { K } = S, z = 1.2; for (const s of SIDES) K.quad([c + s * r, foot, 0], [c + s * r, foot, -z], [c + s * r, spring, -z], [c + s * r, spring, 0], s < 0 ? K.right : K.left, tone(K.tint, 0.62));
  if (!open) { K.quad([c - r, foot, -z], [c + r, foot, -z], [c + r, spring + r, -z], [c - r, spring + r, -z], K.n, [0.02, 0.019, 0.017], "frGlass", PAINT); railings(S, c, r, foot, 4.7); return; }
  const N = K.n.map((v) => -v), C = tone(K.tint, 0.4), Y = 10.2, w = 2.75, n = 12; for (const s of SIDES) K.quad([c + s * r, foot, -z], [c + s * w, foot, -z], [c + s * w, Y, -z], [c + s * r, Y, -z], N, C); // seen from inside the passage
  for (let i = 0; i < n; i++) { const p = (q) => { const a = PI * (1 - q / n); return [c + r * Math.cos(a), spring + r * Math.sin(a), -z]; }, a = p(i), b = p(i + 1); K.quad(a, b, [b[0], Y, -z], [a[0], Y, -z], N, C); }
}
export function arms({ F, carved, statue }, x, y, z, k) { // shield, crown and trophies in relief
  F.ball("opPlain", x, y, z, 0.62 * k, 0.8 * k, 0.16, statue, 10, 6); F.ball("opPlain", x, y + 0.95 * k, z, 0.42 * k, 0.26 * k, 0.2, carved, 8, 5);
  for (const s of SIDES) { F.tube("opPlain", [[x + s * 0.55 * k, y - 0.75 * k, z, 0.1 * k], [x + s * 0.95 * k, y - 0.2 * k, z, 0.2 * k], [x + s * 0.9 * k, y + 0.5 * k, z, 0.17 * k], [x + s * 0.5 * k, y + 0.9 * k, z, 0.08 * k]], carved, 6); for (const [a, b] of [[1.35, 0.55], [1.4, -0.35]]) F.tube("opPlain", [[x + s * 0.8 * k, y, z, 0.07 * k], [x + s * a * k, y + b * k, z, 0.09 * k]], carved, 5); }
}
export function core({ K }, x0, x1, top, gaps = [], over = 9) { // plain wall behind the front: it throws the shadow, in the city's shared material
  const g = K.G("plaster"), q = (x, X, y, Y) => { if (X - x > 0.05) g.quad(K.at(x, y, -0.7), K.at(X, y, -0.7), K.at(X, Y, -0.7), K.at(x, Y, -0.7), K.n, UNIT, [0.3, 0.3, 0.3]); }; let x = x0;
  for (const [a, b] of gaps) { q(x, a, FOOT, over); x = b; } q(x, x1, FOOT, over); q(x0, x1, over, top);
}
export const cells = (x0, x1, ops) => ops.map((o, i) => ({ ...o, a: i ? (ops[i - 1].c + ops[i - 1].e + o.c - o.e) / 2 : x0, b: i + 1 < ops.length ? (ops[i + 1].c - ops[i + 1].e + o.c + o.e) / 2 : x1 }));

// ---------- the wing of Percier and Fontaine, with the archways of Rohan ----------
const SPRING = 6.6, STR = 9.67, UP0 = 11.15, CORN = 16.9, TOP = 18.6;
function twoRows(S, x0, x1, wins, niches, { r = 1.5, attic = false, hoodW = 0.45 } = {}) {
  const { K, F, trim } = S, low = [...wins.map((w) => ({ ...w, r: w.r ?? r, e: (w.r ?? r) + hoodW, win: true })), ...niches.map((c) => ({ c, r: 0.74, e: 1.05 }))].sort((p, q) => p.c - q.c);
  for (const o of cells(x0, x1, low)) { const { a, b, c } = o, R = o.r, pass = o.pass !== undefined;
    for (const [p, q] of pass || o.door ? [[a, c - R], [c + R, b]] : [[a, b]]) { K.wall(p, q, FOOT, 2.4, { ledge: 2.5, d: 0.14 }); K.box(p, q, 2.4, 2.62, 0, 0.24); for (const [x, N] of [[p, K.left], [q, K.right]]) K.quad([x, FOOT, 0], [x, FOOT, 0.14], [x, 2.4, 0.14], [x, 2.4, 0], N, tone(K.tint, 0.9)); }
    const f = pass || o.door ? FOOT : o.win ? 2.72 : 4.45, sp = o.win ? SPRING : 6.52, opt = { ledge: STR, mode: 2 };
    K.wall(a, c - R, 2.62, sp, opt); K.wall(c + R, b, 2.62, sp, opt); if (f > 2.62) K.wall(c - R, c + R, 2.62, f, opt);
    K.arch(a, b, c, R, sp, STR, { depth: pass ? 1.2 : o.win ? 0.5 : 0, ledge: STR, mode: 2, w: o.win ? hoodW : 0.3, out: o.win ? 0.13 : 0.16, N: o.win ? 18 : 10, inner: 0.66 });
    if (o.win) for (const [p, q] of [[a, c - R], [c + R, b]]) if (q - p > 0.1) K.box(p, q, sp - 0.26, sp, 0, 0.12); // the string the arches spring from
    if (pass) gateway(S, c, R, sp, FOOT, o.pass); else if (o.win) { for (const s of SIDES) K.quad([c + s * R, f, 0], [c + s * R, f, -0.5], [c + s * R, sp, -0.5], [c + s * R, sp, 0], s < 0 ? K.right : K.left, tone(K.tint, 0.72)); glazing(S, c, R, f, 0, -0.46, { round: sp }); if (f > 0) K.box(c - R - 0.1, c + R + 0.1, f - 0.12, f, -0.45, 0.16); }
    else niche(S, c, R, f, sp, 2.45, true);
    if (!pass && !o.door) { const w = o.win ? 0.72 : 0.62; K.paint(c - w, c + w, 0.85, 1.42, 0.146, [0.02, 0.02, 0.022]); for (let x = -w + 0.1; x < w; x += 0.17) K.paint(c + x, c + x + 0.03, 0.85, 1.42, 0.16, IRON); }
    if (o.arms) { K.box(c - 0.55, c + 0.55, sp + R + 0.05, STR + 0.1, 0, 0.3); arms(S, c, STR + 0.1, 0.42, 0.75); }
  }
  K.band(x0, x1, STR, 0.22, 0.12); K.band(x0, x1, STR + 0.22, 0.12, 0.24); K.wall(x0, x1, STR + 0.34, UP0 - 0.3, { ledge: UP0 - 0.3 }); K.band(x0, x1, UP0 - 0.3, 0.14, 0.14); K.band(x0, x1, UP0 - 0.16, 0.16, 0.26);
  const hw = 1.06, y0 = 11.42, y1 = 15.95, high = [...wins.map((w) => ({ c: w.c, e: hw + 0.6, win: true })), ...niches.map((c) => ({ c, e: 0.9 }))].sort((p, q) => p.c - q.c);
  for (const { a, b, c, win } of cells(x0, x1, high)) if (win) {
    K.hole(a, b, UP0, CORN, c - hw, c + hw, y0, y1, { ledge: CORN }); K.reveal(c - hw, c + hw, y0, y1, 0.42); glazing(S, c, hw, y0, y1, -0.4, { blind: attic, step: 1.12 });
    for (const s of SIDES) { K.box(c + s * (hw + 0.17) - 0.17, c + s * (hw + 0.17) + 0.17, y0, y1 + 0.2, 0, 0.12); K.box(c + s * (hw + 0.52) - 0.17, c + s * (hw + 0.52) + 0.17, y0, 15.55, 0, 0.07); K.bracket(c + s * (hw + 0.52), 0.17, CORN, 1.35, 0.42); } K.box(c - hw - 0.34, c + hw + 0.34, y1, y1 + 0.34, 0, 0.12);
  } else { const R = 0.62; K.wall(a, c - R, UP0, 13.65, { ledge: CORN }); K.wall(c + R, b, UP0, 13.65, { ledge: CORN }); K.arch(a, b, c, R, 13.65, CORN, { depth: 0, ledge: CORN, w: 0, N: 10 }); niche(S, c, R, UP0 + 0.1, 13.65, 2.35, false); }
  K.band(x0, x1, CORN, 0.3, 0.12); K.band(x0, x1, CORN + 0.3, 0.12, 0.26); K.wall(x0, x1, CORN + 0.42, TOP, { ledge: TOP }); K.blocks(x0, x1, 17.5, 0.42, 0.3, 0.78, 0.64); K.box(x0, x1, 17.92, 18.14, -0.3, 0.92); K.box(x0, x1, 18.14, TOP, -0.3, 1.1);
}
function slateDormer({ F, K }, c, y) { // lead dormer with a low triangular head
  const w = 1.0, z = -0.75; F.box("opPlain", c - w, c + w, y, y + 1.75, z - 3.2, z, lead); F.quad("opGlass", [c - 0.68, y + 0.25, z + 0.02], [c + 0.68, y + 0.25, z + 0.02], [c + 0.68, y + 1.55, z + 0.02], [c - 0.68, y + 1.55, z + 0.02], [0, 0, 1], DARK);
  for (const x of [-0.72, -0.04, 0.64]) K.paint(c + x, c + x + 0.08, y + 0.25, y + 1.55, z + 0.05, [0.3, 0.29, 0.27]); K.paint(c - 0.7, c + 0.7, y + 1.02, y + 1.08, z + 0.05, [0.3, 0.29, 0.27]); F.box("opPlain", c - w - 0.16, c + w + 0.16, y + 1.75, y + 1.9, z - 3.2, z + 0.2, lead);
  for (const s of SIDES) F.quad("opPlain", [c + s * (w + 0.16), y + 1.9, z + 0.2], [c, y + 2.45, z + 0.2], [c, y + 2.45, z - 3.4], [c + s * (w + 0.16), y + 1.9, z - 3.4], [s * 0.42, 0.9, 0], lead); F.quad("opPlain", [c - w - 0.1, y + 1.9, z + 0.16], [c + w + 0.1, y + 1.9, z + 0.16], [c, y + 2.42, z + 0.16], [c, y + 2.42, z + 0.16], [0, 0, 1], mul(lead, 0.8));
}
function rohanWing(geo, base) {
  const wins = [629.1, 636.75, 644.4, 652.05, 659.7, 667.35, 675, 682.65, 690.3, 697.95, 705.6, 713.3, 721, 728.6, 736.3, 744, 751.6, 759.3, 770, 780.5, 788.4, 796.7, 804.85], cuts = [620.6, 717.15, 748, 810.4], WIDE = 719.7; // the roof is deeper west of WIDE (laser survey); // cream stone, cleaned; the glass door of the arts museum at 770
  for (let i = 0; i < 3; i++) { const [lo, hi] = [cuts[i], cuts[i + 1]], S = site(geo, hi, 15.72, base, [1.03, 0.72, 0], 1), { X, F } = S, here = wins.filter((s) => s > lo && s < hi), gaps = []; for (let j = 0; j + 1 < wins.length; j++) { const m = (wins[j] + wins[j + 1]) / 2; if (m > lo + 0.9 && m < hi - 0.9) gaps.push(m); }
    twoRows(S, 0, hi - lo, here.map((s) => ({ c: X(s), door: s === 770 || s === 667.35 })).reverse(), gaps.map(X).reverse());
    core(S, 0, hi - lo, TOP); const far = hi < WIDE ? [[-6.6, 27.2], [-10.8, 29.4], [-15, 31.2]] : [[-6, 25.6], [-9, 27.4], [-12, 28.6]]; roof(F, hi < WIDE ? X(WIDE) : 0, lo < WIDE && hi > WIDE ? X(WIDE) : hi - lo, [[1.0, TOP], [-0.3, TOP + 0.05], [-1.5, 21.6], [-2.9, 22.1], ...far], slate);
    for (const s of here) slateDormer(S, X(s), TOP + 0.35); gaps.forEach((s, j) => { if ((j + i) % 3 !== 2) chimney(F, X(s), -1.6, 20, 23.6 + (j % 2) * 0.5, 1.25, 1.9); }); }
}
function rohanPavilion(geo, base) { // seven arches; four of them are the ways through to the Carrousel
  const lo = 810.4, hi = 863.9, S = site(geo, hi, 15.86, base, [0.78, 0.62, 0], 0.66), { K, F, X, trim } = S, W = hi - lo, open = [821.4, 829.3, 836.9, 844.8], ss = [813.9, ...open, 852.2, 859.6];
  const wins = ss.map((s) => ({ c: X(s), r: open.includes(s) ? 1.85 : 1.6, pass: open.includes(s), arms: s === 836.9 })).reverse(), gaps = [817.65, 825.35, 848.5, 855.9].map(X).reverse(); twoRows(S, 0, W, wins, gaps, { attic: true, hoodW: 0.4 });
  core(S, 0, W, 23.8, open.map((s) => [X(s) - 2.4, X(s) + 2.4]).reverse()); const dark = tone(K.tint, 0.62), strips = [X(840.95), X(832.95)]; for (const x of strips) { for (const [y, Y] of [[FOOT, STR], [STR + 0.34, CORN], [TOP + 0.1, 22.4]]) { K.wall(x - 0.95, x + 0.95, y, Y, { ledge: Y, mode: 2, d: 0.3, c: dark }); for (const [e, N] of [[x - 0.95, K.left], [x + 0.95, K.right]]) K.quad([e, y, 0], [e, y, 0.3], [e, Y, 0.3], [e, Y, 0], N, dark); } K.box(x - 1.1, x + 1.1, STR, STR + 0.4, 0, 0.5); K.box(x - 1.1, x + 1.1, CORN, 17.4, 0, 0.5); K.box(x - 1.05, x + 1.05, FOOT, 0.8, 0, 0.42); }
  const y0 = 19.25, y1 = 20.95, w = 0.72, AT = 22.3, all = wins.map((o) => ({ c: o.c, e: 1.2 })); K.band(0, W, TOP, 0.3, 0.2); // attic
  for (const { a, b, c } of cells(0, W, all)) { K.hole(a, b, TOP + 0.3, AT, c - w, c + w, y0, y1, { ledge: AT }); K.reveal(c - w, c + w, y0, y1, 0.3); glazing(S, c, w, y0, y1, -0.28, { blind: true, step: 0.85 }); for (const s of SIDES) K.box(c + s * (w + 0.11) - 0.11, c + s * (w + 0.11) + 0.11, y0 - 0.1, y1, 0, 0.09); K.arch(c - 1, c + 1, c, w, y1 - 0.35, y1, { bare: true, depth: 0, w: 0.22, out: 0.12, N: 8 }); }
  for (const c of gaps) arms(S, c, 20.45, 0.08, 1.0);
  K.band(0, W, AT, 0.3, 0.16); K.wall(0, W, AT + 0.3, 24, { ledge: 23.4 }); K.blocks(0, W, 22.85, 0.45, 0.32, 0.72, 0.7); K.box(0, W, 23.3, 23.6, -0.3, 0.9); K.box(0, W, 23.6, 24.0, -0.3, 1.1); balustrade(F, 0, W, 24, 0.1, trim, 0.95, false); for (let i = 0; i <= 7; i++) K.box((i * (W - 1.2)) / 7, (i * (W - 1.2)) / 7 + 1.2, 24, 25.05, -0.25, 0.35);
  for (const [x, N] of [[0, K.left], [W, K.right]]) K.quad([x, 17, 0], [x, 17, -9], [x, 24.9, -9], [x, 24.9, 0], N, tone(K.tint, 0.9)); // its flanks stand above the lower wings
  roof(F, 0, W, [[0, 23.9], [-1.2, 24.6], [-8, 26.6], [-12, 27.7], [-17, 24.4], [-19.2, 20.6]], slate);
}

// ---------- the Richelieu wing, by Lefuel ----------
function richelieu(geo, base, lo, hi, first, count, door) {
  const S = site(geo, hi, 15.95, base, [0.72, 0.6, 0], 0.62), { K, F, X, trim, carved } = S, W = hi - lo, P = 5.78, r = 1.45, sp = 7.5, ENT = 9.72, U = 11.5, C = 16.9, rough = tone(K.tint, 0.72); core(S, 0, W, 18.3);
  const cs = Array.from({ length: count }, (_, i) => X(first + P * (count - 1 - i))), row = cells(0, W, cs.map((c) => ({ c, e: r }))), isDoor = (c) => Math.abs(c - X(door)) < 1;
  for (const { a, b, c } of row) { const D = isDoor(c), f = D ? FOOT : 3.25;
    for (const [p, q] of D ? [[a, c - r - 0.1], [c + r + 0.1, b]] : [[a, b]]) { K.wall(p, q, FOOT, 2.85, { ledge: 2.9, d: 0.16 }); K.box(p, q, 2.85, 3.1, 0, 0.28); }
    K.wall(a, c - r, 3.1, sp, { ledge: ENT }); K.wall(c + r, b, 3.1, sp, { ledge: ENT }); if (!D) { K.wall(c - r, c + r, 3.1, f, { ledge: ENT }); K.paint(c - 0.95, c + 0.95, 1.0, 2.05, 0.166, [0.02, 0.02, 0.022]); for (let x = -0.85; x < 0.95; x += 0.2) K.paint(c + x, c + x + 0.035, 1.0, 2.05, 0.18, IRON); }
    K.arch(a, b, c, r, sp, ENT, { depth: 0.55, ledge: ENT, w: 0.62, out: 0.08, stripes: 0.09, N: 13, inner: 0.62 });
    for (const s of SIDES) K.quad([c + s * r, f, 0], [c + s * r, f, -0.55], [c + s * r, sp, -0.55], [c + s * r, sp, 0], s < 0 ? K.right : K.left, tone(K.tint, 0.66));
    if (D) { K.quad([c - r, f, -0.5], [c + r, f, -0.5], [c + r, 5.6, -0.5], [c - r, 5.6, -0.5], K.n, [0.11, 0.05, 0.028], "frGlass", PAINT); for (const s of SIDES) for (const [y, Y] of [[0.5, 2.0], [2.4, 5.0]]) K.box(c + s * 0.72 - 0.5, c + s * 0.72 + 0.5, y, Y, -0.5, -0.44, [0.14, 0.064, 0.036], "frGlass"); K.box(c - r, c + r, 5.6, 5.85, -0.5, -0.3, [0.11, 0.05, 0.028], "frGlass"); }
    glazing(S, c, r, D ? 5.85 : f, 0, -0.5, { round: sp, bar: [0.13, 0.09, 0.06] }); K.box(c - 0.22, c + 0.22, sp + r - 0.1, ENT, 0, 0.32);
    for (let i = 0; i < 6; i++) { const y = 3.35 + i * 1.03, m = y + 0.27, cut = m > sp ? Math.sqrt(Math.max(0, (r + 0.62) ** 2 - (m - sp) ** 2)) : r; for (const [p, q] of [[a, c - cut], [c + cut, b]]) if (q - p > 0.15) K.box(p, q, y, y + 0.54, 0, 0.1, rough); } // courses of worm-eaten stone
  }
  K.box(0, W, ENT, 10.05, 0, 0.16); K.wall(0, W, 10.05, 10.7, { mode: 0, ledge: 10.7, c: rough }); K.blocks(0, W, 10.45, 0.24, 0.24, 0.3, 0.5); K.box(0, W, 10.69, 10.95, 0, 0.42); K.box(0, W, 10.95, 11.2, 0, 0.55); K.wall(0, W, 11.2, U, { ledge: C });
  const hw = 1.13, y0 = 11.75, y1 = 16.1; row.forEach(({ a, b, c }, i) => { K.hole(a, b, U, C, c - hw, c + hw, y0, y1, { ledge: C }); K.reveal(c - hw, c + hw, y0, y1, 0.42); glazing(S, c, hw, y0, y1, -0.4, { blind: true, step: 1.45, bar: [0.12, 0.09, 0.06] });
    for (const s of SIDES) K.box(c + s * (hw + 0.15) - 0.15, c + s * (hw + 0.15) + 0.15, y0, y1 + 0.3, 0, 0.12); K.box(c - hw - 0.3, c + hw + 0.3, y1, y1 + 0.3, 0, 0.12);
    if (i + 1 < row.length) { const m = b; for (const s of SIDES) { K.box(m + s * 1.05 - 0.2, m + s * 1.05 + 0.2, U, 16.4, 0, 0.16); K.box(m + s * 1.05 - 0.26, m + s * 1.05 + 0.26, 16.4, C, 0, 0.24); K.box(m + s * 0.62 - 0.06, m + s * 0.62 + 0.06, 12.1, 16.2, 0, 0.1); } for (const y of [12.1, 16.08]) K.box(m - 0.56, m + 0.56, y, y + 0.12, 0, 0.1); // carved panel between pilasters
      F.band("opPlain", m, 14.15, 0.3, 0.44, 0, 0.12, trim, 0, 2 * PI, 14); F.ball("opPlain", m, 14.15, 0.03, 0.22, 0.26, 0.12, carved, 7, 5); for (const [y, h] of [[15.2, 0.45], [13.1, 0.45], [12.55, 0.2]]) { F.ball("opPlain", m, y, 0.03, 0.12, h, 0.1, carved, 6, 5); for (const s of SIDES) F.ball("opPlain", m + s * 0.26, y, 0.03, 0.13, h * 0.6, 0.09, carved, 6, 4); } } });
  K.box(0, W, C, 17.25, 0, 0.2); K.wall(0, W, 17.25, 18.0, { mode: 0, ledge: 18, c: rough }); K.blocks(0, W, 17.55, 0.3, 0.26, 0.5, 0.52); K.box(0, W, 17.85, 18.1, -0.3, 0.7); K.box(0, W, 18.1, 18.42, -0.3, 0.9); balustrade(F, 0, W, 18.42, 0.2, trim, 1.05, false);
  for (const c of cs) { K.box(c - 0.9, c + 0.9, 18.42, 19.5, -0.1, 0.42); stoneDormer(S, c, 19.3); } roof(F, 0, W, [[0.6, 18.4], [-0.9, 18.5], [-2.2, 20.6], [-4.4, 23.9], [-6.4, 26.7], [-8, 27.4], [-13, 28.8], [-16, 28.8], [-21, 27.4], [-23.4, 23.9]], slate);
  for (let i = 0; i + 1 < cs.length; i += 3) chimney(F, (cs[i] + cs[i + 1]) / 2, -6.2, 24, 31, 1.5, 2.4);
}
function stoneDormer({ F, K, trim, carved, statue }, c, y) { // round window under a curved head, scrolls at its sides
  const z = -0.75, w = 1.05; F.box("opStone", c - w, c + w, y, y + 2.7, z - 3, z, mul(trim, 2)); F.box("opPlain", c - w - 0.12, c + w + 0.12, y + 2.45, y + 2.75, z - 0.4, z + 0.3, trim); F.band("opPlain", c, y + 2.6, 0.95, 1.38, z - 1.6, z + 0.36, trim, 0, PI, 14); F.disc("opPlain", c, y + 2.6, z + 0.05, 0.98, mul(trim, 0.7), 16); F.ball("opPlain", c, y + 3.15, z + 0.1, 0.42, 0.42, 0.24, carved, 8, 5);
  F.disc("opGlass", c, y + 1.4, z + 0.06, 0.6, DARK, 18); F.band("opPlain", c, y + 1.4, 0.6, 0.84, z, z + 0.24, trim, 0, 2 * PI, 18); for (const s of SIDES) { F.tube("opPlain", [[c + s * 1.15, y + 2.3, z + 0.05, 0.16], [c + s * 1.4, y + 1.2, z + 0.08, 0.2], [c + s * 1.62, y + 0.3, z + 0.08, 0.3]], carved, 6); F.ball("opPlain", c + s * 0.93, y + 2.2, z + 0.12, 0.18, 0.3, 0.16, statue, 6, 5); }
}
function colbertEnd(geo, base) { // the pavilion that closes the wing
  const lo = 1025.5, hi = 1059.7, S = site(geo, hi, 15.62, base, [0.82, 0.55, 0], 0.7), { K, F, X, trim, carved } = S, W = hi - lo, cs = [1053.8, 1048.2, 1042.6, 1037.3, 1032.0].map(X), rough = tone(K.tint, 0.66), row = cells(0, W, cs.map((c) => ({ c, e: 1 }))), sp = 7.15, ENT = 9.7, U = 10.95, S2 = 18.3, C = 21.35; core(S, 0, W, 22.7);
  for (const [i, { a, b, c }] of row.entries()) { const D = i === 2, r = D ? 1.55 : 0.92, f = D ? FOOT : 2.9; for (const [p, q] of D ? [[a, c - r - 0.35], [c + r + 0.35, b]] : [[a, b]]) { K.wall(p, q, FOOT, 2.3, { ledge: 2.4, d: 0.14 }); K.box(p, q, 2.3, 2.52, 0, 0.24); }
    K.wall(a, c - r, 2.3, sp, { ledge: ENT }); K.wall(c + r, b, 2.3, sp, { ledge: ENT }); if (!D) { K.wall(c - r, c + r, 2.3, f, { ledge: ENT }); K.paint(c - 0.8, c + 0.8, 0.95, 1.75, 0.146, [0.02, 0.02, 0.022]); }
    K.arch(a, b, c, r, sp, ENT, { depth: 0.5, ledge: ENT, w: 0.34, out: 0.13, N: 14 }); for (const s of SIDES) { K.quad([c + s * r, f, 0], [c + s * r, f, -0.5], [c + s * r, sp, -0.5], [c + s * r, sp, 0], s < 0 ? K.right : K.left, tone(K.tint, 0.66)); K.box(c + s * (r + 0.17) - 0.17, c + s * (r + 0.17) + 0.17, f, sp, 0, 0.13); }
    if (D) { K.quad([c - r, f, -0.45], [c + r, f, -0.45], [c + r, 5.3, -0.45], [c - r, 5.3, -0.45], K.n, [0.09, 0.04, 0.024], "frGlass", PAINT); for (const s of SIDES) for (const [y, Y] of [[0.5, 2.0], [2.4, 4.8]]) K.box(c + s * 0.75 - 0.52, c + s * 0.75 + 0.52, y, Y, -0.45, -0.39, [0.12, 0.054, 0.032], "frGlass"); K.box(c - r, c + r, 5.3, 5.55, -0.45, -0.25, [0.09, 0.04, 0.024], "frGlass"); }
    glazing(S, c, r, D ? 5.55 : f, 0, -0.45, { round: sp, blind: !D, bar: [0.13, 0.09, 0.06] }); K.arch(c - r - 1, c + r + 1, c, r + 0.4, sp + 0.1, ENT, { bare: true, depth: 0, w: 0.2, out: 0.36, N: 14 }); K.box(c - 0.2, c + 0.2, sp + r - 0.05, sp + r + 0.75, 0, 0.42);
    const hw = 0.92, y0 = 11.45, y1 = 15.6; K.hole(a, b, U, S2, c - hw, c + hw, y0, y1, { ledge: S2 }); K.reveal(c - hw, c + hw, y0, y1, 0.42); glazing(S, c, hw, y0, y1, -0.4, { blind: i !== 2, step: 1.4, bar: [0.12, 0.09, 0.06] }); for (const s of SIDES) { K.box(c + s * (hw + 0.17) - 0.17, c + s * (hw + 0.17) + 0.17, y0, y1 + 0.3, 0, 0.13); K.bracket(c + s * (hw + 0.45), 0.13, 16.35, 0.95, 0.42); }
    K.box(c - hw - 0.35, c + hw + 0.35, y1, y1 + 0.35, 0, 0.13); K.box(c - hw - 0.75, c + hw + 0.75, 16.35, 16.58, 0, 0.55); for (const s of SIDES) F.beam("opPlain", c + s * (hw + 0.72), 16.58, c, 17.4, 0.24, 0, 0.55, trim); F.quad("opPlain", [c - hw - 0.6, 16.58, 0.1], [c + hw + 0.6, 16.58, 0.1], [c, 17.45, 0.1], [c, 17.45, 0.1], [0, 0, 1], carved);
    const h0 = 19.0, h1 = 20.5, h = 0.56; K.hole(a, b, S2 + 0.3, C, c - h, c + h, h0, h1, { ledge: C }); K.reveal(c - h, c + h, h0, h1, 0.3); glazing(S, c, h, h0, h1, -0.28, { blind: true, step: 0.8 }); for (const s of SIDES) K.box(c + s * (h + 0.1) - 0.1, c + s * (h + 0.1) + 0.1, h0 - 0.1, h1 + 0.2, 0, 0.09); K.box(c - h - 0.2, c + h + 0.2, h1, h1 + 0.2, 0, 0.12); }
  for (const [x, X1] of [[0, 1.9], [W - 1.9, W]]) for (const [y, Y] of [[2.52, ENT], [U, S2], [S2 + 0.3, C]]) { K.wall(x, X1, y, Y, { ledge: Y, mode: 2, d: 0.2, c: rough }); K.quad([x ? x : X1, y, 0], [x ? x : X1, y, 0.2], [x ? x : X1, Y, 0.2], [x ? x : X1, Y, 0], x ? K.left : K.right, rough); }
  K.box(0, W, ENT, 9.95, 0, 0.18); K.wall(0, W, 9.95, 10.45, { mode: 0, ledge: 10.4, c: rough }); K.blocks(0, W, 10.2, 0.2, 0.2, 0.26, 0.45); K.box(0, W, 10.4, U, 0, 0.5); K.band(0, W, S2, 0.3, 0.2);
  K.box(0, W, C, 21.65, 0, 0.18); K.wall(0, W, 21.65, 22.4, { mode: 0, ledge: 22.3, c: rough }); K.blocks(0, W, 21.9, 0.35, 0.28, 0.6, 0.6); K.box(0, W, 22.25, 22.5, -0.3, 0.8); K.box(0, W, 22.5, 22.85, -0.3, 1.05); balustrade(F, 0, W, 22.85, 0.1, trim, 1.1, false);
  for (const [x, N] of [[0, K.left], [W, K.right]]) K.quad([x, 17, 0], [x, 17, -8], [x, 22.85, -8], [x, 22.85, 0], N, tone(K.tint, 0.9)); roof(F, 0, W, [[0.2, 22.8], [-1, 23.4], [-3, 26.2], [-8, 28.4], [-13, 29.8], [-20, 27.4], [-23.4, 23.9]], slate); for (const x of [6, W - 6]) chimney(F, x, -6, 26, 32.4, 1.6, 2.6);
}
function passage(geo, base) { // the entrance to the Passage Richelieu: columns in pairs, three storeys, a square dome behind
  const lo = 934.4, hi = 956.6, S = site(geo, hi, 15.1, base, [0.7, 0.58, 0], 0.6), { K, F, trim, carved, statue } = S, W = hi - lo, c = W / 2, rough = tone(K.tint, 0.66), r = 1.8, sp = 5.85, ENT = 9.75, U = 11.35, C = 17.3, A = 18.9, TOPP = 29.4; core(S, 0, W, TOPP);
  K.wall(0, c - r, FOOT, sp, { ledge: ENT }); K.wall(c + r, W, FOOT, sp, { ledge: ENT }); K.arch(0, W, c, r, sp, ENT, { depth: 1.2, ledge: ENT, w: 0.4, out: 0.16, N: 18, inner: 0.6 }); gateway(S, c, r, sp, FOOT, false); arms(S, c, sp + r + 0.75, 0.3, 0.85);
  for (const s of SIDES) { const x = c + s * 6.55, w = 0.88; K.paint(x - w, x + w, FOOT, 5.0, 0.02, [0.016, 0.015, 0.014]); for (const q of SIDES) K.box(x + q * (w + 0.18) - 0.18, x + q * (w + 0.18) + 0.18, FOOT, 5.0, 0, 0.16); K.box(x - w - 0.36, x + w + 0.36, 5.0, 5.4, 0, 0.2); K.box(x - 0.95, x + 0.95, 6.4, 9.0, 0, 0.14); F.ball("opPlain", x, 7.7, 0.14, 0.5, 0.75, 0.16, carved, 9, 6);
    const e = s < 0 ? [0, 3.0] : [W - 3.0, W]; for (const [y, Y] of [[2.9, ENT], [U + 0.3, C], [A + 0.4, TOPP]]) { K.wall(...e, y, Y, { ledge: Y, mode: 2, d: 0.22, c: rough }); K.quad([s < 0 ? 3 : W - 3, y, 0], [s < 0 ? 3 : W - 3, y, 0.22], [s < 0 ? 3 : W - 3, Y, 0.22], [s < 0 ? 3 : W - 3, Y, 0], s < 0 ? K.right : K.left, rough); } K.box(...e, FOOT, 2.9, 0, 0.36);
    const m = c + s * 3.9; K.box(m - 1.42, m + 1.42, FOOT, 0.6, 0, 1.42); K.box(m - 1.3, m + 1.3, 0.6, 2.35, 0, 1.3); K.box(m - 1.42, m + 1.42, 2.35, 2.6, 0, 1.42);
    for (const q of [-0.72, 0.72]) { column(F, m + q, 0.72, 2.6, ENT, 0.47, trim); for (const y of [3.9, 5.2, 6.5, 7.6]) F.lathe("opPlain", m + q, 0.72, [[0.45, y], [0.53, y + 0.05], [0.53, y + 0.42], [0.45, y + 0.47]], carved, 14, { hard: true }); column(F, m + q, 0.62, 12.3, C, 0.4, trim); for (const y of [13.4, 14.6]) F.lathe("opPlain", m + q, 0.62, [[0.38, y], [0.46, y + 0.04], [0.46, y + 0.36], [0.38, y + 0.4]], carved, 14, { hard: true }); }
    K.box(m - 1.35, m + 1.35, U, 12.3, 0, 1.2); }
  K.box(0, W, ENT, 10.1, 0, 0.3); K.box(0, W, 10.95, U, 0, 0.6); K.wall(0, W, 10.1, 10.95, { mode: 0, ledge: 10.9 }); K.box(c - 5.5, c + 5.5, ENT, 10.95, 0, 1.3); K.box(c - 5.8, c + 5.8, 10.95, U, 0, 1.75); K.box(c - 2.2, c + 2.2, 10.2, 10.75, 1.3, 1.33, tone(K.tint, 0.8)); balustrade(F, c - 2.5, c + 2.5, U, 1.3, trim, 0.95, false);
  const xs = [c - 6.75, c, c + 6.75]; for (const [i, { a, b, c: m }] of cells(0, W, xs.map((c) => ({ c, e: 1.3 }))).entries()) { const hw = i === 1 ? 1.1 : 1.22; K.hole(a, b, U, C, m - hw, m + hw, 12.5, 16.5, { ledge: C }); K.reveal(m - hw, m + hw, 12.5, 16.5, 0.45); glazing(S, m, hw, 12.5, 16.5, -0.42, { blind: true, step: 1.3, bar: [0.12, 0.09, 0.06] }); for (const s of SIDES) K.box(m + s * (hw + 0.16) - 0.16, m + s * (hw + 0.16) + 0.16, 12.3, 16.8, 0, 0.14); K.box(m - hw - 0.32, m + hw + 0.32, 16.5, 16.85, 0, 0.16);
    const R = 1.05, q = 25.2; K.wall(a, m - R, A, q, { ledge: TOPP }); K.wall(m + R, b, A, q, { ledge: TOPP }); K.wall(m - R, m + R, A, 20.6, { ledge: TOPP }); K.arch(a, b, m, R, q, TOPP, { depth: 0.4, ledge: TOPP, w: 0.34, out: 0.14, N: 14 }); for (const s of SIDES) K.quad([m + s * R, 20.6, 0], [m + s * R, 20.6, -0.4], [m + s * R, q, -0.4], [m + s * R, q, 0], s < 0 ? K.right : K.left, tone(K.tint, 0.66)); glazing(S, m, R, 20.6, 0, -0.38, { round: q, bar: [0.12, 0.09, 0.06] }); }
  K.box(0, W, C, 17.65, 0, 0.3); K.wall(0, W, 17.65, 18.4, { mode: 0, ledge: 18.4 }); K.box(0, W, 18.4, A, 0, 0.75); K.box(c - 5.4, c + 5.4, C, 18.4, 0, 1.1); K.box(c - 5.7, c + 5.7, 18.4, A, 0, 1.5); balustrade(F, c - 3, c + 3, A, 1.0, trim, 1.0, false);
  for (const s of SIDES) { const m = c + s * 3.9; K.box(m - 1.3, m + 1.3, A, 20.5, 0, 1.05); for (const q of [-0.55, 0.55]) figure(F, "opPlain", m + q, 20.5, 0.55, 2.5, q * 0.4, statue).robed([[-0.22, 1.05, 0.2], [0.2, 1.2, 0.22]]); K.box(m - 1.25, m + 1.25, 25.2, 26.6, 0, 1.0); }
  K.box(0, W, TOPP, 29.8, 0, 0.3); K.blocks(0, W, 29.8, 0.4, 0.36, 0.7, 0.8); K.box(0, W, 30.2, 30.5, -5.5, 0.85); K.box(0, W, 30.5, 30.95, -5.5, 1.1); const g = 5.2, H = 3.0, R = (g * g + H * H) / (2 * H), cy = 30.95 + H - R, q = Math.asin(g / R); F.band("opPlain", c, cy, R - 0.45, R, -1.4, 0.9, trim, PI / 2 - q, PI / 2 + q, 18);
  for (let j = 0; j < 14; j++) { const P = (i) => { const a = PI / 2 + q - (2 * q * i) / 14; return [c + (R - 0.4) * Math.cos(a), Math.max(30.95, cy + (R - 0.4) * Math.sin(a)), 0.15]; }, a = P(j), b = P(j + 1); F.quad("opPlain", [a[0], 30.95, 0.15], [b[0], 30.95, 0.15], b, a, [0, 0, 1], carved); } for (const s of SIDES) figure(F, "opPlain", c + s * 1.8, 31.1, 0.5, 2.0, 0, statue).seated(s, [[-0.3, 0.9, 0.2], [0.3, 0.9, 0.2]], -0.2); arms(S, c, 32.2, 0.4, 0.9);
  for (const [x, N] of [[0, K.left], [W, K.right]]) K.quad([x, 17, 0], [x, 17, -5.5], [x, 30.4, -5.5], [x, 30.4, 0], N, tone(K.tint, 0.9)); F.quad("opPlain", [0, 30.95, -0.2], [W, 30.95, -0.2], [W, 33, -5.4], [0, 33, -5.4], [0, 0.92, 0.38], lead); K.quad([0, 27, -5.5], [W, 27, -5.5], [W, 33, -5.5], [0, 33, -5.5], K.n.map((v) => -v), tone(K.tint, 0.9));
}

export function buildRivoliLouvre(geo, W) {
  rivoliMaterials(W.mats); made = 0; const a = level(625, 805), b = level(812, 862), c = level(867, 1058);
  rohanWing(geo, a); rohanPavilion(geo, b); richelieu(geo, c, 866.8, 934.4, 872.2, 11, 901.1); passage(geo, c); richelieu(geo, c, 956.6, 1025.5, 962.0, 11, 990.9); colbertEnd(geo, c);
  const J = site(geo, 866.8, 15.7, c, [0.7, 0.6, 0], 0.62); J.K.wall(0, 2.9, FOOT, 18.6, { ledge: 18.6, mode: 2 }); J.K.box(0, 2.9, 18.0, 18.6, 0, 0.6); // the joint beside the archways
}
