// North side of the Champs-Élysées: Hôtel Landolfo-Carcano (Qatar embassy), Maison du Danemark, the Lido's building, Galeries Lafayette. Sources and doubts: references/champs-elysees.md.
import { pierce } from "./sacre-coeur.js";
import { ST, STP, stone, carved, shade, slate, slateL, frameW, gilt, side, slopes, flat, panel, pilaster, garland, cornice, stoneRail, dormer, chimney, pane, spray, facing } from "./pr-kit.js";
import { at, ring, same, steel, dark, limestone, shop, sign, flag, bars, plain, shell, seal, glassQuad, awning, P, SIDES, dim, pale, black, glass } from "./champs-kit.js";

const QATAR = ring([35.4, 156.3], [35.2, 132], [53.4, 125.4], [67.4, 145.1], [67.1, 145.5], [60.7, 148.3], [55.4, 140.9], [42.7, 145.2], [42.8, 154.4]);
const LIDO = ring([35.9, 453.5], [35.9, 442.8], [82, 442.8], [82, 453.4]), DANE = ring([35.4, 298.3], [35.4, 278.1], [53.6, 278.1], [53.6, 283.4], [48.9, 283.4], [48.9, 298.3]);
const LAF = ring([95.2, 913.4], [94.1, 915.3], [97.2, 917.2], [91.7, 926], [86, 935.4], [82.3, 936.1], [83, 940], [76.1, 943.5], [78.6, 947.1], [72.7, 956.5], [57.9, 947.4], [62, 940.8], [36.6, 941.2], [36.4, 872.3], [37.7, 869.6], [40.2, 868.1], [43.9, 868.1], [104.6, 905.3], [98.4, 915.3]);
export const northBlock = (o) => same(o, 19, 46.9, 144.9) || same(o, 4, 35.9, 453.5) || same(o, 27, 95.2, 913.4);

// ---------- Hôtel Landolfo-Carcano ----------
// kinds: "w" window with pediment, "n" narrow niche; middle = bays under the long balcony
function mansion(F, h, kinds, middle = [], { arch = true, ends = true } = {}) {
  const wt = kinds.map((k) => (k === "n" ? 0.62 : 1)), sum = wt.reduce((a, b) => a + b, 0), e = ends ? 0.9 : 0.2; let x = -h + e; const C = wt.map((w) => { const c = x + ((2 * h - 2 * e) * w) / sum / 2; x += ((2 * h - 2 * e) * w) / sum; return c; }), win = C.filter((_, k) => kinds[k] === "w"), nar = C.filter((_, k) => kinds[k] === "n");
  pierce(F, -h, h, -2, 5.9, 0, [...win.map((c) => ({ c, w: 1.5, f: 1.9, s: 4.1 }))], { t: ST, depth: 0.35, ring: 0.18, out: 0.07, rt: pale, back: [0.4, 0.41, 0.4], inner: carved, n: 10 });
  for (let i = 1; i < 11; i++) { const y = 0.5 + i * 0.5; let a = -h; for (const c of [...win, h + 9]) { const b = Math.min(h, c - 0.98); if (y < 5.3 && b > a) F.box(P, a, b, y, y + 0.025, 0, 0.006, shade); a = c + 0.98; } }
  for (const c of win) { for (let i = 1; i < 5; i++) F.box(P, c - 0.75 + i * 0.3 - 0.015, c - 0.75 + i * 0.3 + 0.015, 1.9, 4.1, -0.35, -0.32, frameW); F.band(P, c, 4.1, 0.28, 0.68, -0.34, -0.28, black, 0, Math.PI, 8); }
  F.box(P, -h, h, -2, 0.7, 0, 0.12, pale); cornice(F, -h, h, 5.75, 6.25, 0.22);
  const ops = []; for (const c of win) ops.push({ x: c, w: 1.4, y0: 7.0, y1: 9.9, rows: 4 }, { x: c, w: 1.28, y0: 12.0, y1: 14.2, rows: 3 }); panel(F, -h, h, 6.2, 15, 0, ops, { t: STP });
  for (const c of nar) for (const [a, b] of [[2.2, 4.3], [7.4, 8.6], [9, 10], [12.3, 13.9]]) { F.box(P, c - 0.42, c + 0.42, a, b, 0, 0.05, pale); F.box(P, c - 0.3, c + 0.3, a + 0.12, b - 0.12, 0.05, 0.055, carved); }
  for (const c of win) { for (const s of SIDES) { F.box(P, c + s * 0.95 - 0.1, c + s * 0.95 + 0.1, 7.0, 10.1, 0, 0.12, pale); F.beam(P, c + s * 1.15, 10.45, c, 11.05, 0.14, 0, 0.3, pale); } F.box(P, c - 1.18, c + 1.18, 10.22, 10.42, 0, 0.3, pale); bars(F, c - 0.72, c + 0.72, 12.0, 12.85, 0.12, 0.12); F.box(P, c - 0.95, c + 0.95, 11.75, 11.95, 0, 0.2, pale); }
  const mid = middle.length ? [C[middle[0]] - 1.4, C[middle[middle.length - 1]] + 1.4] : null; for (const c of win) if (!mid || c < mid[0] || c > mid[1]) stoneRail(F, c - 0.8, c + 0.8, 6.25, 0.72, 0.08, { step: 0.24, posts: false });
  if (mid) { F.box(P, mid[0], mid[1], 6.05, 6.25, 0, 1.0, pale); for (let q = mid[0] + 0.2; q < mid[1]; q += 0.85) F.box(P, q - 0.1, q + 0.1, 5.55, 6.05, 0, 0.8, carved); stoneRail(F, mid[0], mid[1], 6.25, 0.85, 0.85, { step: 0.26 }); }
  F.box(P, -h, h, 11.4, 11.6, 0, 0.14, pale); F.box(P, -h, h, 14.45, 14.6, 0, 0.1, pale); for (let i = 0, n = Math.round(h / 0.85); i < n; i++) garland(F, -h + ((2 * h) * (i + 0.5)) / n, 15.15, 0.02, 1.3, pale);
  if (ends) for (const s of SIDES) for (const [a, b] of [[6.3, 11.4], [11.6, 14.45]]) pilaster(F, s * (h - 0.42), a, b, 0.62, 0, { flutes: 5, d: 0.1, cap: 0.6 });
  cornice(F, -h, h, 15.45, 16.3, 0.62, { teeth: 0.4, ret: 0 }); for (let i = 0, n = Math.round((2 * h) / 0.55); i < n; i++) { const c = -h + ((2 * h) * (i + 0.5)) / n; F.box(P, c - 0.17, c + 0.17, 16.3, 16.62, 0.42, 0.58, pale, true); F.ball(P, c, 16.66, 0.5, 0.15, 0.12, 0.07, pale, 6, 4); }
  for (const c of win) { dormer(F, c, 17.0, -0.45, 1.05, 1.65, { d: 1.4 }); for (const s of SIDES) F.beam(P, c + s * 0.95, 18.72, c, 19.25, 0.12, -1.6, -0.3, pale); }
}
function qatar(geo, W) {
  const B = 55.5, R = QATAR; shell(geo, W, R, B, 15.9, [(F, h) => { mansion(F, h, ["w", "n", "w", "w", "w", "n", "w"], [2, 3, 4]); flag(F, 0, 7.4, 0.9, "qatar"); }, (F, h) => mansion(F, h, ["w", "w", "w", "w", "w", "w"], [2, 3]), (F, h) => mansion(F, h, ["w", "w", "n", "w", "w", "w"]), , , (F, h) => mansion(F, h, ["w", "w"], [], { ends: false }), (F, h) => mansion(F, h, ["w", "n", "n", "w"], [], { ends: false }), (F, h) => mansion(F, h, ["w", "w"], [], { ends: false })]);
  const D = [1, 1, 1, 0, 0, 0.5, 0.5, 0.5, 0], top = slopes(geo, R, D, [[0.1, B + 16.3], [0.75, B + 19.6], [1.0, B + 19.9], [3.6, B + 21.7]], [slate, pale, slateL]); flat(geo, top, B + 21.7, slateL);
  const F0 = side(geo, R, 0, B).F, F1 = side(geo, R, 1, B).F; chimney(F0, -6, -4.6, 2.6, 0.9, 19, 24.2); chimney(F0, 6.5, -4.6, 2.6, 0.9, 19, 24.2); chimney(F1, 5.5, -4.4, 2.4, 0.9, 19, 24.2);
  const { F, h } = side(geo, R, 6, B); // round bay in the court (photo q2)
  F.lathe("opStone", 0, 0, [[3.1, -1], [3.1, 6.1]], STP, 20); for (const [y0, y1, r] of [[6.1, 6.5, 3.5], [10.9, 11.4, 3.4]]) F.lathe(P, 0, 0, [[r, y0], [r, y1], [0.1, y1 + 0.02]], pale, 24, { hard: true }); F.lathe("opGlass", 0, 0, [[2.95, 6.9], [2.95, 10.9]], glass, 20); F.lathe(P, 0, 0, [[3.1, 6.5], [3.1, 7.3]], pale, 20); for (let i = 0; i <= 10; i++) { const a = (i * Math.PI) / 10; F.box(P, Math.cos(a) * 3 - 0.09, Math.cos(a) * 3 + 0.09, 7.2, 10.9, Math.sin(a) * 3 - 0.09, Math.sin(a) * 3 + 0.09, pale, true); }
}

// ---------- Maison du Danemark ----------
function danemark(geo, W) {
  const B = 51.85, tan = [0.5, 0.465, 0.4], tanD = [0.4, 0.37, 0.31];
  const front = (F, h) => { const n = 7, w = (2 * h - 0.7) / n, C = Array.from({ length: n }, (_, i) => -h + 0.35 + w * (i + 0.5)), ops = []; for (const x of C) for (let j = 0; j < 4; j++) ops.push({ x, w: 1.95, y0: 7.6 + j * 3.45, y1: 10.25 + j * 3.45, rows: 1 });
    panel(F, -h, h, 7.1, 21.4, 0, ops, { t: dim(tan, 1.65), depth: 0.4, trim: 0.1 }); for (let i = 0; i <= n; i++) { const x = -h + 0.35 + w * i; F.box(P, x - 0.16, x + 0.16, 7.3, 21.2, 0, 0.13, tan); }
    for (const o of ops) { const T = o.y1 - 0.62; F.box(P, o.x - 0.98, o.x + 0.98, T - 0.05, T + 0.05, -0.4, -0.28, dim(frameW, 1.2)); bars(F, o.x - 0.95, o.x + 0.95, o.y0 + 0.05, o.y0 + 0.95, -0.1, 0.12, [0.06, 0.065, 0.07]); }
    F.box(P, -h, h, 21.4, 23.1, -0.3, 0.16, tan); F.box(P, -h, h, 23.0, 23.2, -2, 0.3, tan); sign(F, "danemark", -6.9, 6.9, 21.72, 22.8, 0.2); F.box(P, -h, h, 6.75, 7.1, -0.3, 0.28, tan);
    // shop floors
    const dw = 1.15; F.box("opStone", -dw - 0.7, dw + 0.7, -1.5, 6.75, -0.5, 0, dim(tan, 1.65)); F.box(P, -dw, dw, 3.75, 6.3, 0, 0.06, tanD); sign(F, "plate", -0.85, 0.85, 4.1, 5.8, 0.07); F.box(P, -0.95, 0.95, 0, 3.3, 0, 0.02, dark); for (const s of SIDES) F.box(P, s * 1.0 - 0.07, s * 1.0 + 0.07, 0, 3.4, 0, 0.1, tanD); F.box(P, -1.07, 1.07, 3.3, 3.45, 0, 0.12, tanD); for (const s of SIDES) { const a = s < 0 ? -h : 1.85, b = s < 0 ? -1.85 : h; glassQuad(F, a, b, 4.1, 6.4, -0.45); glassQuad(F, a, b, 0.4, 3.6, -0.45, s < 0 ? [0.1, 0.12, 0.12] : [0.05, 0.045, 0.04]); F.box(P, a, b, -1.5, 0.45, -0.45, -0.1, dark); F.box(P, a, b, 3.55, 4.15, -0.45, 0, s < 0 ? steel : dark); F.box(P, a, b, 6.3, 6.75, -0.45, 0.02, [0.45, 0.47, 0.48]); for (let i = 0; i <= 4; i++) { const x = a + ((b - a) * i) / 4; F.box(P, x - 0.05, x + 0.05, 0.4, 6.4, -0.45, -0.32, dark); } F.quad(P, [a, 6.75, 0], [b, 6.75, 0], [b, 6.75, -0.5], [a, 6.75, -0.5], [0, -1, 0], shade); sign(F, "copenhague", (a + b) / 2 - 1.2, (a + b) / 2 + 1.2, 6.33, 6.72, 0.05); F.box(P, s * h - (s > 0 ? 0.35 : 0), s * h + (s < 0 ? 0.35 : 0), -1.5, 6.75, -0.45, 0.02, tan); }
    awning(F, 1.95, h - 0.4, 3.75, 0.02, 1.9, 0.9, [0.025, 0.03, 0.055]); sign(F, "flora", 3.6, 7.6, 2.87, 3.27, 1.7); for (const s of SIDES) flag(F, s * 5.7, 7.3, 0.2, "dk"); };
  shell(geo, W, DANE, B, 23.1, [front]);
  const R2 = ring([37.2, 298.3], [37.2, 278.1], [53.6, 278.1], [53.6, 283.4], [48.9, 283.4], [48.9, 298.3]); flat(geo, DANE, B + 23.1, limestone); R2.forEach((_, i) => { const { F, h } = side(geo, R2, i, B); if (i) return plain(F, h, 23, 26.4); const w = (2 * h - 0.7) / 7; panel(F, -h, h, 23, 26.4, 0, Array.from({ length: 7 }, (_, k) => ({ x: -h + 0.35 + w * (k + 0.5), w: 1.7, y0: 24.0, y1: 25.75, rows: 1 })), { t: dim(tan, 1.65), trim: 0.1 }); F.box(P, -h, h, 26.2, 26.45, -0.4, 0.25, tan); bars(F, -h, h, 26.45, 27.3, 0.1, 0.4, steel); });
  flat(geo, R2, B + 26.4, limestone); const R3 = ring([39.6, 298.3], [39.6, 278.1], [48.9, 278.1], [48.9, 298.3]); R3.forEach((_, i) => { const { F, h } = side(geo, R3, i, B); plain(F, h, 26, 29.6); if (!i) for (let k = 0; k < 6; k++) glassQuad(F, -h + 0.8 + k * 3.2, -h + 3.4 + k * 3.2, 26.9, 29, 0.02); }); flat(geo, R3, B + 29.6, dim(limestone, 0.8));
}

// ---------- the Lido's building, 116 bis: folded bands of pale stone and dark glass ----------
function lido(geo, W) {
  const B = 47.5, band = [0.5, 0.43, 0.31], rib = [0.07, 0.077, 0.09];
  shell(geo, W, LIDO, B, 24.6, [(F, h) => {
    const cells = 4, x0 = -h + 0.45, w = (2 * h - 0.9) / cells, X = Array.from({ length: cells * 2 + 1 }, (_, i) => x0 + (w * i) / 2), Z = (i, s) => (i % 2 ? 1.05 : 0.1) - s;
    const fold = (y0, y1, key, t, s, lip = 0) => { for (let i = 0; i < cells * 2; i++) { const a = [X[i], Z(i, s) + lip], b = [X[i + 1], Z(i + 1, s) + lip], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, 0, (b[0] - a[0]) / l]; F.quad(key, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], n, t); if (lip) { F.quad(P, [a[0], y1, a[1]], [b[0], y1, b[1]], [b[0], y1, b[1] - 0.4], [a[0], y1, a[1] - 0.4], [0, 1, 0], t); F.quad(P, [a[0], y0, a[1] - 0.4], [b[0], y0, b[1] - 0.4], [b[0], y0, b[1]], [a[0], y0, a[1]], [0, -1, 0], dim(t, 0.5)); } } };
    F.box(P, -h, h, 7.3, 24.6, -0.6, 0, rib); for (let j = 0; j < 6; j++) { const y = 7.6 + j * 2.85, s = 0; fold(y, y + 1.15, P, band, s, 0.14); fold(y + 1.15, y + 2.85, "opGlass", glass, s); for (let i = 0; i <= cells * 2; i++) F.box(P, X[i] - 0.05, X[i] + 0.05, y + 1.15, y + 2.85, Z(i, s) - 0.05, Z(i, s) + 0.05, rib, true); }
    fold(24.7, 25.3, P, band, 0, 0.14); for (let i = 0; i < cells * 2; i++) F.quad(P, [X[i], 25.3, Z(i, 0)], [X[i + 1], 25.3, Z(i + 1, 0)], [X[i + 1], 25.3, -2.4], [X[i], 25.3, -2.4], [0, 1, 0], rib); for (const s of SIDES) F.box("opStone", s < 0 ? -h : h - 0.45, s < 0 ? -h + 0.45 : h, -1.5, 25.3, -0.6, 0.12, dim(rib, 2));
    // entrance and lettering, no posters
    F.box(P, -h + 0.45, h - 0.45, 3.9, 7.4, -0.5, 0.35, [0.05, 0.022, 0.05]); sign(F, "lido", -2.6, 2.6, 4.5, 6.6, 0.37); F.box(P, -h + 0.45, h - 0.45, 3.7, 3.9, -0.5, 0.75, gilt); glassQuad(F, -h + 0.45, h - 0.45, 0, 3.7, -1.2, [0.06, 0.045, 0.03]); F.quad(P, [-h + 0.45, 3.7, 0], [h - 0.45, 3.7, 0], [h - 0.45, 3.7, -1.2], [-h + 0.45, 3.7, -1.2], [0, -1, 0], shade); for (let i = 0; i <= 8; i++) { const x = -h + 0.45 + ((2 * h - 0.9) * i) / 8; F.box(P, x - 0.05, x + 0.05, 0, 3.7, -1.2, -1.1, gilt); } F.box(P, -h, h, -1.5, 0, -1.3, 0, dark);
  }]);
  const R2 = ring([38.4, 453.5], [38.4, 442.8], [82, 442.8], [82, 453.4]); flat(geo, LIDO, B + 24.6, dim(rib, 1.6)); R2.forEach((_, i) => { const { F, h } = side(geo, R2, i, B); plain(F, h, 24, 28.6); if (!i) { glassQuad(F, -h + 1.4, h - 1.4, 25.6, 27.9, 0.03); for (let k = 0; k <= 6; k++) F.box(P, -h + 1.4 + ((2 * h - 2.8) * k) / 6 - 0.05, -h + 1.4 + ((2 * h - 2.8) * k) / 6 + 0.05, 25.6, 27.9, 0.03, 0.1, rib); F.box(P, -h, h, 28.2, 28.7, -0.5, 0.5, band); } }); flat(geo, R2, B + 28.6, dim(rib, 1.6));
}

// ---------- Galeries Lafayette, once Virgin Megastore, 1932 ----------
const white = [0.58, 0.57, 0.525], whiteS = [1.02, 1.05, 1.06], metal = [0.045, 0.05, 0.052];
function metalBay(F, x, w, y0, y1, z, deco = false) { // tall bronze window: grid of panes, spandrels, ironwork at the foot
  glassQuad(F, x - w / 2, x + w / 2, y0, y1, z); const m = Math.max(3, Math.round(w / 0.75)); for (let i = 0; i <= m; i++) { const c = x - w / 2 + (w * i) / m, e = i % m ? 0.03 : 0.09; F.box(P, c - e, c + e, y0, y1, z, z + (i % m ? 0.08 : 0.2), metal); } for (let y = y0; y <= y1 + 0.01; y += (y1 - y0) / 12) F.box(P, x - w / 2, x + w / 2, y - 0.03, y + 0.03, z, z + 0.07, metal);
  for (const k of [0.33, 0.68]) { const y = y0 + (y1 - y0) * k; F.box(P, x - w / 2, x + w / 2, y - 0.42, y + 0.42, z, z + 0.16, metal); F.box(P, x - w / 2 - 0.02, x + w / 2 + 0.02, y + 0.42, y + 0.52, z, z + 0.3, dim(metal, 1.4)); }
  bars(F, x - w / 2, x + w / 2, y0, y0 + 1.15, z + 0.42, 0.16, metal); for (let i = 0; i < Math.round(w / 0.8); i++) { const c = x - w / 2 + 0.4 + i * 0.8; F.band(P, c, y0 + 0.62, 0.2, 0.25, z + 0.4, z + 0.46, metal, 0, 6.283, 10); }
  if (deco) { F.disc(P, x, y1 - 1.4, z + 0.12, 0.95, metal, 20); F.band(P, x, y1 - 1.4, 0.62, 0.72, z + 0.12, z + 0.2, dim(metal, 3), 0, 6.283, 20); F.box(P, x - 1.7, x + 1.7, y0 + 3.3, y0 + 6.6, z + 0.25, z + 0.32, metal); sign(F, "lafayette", x - 1.55, x + 1.55, y0 + 3.45, y0 + 6.45, z + 0.34, [1.1, 1.1, 1.1]); }
}
function giant(F, x, w, z, y1) { // great flat pilaster with a double scroll at the top
  F.box("opStone", x - w / 2, x + w / 2, -1.5, y1, -0.1, z, whiteS); F.box(P, x - w / 2 - 0.04, x + w / 2 + 0.04, -1.5, 4.4, -0.1, z + 0.05, [0.5, 0.42, 0.29]); F.box(P, x - w / 2 - 0.1, x + w / 2 + 0.1, y1 - 0.28, y1, -0.1, z + 0.22, white); for (const s of SIDES) { F.tube(P, [[x + s * w * 0.42, y1 - 0.62, z - 0.05, 0.33], [x + s * w * 0.42, y1 - 0.62, z + 0.2, 0.33]], white, 12); F.tube(P, [[x + s * w * 0.42, y1 - 0.62, z + 0.18, 0.14], [x + s * w * 0.42, y1 - 0.62, z + 0.3, 0.14]], shade, 8); } for (let i = 0; i < 5; i++) { const c = x + (i / 4 - 0.5) * w * 0.55; F.box(P, c - 0.05, c + 0.05, y1 - 1.9 + Math.abs(i - 2) * 0.22, y1 - 0.9, z, z + 0.05, dim(white, 0.7)); }
}
function top23(F, h, n, x0 = -h, x1 = h) { // entablature, low top storey, wide cornice
  F.box("opStone", x0, x1, 17.6, 19.5, -0.3, 0.55, whiteS); F.box(P, x0, x1, 18.35, 18.5, 0, 0.66, white); F.box(P, x0, x1, 19.3, 19.55, 0, 0.8, white); const w = (x1 - x0) / n; panel(F, x0, x1, 19.5, 22.4, 0.3, Array.from({ length: n }, (_, i) => ({ x: x0 + w * (i + 0.5), w: Math.min(w - 0.7, 1.75), y0: 20.1, y1: 21.7, rows: 1 })), { t: whiteS, trim: 0, depth: 0.35 });
  for (let i = 0; i <= n; i++) for (const s of [-0.16, 0, 0.16]) F.box(P, x0 + w * i + s - 0.05, x0 + w * i + s + 0.05, 20.1, 21.7, 0.3, 0.38, dim(white, 0.85)); F.box(P, x0, x1, 22.3, 22.6, -0.3, 0.7, white); F.box(P, x0, x1, 22.6, 22.95, -0.3, 1.6, dim(metal, 2.5)); F.box(P, x0, x1, 22.95, 23.3, -0.3, 1.45, white); for (let i = 0, m = Math.round((x1 - x0) / 1.1); i < m; i++) { const c = x0 + ((x1 - x0) * (i + 0.5)) / m; F.box(P, c - 0.28, c + 0.28, 22.42, 22.6, 0.7, 1.45, dim(metal, 2)); }
}
function lafayette(geo, W) {
  const B = 36.9, street = (n) => (F, h) => { const w = (2 * h) / n; for (let i = 0; i < n; i++) { const x = -h + w * (i + 0.5), g = w - 1.75; metalBay(F, x, g, 6.6, 17.4, -0.35); F.box("opStone", x - g / 2, x + g / 2, 4.9, 6.6, -0.35, 0.1, whiteS); glassQuad(F, x - g / 2, x + g / 2, 0.35, 4.9, -0.5, i % 3 === 1 ? shop : [0.055, 0.055, 0.055]); for (let k = 0; k <= 3; k++) F.box(P, x - g / 2 + (g * k) / 3 - 0.05, x - g / 2 + (g * k) / 3 + 0.05, 0.3, 4.9, -0.5, -0.38, metal); F.box(P, x - g / 2, x + g / 2, -1.5, 0.35, -0.5, 0, dim(metal, 2)); F.box(P, x - g / 2, x + g / 2, 4.2, 4.9, -0.5, -0.1, metal); if (i % 3 === 1) sign(F, "tag", x - 1.6, x + 1.6, 4.25, 4.85, -0.08); }
      for (let i = 0; i <= n; i++) giant(F, i ? (i === n ? h - 0.45 : -h + w * i) : -h + 0.45, i % n ? 1.55 : 0.9, 0.5, 17.6); top23(F, h, n * 2); },
    corner = (F, h) => { metalBay(F, 0, 2 * h, 6.6, 17.4, -0.35, h > 1.2 && h < 1.7); F.box("opStone", -h, h, 4.9, 6.6, -0.35, 0.1, whiteS); glassQuad(F, -h, h, 0, 4.9, -0.6, shop); F.box(P, -h, h, 4.1, 4.9, -0.5, -0.1, metal); F.box(P, -h, h, -1.5, 0.05, -0.6, 0, dim(metal, 2)); top23(F, h, 2); };
  // rounded corner: one wide middle front between two narrow stone ones
  const pier = (F, h) => { F.box("opStone", -h, h, -1.5, 17.6, -0.1, 0.35, whiteS); giant(F, 0, Math.min(1.7, 2 * h - 0.6), 0.6, 17.6); top23(F, h, 1); };
  shell(geo, W, LAF, B, 22, { 12: street(11), 13: pier, 14: corner, 15: pier, 16: street(11) });
  flat(geo, LAF, B + 23.2, [0.3, 0.3, 0.29]);
  const back = ring([40.4, 941.2], [40.4, 875], [45.5, 873], [99, 906], [90, 922], [73, 912], [62, 935], [60, 941]); // set-back storeys (laser: 31 m, then 35)
  back.forEach((_, i) => { const { F, h } = side(geo, back, i, B), n = Math.max(1, Math.round(h / 1.9)), w = (2 * h) / n; if (i === 7 || i > 3) return plain(F, h, 23, 30.8, white); panel(F, -h, h, 23, 30.8, 0, Array.from({ length: n * 2 }, (_, k) => ({ x: -h + w * ((k >> 1) + 0.5), w: Math.min(2.6, w - 0.6), y0: k % 2 ? 27.6 : 24.1, y1: k % 2 ? 29.9 : 26.6, rows: 2 })), { t: whiteS, trim: 0 }); F.box(P, -h, h, 27, 27.25, -0.2, 0.2, white); F.box(P, -h, h, 30.5, 31, -0.4, 0.45, white); });
  flat(geo, back, B + 30.8, [0.32, 0.32, 0.31]); const inn = ring([44.2, 940], [44.2, 908], [53, 908], [53, 940]); inn.forEach((_, i) => { const { F, h } = side(geo, inn, i, B); plain(F, h, 30.5, 34.9, white); if (!i) for (let k = 0; k < 8; k++) glassQuad(F, -h + 0.6 + k * 3.95, -h + 3.9 + k * 3.95, 31.7, 34, 0.02); }); flat(geo, inn, B + 34.9, [0.32, 0.32, 0.31]);
  { const { F } = facing(geo, at(42.6, 872.6), B, -0.75, 0.66); F.lathe("opGlass", 0, 0, [[2.9, 23.2], [2.9, 25.6]], glass, 24); for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12; F.box(P, 2.95 * Math.cos(a) - 0.06, 2.95 * Math.cos(a) + 0.06, 23.2, 25.7, 2.95 * Math.sin(a) - 0.06, 2.95 * Math.sin(a) + 0.06, white, true); } F.lathe(P, 0, 0, [[3.3, 25.6], [3.3, 25.95], [3.0, 26.0], [2.75, 27.2], [2.0, 28.5], [1.0, 29.2], [0.05, 29.4]], [0.3, 0.32, 0.33], 24); } // the corner dome, seen in the aerial photo
}
export function buildChampsNorth(geo, W) { qatar(geo, W); danemark(geo, W); lido(geo, W); lafayette(geo, W); }
