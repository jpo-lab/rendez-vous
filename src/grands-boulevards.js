// Named blocks around the Opéra: Galeries Lafayette Haussmann, Le Grand Hôtel with the Café de la Paix, the Pathé Palace.
// Sources and doubts: references/listed-buildings.md.
import { starts, floorsOf, shops, mansard, letter, middles, ST, STP, P, SIDES, carved, gilt, side, slopes, flat, panel, cornice, stoneRail, ironRail, chimney, facing, dim, pale, black, glassQuad, dark, awning, fence, pierce, plain, slate, slateL } from "./block-kit.js";
import { pilaster, dormer, inset, pane } from "./pr-kit.js";
import { person } from "./trinite.js";

export const boulevardBlock = (o) => starts(o, 1570.1, 214.6) || starts(o, 1575.9, 227.9) || starts(o, 1525, 497.1, 10) || starts(o, 1512.1, 577.8, 6) || starts(o, 1717.8, 494.9) || starts(o, 1752.8, 532.4, 12);

// ---------- Galeries Lafayette Haussmann: stone front to 24 m, then three white floors stepping back (laser survey) ----------
const white = [0.6, 0.59, 0.56], granite = [0.3, 0.15, 0.125];
function galeries(geo, W) {
  const B = 33.3, R = [[1693.6, 309.1], [1683.6, 320.4], [1570.2, 296.8], [1563.6, 288.3], [1570.1, 214.6], [1665, 211.7], [1665.4, 213.1], [1663.2, 214.8], [1676.1, 259.2], [1679.6, 259.6]], N = [3, 29, 3, 18, 0, 0, 0, 12, 0, 13], D = R.map((_, i) => (N[i] ? 1 : 0));
  R.forEach((_, i) => { const { F, h } = side(geo, R, i, B); if (h < 0.05) return; if (!N[i]) { F.quad("opStone", [-h, -2, 0], [h, -2, 0], [h, 24.2, 0], [-h, 24.2, 0], [0, 0, 1], ST); return; }
    const n = N[i], X = middles(h, n), w = (2 * h) / n; shops(F, h, n, 6.7, { color: granite, sill: 0.35, pier: 0.4, glow: [0.24, 0.2, 0.15] });
    F.quad(P, [-h, 7, 4.2], [h, 7, 4.2], [h, 7.3, 0], [-h, 7.3, 0], [0, 1, 0.07], [0.05, 0.055, 0.06]); F.quad(P, [-h, 7.28, 0], [h, 7.28, 0], [h, 6.98, 4.2], [-h, 6.98, 4.2], [0, -1, 0], [0.16, 0.15, 0.13]); F.box(P, -h, h, 6.62, 7.12, 4.14, 4.24, black, true); // the long canopy
    for (let k = 0; k <= n; k++) { const x = -h + w * k; F.box(P, x - 0.05, x + 0.05, 6.85, 7.05, 0, 4.2, black, true); }
    floorsOf(F, h, n, [[7.2, 11.4, { y0: 0.7, y1: 1.2, head: "tri" }], [11.4, 15.2, { rail: 1, y0: 0.35, y1: 1.1 }], [15.2, 18.4, { iron: 1, y0: 0.1, y1: 0.75 }], [18.4, 21.4, { iron: 1, y0: 0.1, y1: 0.7 }], [21.4, 23.7, { y0: 0.4, y1: 0.45 }]], { w: 1.5 });
    for (let k = 0; k <= n; k += 1) { const x = Math.max(-h + 0.3, Math.min(h - 0.3, -h + w * k)); F.box(P, x - 0.28, x + 0.28, 11.5, 14.2, 0, 0.13, pale); F.box(P, x - 0.36, x + 0.36, 14.0, 14.7, 0, 0.24, carved); }
    cornice(F, -h, h, 14.7, 15.2, 0.8, { teeth: 0.6 }); cornice(F, -h, h, 23.6, 24.2, 0.6); stoneRail(F, -h, h, 24.2, 0.9, 0.3, { step: 0.4 });
    if (n === 3) { letter(F, "GALERIES LAFAYETTE", 0, 5.3, 0.1, 0.85, [1.3, 1.35, 1.5]); if (i === 2) for (const y of [21.55]) letter(F, "GALERIES LAFAYETTE", 0, y, 0.75, 1.7, [1.4, 1.5, 1.9], 0.85); } });
  let y = 24.2; flat(geo, R, B + y, [0.3, 0.29, 0.27]);
  for (const [d, y1] of [[1.7, 27.8], [4.7, 31.9], [7.6, 35.2]]) { const S = inset(R, D.map((k) => k * d)); S.forEach((_, i) => { const { F, h } = side(geo, S, i, B); if (h < 0.05) return; if (!N[i]) return F.quad(P, [-h, y - 0.1, 0], [h, y - 0.1, 0], [h, y1, 0], [-h, y1, 0], [0, 0, 1], white);
      const n = N[i], w = (2 * h) / n; panel(F, -h, h, y, y1, 0, middles(h, n).map((x) => ({ x, w: w * 0.62, y0: y + 0.9, y1: y1 - 0.75, rows: 2 })), { t: white, key: P, trim: 0 }); F.box(P, -h, h, y1 - 0.3, y1, 0, 0.45, white); F.box(P, -h, h, y1 + 0.75, y1 + 0.8, 0.3, 0.35, black, true); }); flat(geo, S, B + y1, [0.3, 0.29, 0.27], d > 7 ? Array.from({ length: 24 }, (_, k) => [1619.8 + 17 * Math.cos(-k * Math.PI / 12), 268 + 17 * Math.sin(-k * Math.PI / 12)]) : null); y = y1; }
  const F = facing(geo, [1619.8, 268], B, 0, 1).F; F.lathe("opGlass", 0, 0, [[16, 31.5], [14, 32], [8, 35.2], [4, 37.5], [2, 41], [0.1, 42.7]], [0.12, 0.15, 0.16], 32); // the great glass dome, only seen from above
  fence(W, R);
}

// ---------- Le Grand Hôtel (1862), Café de la Paix on the corner of the Place de l'Opéra ----------
const green = [0.015, 0.11, 0.075];
function grandHotel(geo, W) {
  const B = 35.5, M = [[1525, 497.1], [1593.2, 554.5], [1601, 583.8], [1485.2, 612.3], [1483.7, 611.4], [1482.3, 609.4], [1481.3, 605.7], [1481.1, 602.6], [1481.5, 597.9], [1512.3, 500.8]], R = inset(M, [0, 0, -1.3, 0, 0, 0, 0, 0, 0, 0]), N = R.map((p, i) => { const q = R[(i + 1) % R.length]; return Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 3.35); });
  const roofN = N.map((n) => n || 1);
  R.forEach((_, i) => { const { F, h } = side(geo, R, i, B); if (h < 0.05) return; const n = N[i], small = n < 2, cafe = i === 1 || i === 2;
    if (small) { F.quad("opStone", [-h, -2, 0], [h, -2, 0], [h, 22.6, 0], [-h, 22.6, 0], [0, 0, 1], ST, [0, h / 2, 0, 5.6]); if (h > 1) for (const [a, b] of [[9, 12.6], [14.3, 17.6], [19.6, 21.8]]) pane(F, -0.62, 0.62, a, b, 0.02); }
    else { const w = (2 * h) / n; shops(F, h, n, 7.7, { mezz: 4.5, color: cafe ? [0.012, 0.03, 0.024] : dark, pier: 0.3 });
      floorsOf(F, h, n, [[8.6, 14, { y0: 0.1, y1: 1.3 }], [14, 18.4, { rail: 1, y0: 0.35, y1: 1 }], [19.2, 22.2, { y0: 0.1, y1: 0.55, line: false }]], { w: 1.5 });
      for (let k = 0; k <= n; k++) { const x = Math.max(-h + 0.4, Math.min(h - 0.4, -h + w * k)); pilaster(F, x, 8.7, 18.4, 0.72, 0, { flutes: 4, d: 0.18, cap: 1 }); }
      if (cafe) { const X = middles(h, n), last = i === 2 ? 12 : n; X.forEach((x, k) => { const near = i === 1 ? true : k >= n - last; if (!near) return; awning(F, x - w / 2 + 0.03, x + w / 2 - 0.03, 4.1, 0.05, 2.6, 0.95, green); if (k % 2) { F.ball(P, x + w / 2, 6.1, 0.3, 0.62, 0.72, 0.1, gilt, 12, 8); F.ball(P, x + w / 2, 6.95, 0.3, 0.3, 0.26, 0.09, gilt, 8, 5); } if (k % 3 === 1) letter(F, "RESTAURANT CAFÉ de la PAIX", x, 2.9, 2.68, 0.24); }); letter(F, "CAFÉ DE LA PAIX", i === 2 ? h - 18 : 0, 8.75, 1.02, 0.95); }
      if (i < 3) letter(F, "LE GRAND HOTEL", i === 2 ? h - 20 : i === 0 ? h - 60 : 0, 19.35, 1.02, 1); }
    cornice(F, -h, h, 7.7, 8.6, 0.95, { teeth: 0.8, ret: 0.4 }); ironRail(F, -h - 0.35, h + 0.35, 8.6, 1, 0.9, Math.max(1, n)); cornice(F, -h, h, 18.3, 19.2, 0.95, { teeth: 0.5, ret: 0.4 }); ironRail(F, -h - 0.35, h + 0.35, 19.2, 1, 0.9, Math.max(1, n)); cornice(F, -h, h, 22.1, 22.7, 0.6); ironRail(F, -h, h, 22.7, 0.9, 0.5, Math.max(1, n)); });
  mansard(geo, R, B, [[0.6, 22.6], [1.6, 25], [2.6, 26.4], [7, 27.6]], R.map(() => 1), { rows: [[22.75, 0.7, 1.3, 2.1], [25.2, 1.9, 0.75, 0.85, { tri: false }]], count: roofN });
  for (const [i, xs] of [[0, [-30, -12, 6, 24]], [1, [-8, 8]], [2, [-50, -30, -10, 10, 30, 50]], [8, [-36, -12, 12, 36]]]) { const { F } = side(geo, R, i, B); for (const x of xs) chimney(F, x, -5.5, 2.4, 0.8, 26.6, 29.2); }
  fence(W, R);
}

// ---------- Pathé Palace (the Vaudeville theatre of 1868, reopened 2024): rounded corner, copper dome ----------
const copper = [0.2, 0.36, 0.3], copperD = [0.13, 0.25, 0.21], lit = [0.42, 0.31, 0.19];
function pathe(geo, W) {
  const B = 34.7, C = [1747.5, 541.3], r = 7.9, K = facing(geo, C, B, 0, 1), { F } = K, deg = Math.PI / 180, bays = [-12, 28.5, 69], edges = [-32, 8.2, 48.8, 89], arc = (key, prof, t, a = -45, b = 103, n = 24, hard = true) => F.lathe(key, 0, 0, prof, t, n, { hard, a0: a * deg, a1: b * deg }), out = (a, q) => K.at(q * Math.cos(a * deg), q * Math.sin(a * deg), Math.cos(a * deg), Math.sin(a * deg));
  arc("opGlass", [[r - 0.5, 0], [r - 0.5, 6.6]], [0.26, 0.19, 0.12]); arc("opStone", [[r + 0.05, -1.5], [r + 0.05, 0.25], [r - 0.6, 0.25]], STP); arc(P, [[r - 0.45, 2.55], [r - 0.35, 2.55], [r - 0.35, 3], [r - 0.45, 3]], [0.4, 0.38, 0.34]);
  for (const e of edges) arc("opStone", [[r + 0.02, -1.5], [r + 0.02, 6.6]], STP, e - 7.5, e + 7.5, 6); arc("opStone", [[r + 0.02, -1.5], [r + 0.02, 22]], STP, -46, -36, 4); arc("opStone", [[r + 0.02, -1.5], [r + 0.02, 22]], STP, 95, 104, 4);
  for (const b of bays) for (const d of [-8.5, 0, 8.5]) { const q = out(b + d, r - 0.48); q.box(P, -0.05, 0.05, 0.2, 2.7, 0, 0.08, [0.4, 0.38, 0.34]); }
  arc(P, [[r - 0.6, 6.6], [r + 0.1, 6.6], [r + 0.1, 7.7], [r + 0.4, 7.9], [r + 0.55, 8.4], [r + 0.55, 8.65], [r - 0.9, 8.68]], pale);
  arc("opGlass", [[r + 3, 7.2], [r, 7.5]], [0.2, 0.2, 0.19]); arc("opGlass", [[r, 7.45], [r + 3, 7.15]], [0.28, 0.27, 0.25]); arc(P, [[r + 2.95, 7.05], [r + 3.05, 7.05], [r + 3.05, 7.3], [r + 2.95, 7.3]], [0.32, 0.33, 0.33]); for (let a = -42; a <= 102; a += 9) { const q = out(a, r); q.box(P, -0.04, 0.04, 7.02, 7.2, 0, 3, [0.32, 0.33, 0.33], true); }
  arc("opGlass", [[r - 0.75, 8.6], [r - 0.75, 17.4]], [0.2, 0.15, 0.085]); arc("opGlass", [[r - 0.74, 8.7], [r - 0.74, 11.4]], lit);
  for (const b of bays) { for (const d of [-6.5, 6.5]) { const q = out(b + d, r - 0.72); q.box(P, -0.05, 0.05, 8.6, 17.3, 0, 0.1, [0.5, 0.48, 0.43]); } arc(P, [[r - 0.72, 11.35], [r - 0.6, 11.35], [r - 0.6, 11.65], [r - 0.72, 11.65]], [0.5, 0.48, 0.43], b - 13, b + 13, 6); arc(P, [[r + 0.2, 8.65], [r + 0.4, 8.65], [r + 0.4, 8.85], [r + 0.2, 8.85]], pale, b - 14, b + 14, 6); arc(P, [[r + 0.18, 9.45], [r + 0.42, 9.45], [r + 0.42, 9.65], [r + 0.18, 9.65]], pale, b - 14, b + 14, 6); for (let d = -13; d <= 13; d += 2.6) out(b + d, r + 0.3).lathe(P, 0, 0, [[0.06, 8.85], [0.11, 9.05], [0.06, 9.45]], pale, 6); }
  for (const e of edges) { arc("opStone", [[r - 0.25, 8.65], [r - 0.25, 17.4]], STP, e - 3.6, e + 3.6, 4); for (const d of [-6, 6]) { const q = out(e + d, r); q.box(P, -0.5, 0.5, 8.65, 9.1, -0.7, 0.45, pale, true); q.shaft("opStone", 0, -0.05, 9.1, 16.35, 0.42, 0.36, STP, 14); q.lathe(P, 0, -0.05, [[0.36, 16.3], [0.42, 16.5], [0.4, 16.8], [0.58, 17.25]], carved, 12); for (let j = 0; j < 8; j++) { const a = j * 45 * deg; q.tube(P, [[0.38 * Math.cos(a), 16.45, -0.05 + 0.38 * Math.sin(a), 0.07], [0.5 * Math.cos(a), 16.85, -0.05 + 0.5 * Math.sin(a), 0.08], [0.6 * Math.cos(a), 16.95, -0.05 + 0.6 * Math.sin(a), 0.04]], pale, 5); } q.box(P, -0.56, 0.56, 17.2, 17.4, -0.6, 0.52, pale, true); } }
  arc(P, [[r - 0.8, 17.4], [r + 0.35, 17.4], [r + 0.35, 18.05], [r + 0.7, 18.2], [r + 1.1, 18.45], [r + 1.1, 18.75], [r - 0.7, 18.8]], pale); for (let a = -44; a <= 102; a += 3) out(a, r + 0.35).box(P, -0.11, 0.11, 18.02, 18.3, 0, 0.45, carved);
  arc("opStone", [[r - 0.5, 18.7], [r - 0.5, 22.4]], STP); for (const b of bays) { const q = out(b, r - 0.42); pane(q, -0.8, 0.8, 18.9, 21.6, 0); q.box(P, -1.05, 1.05, 21.6, 21.85, -0.1, 0.22, pale); for (const s of SIDES) q.box(P, s * 0.95 - 0.12, s * 0.95 + 0.12, 18.8, 21.6, -0.1, 0.12, pale); ironRail(q, -1.1, 1.1, 18.8, 0.85, 0.5, 1); }
  for (const e of edges) for (const d of [-4.4, 4.4]) { const q = out(e + d, r - 0.2); person(q, 0, 18.85, 0, 1.75, 0, carved); q.box(P, -0.4, 0.4, 21.95, 22.3, -0.3, 0.35, pale); }
  arc(P, [[r - 0.5, 22.3], [r - 0.1, 22.3], [r + 0.1, 22.7], [r + 0.5, 22.85], [r + 0.5, 23.1], [r - 1.5, 23.15]], pale); arc(P, [[r - 0.1, 23.85], [r + 0.15, 23.85], [r + 0.15, 24.05], [r - 0.1, 24.05]], pale); for (let a = -44; a <= 102; a += 2.2) out(a, r).lathe(P, 0, 0, [[0.07, 23.1], [0.11, 23.4], [0.06, 23.85]], pale, 6);
  F.lathe("opStone", 0, 0, [[r - 0.8, 22.5], [r - 0.8, 25.4]], STP, 32); F.lathe(P, 0, 0, [[r - 0.8, 25.2], [r - 0.45, 25.4], [r - 0.45, 25.7], [r - 0.9, 25.8]], pale, 32, { hard: true });
  for (const b of [-52.5, ...bays, 109.5]) dormer(out(b, r - 0.35), 0, 23.6, 0, 2, 2.9, { round: true, d: 1.6 });
  F.lathe(P, 0, 0, [[7.15, 25.7], [7.05, 27.6], [6.6, 29.6], [5.7, 31.7], [4.5, 33.5], [3.1, 35], [1.9, 35.9]], copper, 40);
  for (let a = 0; a < 360; a += 15) { const q = out(a, 0); q.tube(P, [[0, 25.8, 7.15, 0.1], [0, 27.6, 7.05, 0.1], [0, 29.6, 6.6, 0.1], [0, 31.7, 5.7, 0.1], [0, 33.5, 4.5, 0.09], [0, 35, 3.1, 0.08]], copperD, 5); }
  for (const e of [-52, -12, 28.5, 69, 110, 170, 230]) { const q = out(e, 5.8); q.band(P, 0, 30.6, 0.65, 1.05, -0.6, 0.55, copperD, 0, 2 * Math.PI, 18); q.disc("opGlass", 0, 30.6, 0.4, 0.68, [0.03, 0.035, 0.04], 16); for (const s of SIDES) q.tube(P, [[s * 1.05, 29.4, 0.75, 0.16], [s * 1.25, 30.3, 0.45, 0.16], [s * 0.9, 31.5, 0.2, 0.14]], copper, 6); }
  F.lathe(P, 0, 0, [[2.3, 35.6], [2.3, 36.1], [1.75, 36.2], [1.75, 36.9], [1.95, 37], [1.95, 37.2], [0.7, 37.25]], pale, 20, { hard: true }); for (let j = 0; j < 8; j++) { const a = j * 45 * deg; F.lathe(P, 1.25 * Math.cos(a), 1.25 * Math.sin(a), [[0.16, 37.2], [0.14, 39.7], [0.2, 39.9]], pale, 8); } F.lathe("opGlass", 0, 0, [[0.75, 37.2], [0.75, 39.9]], [0.3, 0.34, 0.3], 12);
  F.lathe(P, 0, 0, [[1, 39.85], [1.6, 39.9], [1.65, 40.2], [1.3, 40.7], [0.6, 41.2], [0.15, 41.5], [0.12, 42.6], [0.02, 43]], copper, 20); letter(out(28.5, r + 0.15), "PATHÉ PALACE", 0, 3.1, 0, 0.6); letter(out(28.5, r + 3.1), "CINÉMA", 0, 7.05, 0, 0.5);
  // the wings
  const R = [[1717.8, 494.9], [1723.9, 492.8], [1727.3, 495.9], [1734.3, 488], [1739.8, 492.8], [1741.7, 495.8], [1752.8, 532.4], [1753.7, 535.6], [1755.1, 540.2], [1755.2, 541.5], [1754.2, 544.8], [1752.3, 547.1], [1749.2, 548.6], [1746.2, 548.9], [1743.2, 550.2], [1740.5, 541.6], [1735.5, 536.7], [1718.4, 541.7], [1705.6, 492.8]];
  R.forEach((_, i) => { if (i > 6 && i < 13) return; const { F, h } = side(geo, R, i, B); if (h < 0.05) return; const n = { 3: 2, 4: 1, 5: 12 }[i]; if (!n) return F.quad("opStone", [-h, -2, 0], [h, -2, 0], [h, 22.6, 0], [-h, 22.6, 0], [0, 0, 1], ST, [0, h / 2, 0, 5.6]);
    const X = middles(h, n), w = (2 * h) / n; pierce(F, -h, h, -1.5, 7.5, 0, X.map((c) => ({ c, w: Math.min(2, w * 0.62), f: 0.2, s: 5.6 })), { t: STP, depth: 0.45, back: [0.17, 0.125, 0.075], ring: 0.2, out: 0.06, rt: pale, n: 10 }); for (const x of X) { F.box(P, x - 0.04, x + 0.04, 0.2, 5.6, -0.42, -0.34, [0.4, 0.38, 0.34]); F.box(P, x - 1, x + 1, 2.7, 2.85, -0.42, -0.34, [0.4, 0.38, 0.34]); }
    cornice(F, -h, h, 7.8, 8.6, 0.7, { teeth: 0.5 }); ironRail(F, -h, h, 8.6, 0.95, 0.6, n); F.box("opStone", -h, h, 7.5, 7.85, -0.1, 0, STP);
    floorsOf(F, h, n, [[8.6, 13.2, { y0: 0.1, y1: 1.1, head: "key" }], [13.2, 17.4, { rail: 1, y0: 0.3, y1: 0.9 }], [18.7, 22.4, { iron: 0, rail: 1, y0: 0.3, y1: 0.7, line: false }]], { w: 1.3 }); F.box("opStone", -h, h, 17.3, 18.8, -0.1, 0.02, STP);
    for (let k = 0; k <= n; k++) { const x = Math.max(-h + 0.35, Math.min(h - 0.35, -h + w * k)); pilaster(F, x, 8.7, 17.4, 0.62, 0, { flutes: 4, d: 0.18, cap: 0.95 }); }
    cornice(F, -h, h, 17.4, 18.75, 1, { teeth: 0.5 }); cornice(F, -h, h, 22.3, 23, 0.6); ironRail(F, -h, h, 23, 0.9, 0.4, n); });
  flat(geo, R, B + 22.6, slateL); mansard(geo, [[1741.7, 495.8], [1751.7, 529.2], [1721.4, 538.6], [1711.6, 505.4]], B, [[0.5, 22.9], [1.6, 26], [3.4, 27.6], [6, 28.4]], [1, 0, 0, 0], { rows: [[23, 0.7, 1, 1.9]], count: [12, 1, 1, 1] });
  fence(W, R);
}
export function buildBoulevards(geo, W) { galeries(geo, W); grandHotel(geo, W); pathe(geo, W); }
