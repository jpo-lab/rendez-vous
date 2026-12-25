// Rue Saint-Roch and Rue de la Sourdière, what stands before and on the house fronts: bollards, railings, the garden stairs of the church beside La Cordonnerie,
// hanging signs, the Suzuki by number 19 and the place of the dachshund. The fronts themselves: src/fronts/saint-roch.json. Seen on Panoramax pictures of 2023 to 2025.
// u: metres from Rue Saint-Honoré going north, v: metres from the middle of the street, east positive.
import { terrain } from "./data.js";
import { eggFrame, rgb, dim, P, SIDES, PI } from "./egg-kit.js";
import { DOOR19 } from "./saint-roch-19.js";
import { TABLE } from "./stand-tora.js";
import { drawJimny } from "./jimny.js";

const ROCH = { O: [1609.6, 1232.3], D: [0.4, -0.9165] }, SOUR = { O: [1584.7, 1212.5], D: [0.4335, -0.9012] };
const at = (s, u, v) => [s.O[0] + u * s.D[0] - v * s.D[1], s.O[1] + u * s.D[1] + v * s.D[0]], uv = (s, x, z) => { const a = x - s.O[0], b = z - s.O[1]; return [a * s.D[0] + b * s.D[1], -a * s.D[1] + b * s.D[0]]; };
const iron = [0.02, 0.021, 0.024], bark = rgb("#3a2519"), stone = rgb("#b3a386"), JIMNY = [56.9, -2.55];
// No car from the parking list on the Suzuki, before number 19, in Rue de la Sourdière before Stand Tora.
export const rochKerb = (x, z) => { const [u, v] = uv(ROCH, x, z), [a, b] = uv(SOUR, x, z); return (u > 51 && u < 74 && v > -4.5 && v < -0.3) || (a > 34 && a < 48 && Math.abs(b) < 3.5); };

const KERB = [[0, 1.45], [17, 1.57], [27, 1.7], [31, 2.52], [58, 2.94], [78, 3.25], [96, 3.37], [139, 3.36], [148, 3.31], [168, 3.47], [197, 3.8]]; // east kerb of Rue Saint-Roch
const along = (L, u) => { let i = 0; while (i < L.length - 2 && L[i + 1][0] < u) i++; const [a, b] = [L[i], L[i + 1]]; return a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]); };

export function buildRochStreets(geo, W) {
  const F = eggFrame((k) => geo(1629, 1175, k), [0, 0], [0, 1], 0), up = (x, z) => terrain(x, z) + (W.liftAt(x, z) || 0.12); // one frame for the street furniture: x, z of the city
  const wall = (key) => { const w = W.generic.find((q) => q.key === key); if (!w) return null; const y = up((w.A[0] + w.B[0]) / 2 + w.n[0] * 0.3, (w.A[1] + w.B[1]) / 2 + w.n[1] * 0.3); return { F: eggFrame((k) => geo(...w.B, k), w.B, w.n, y), w }; };
  // ---------- bollards: ribbed post with a ball, about every three metres on the kerb ----------
  const post = (s, u, v) => { const [x, z] = at(s, u, v), y = up(x, z); F.lathe(P, x, z, [[0.052, y - 0.1], [0.05, y + 0.12], [0.036, y + 0.16], [0.032, y + 0.88], [0.043, y + 0.9], [0.028, y + 0.93], [0.028, y + 0.96], [0.047, y + 0.995], [0.047, y + 1.03], [0.026, y + 1.065], [0.003, y + 1.075]], iron, 8); W.colliders.addSeg(x, z, x, z, "t", 0.05); };
  for (let u = 12; u < 197; u += 3.05) post(ROCH, u, along(KERB, u) + 0.17);
  for (let u = 9.5; u < 51; u += 2.95) if (!(u > 34 && u < 39) && !(u > 43.3 && u < 46.7)) post(ROCH, u, -2.4); post(ROCH, 182, -0.55); post(ROCH, 185, -0.55);
  for (let u = 10; u < 101; u += 2.9) if (u < 93.5) { post(SOUR, u, -1.84); post(SOUR, u + 0.7, 1.98); }
  // ---------- railings with a cross ----------
  const rail = (s, u, v) => { const [ax, az] = at(s, u - 0.75, v), [bx, bz] = at(s, u + 0.75, v), ya = up(ax, az), yb = up(bx, bz); for (const [x, z, y] of [[ax, az, ya], [bx, bz, yb]]) F.box(P, x - 0.035, x + 0.035, y - 0.1, y + 1, z - 0.035, z + 0.035, iron, true); for (const [p, q] of [[0.95, 0.95], [0.3, 0.3], [0.3, 0.95], [0.95, 0.3]]) F.tube(P, [[ax, ya + p, az, 0.02], [bx, yb + q, bz, 0.02]], iron, 4); W.colliders.addSeg(ax, az, bx, bz, "t", 0.05); };
  for (const u of [107, 111.8, 116.6, 121.4, 126.2, 131]) rail(ROCH, u, -2.6); for (const u of [157, 161.5, 166, 170.5, 175, 179]) rail(ROCH, u, -0.65);

  // ---------- east side, between number 18 bis and La Cordonnerie: green shed, flower bed, stairs and terrace of the parish garden ----------
  { const O = at(ROCH, 62.7, 4.5), n = [ROCH.D[1], -ROCH.D[0]], y = up(O[0] + n[0] * 0.5, O[1] + n[1] * 0.5) - 0.02, G = eggFrame((k) => geo(...O, k), O, n, y), dk = rgb("#1d3a30"), R = 14.05, q = (a, b, c, d, N, t) => G.wall(a, b, c, d, N, t);
    // shed
    G.box(P, 0.05, 3.1, -0.45, 2.05, -2.2, 0, dk, true); for (let x = 0.2; x < 3; x += 0.24) G.box(P, x, x + 0.02, 0.05, 2, 0, 0.015, dim(dk, 0.5)); G.box(P, 1.1, 1.14, 0, 2, 0, 0.03, dim(dk, 0.35)); G.quad(P, [-0.02, 2, 0.22], [3.25, 2, 0.22], [3.25, 2.75, -2.3], [-0.02, 2.75, -2.3], [0, 0.96, 0.28], rgb("#4b5551")); G.box(P, -0.02, 3.25, 1.94, 2, 0.18, 0.22, dim(dk, 0.7)); for (const x of [0.05, 3.1]) G.quad(P, [x, 2, 0], [x, 2, -2.2], [x, 2.7, -2.2], [x, 2.05, 0], [x > 1 ? 1 : -1, 0, 0], dk);
    // retaining wall: low before the flower bed, then rising with the stairs to the terrace
    const lo = [3.2, 6.9, 10, R], hi = [0.62, 0.62, 1.78, 1.78], tone = stone; for (let i = 0; i < 3; i++) { q([lo[i], -0.3, 0], [lo[i + 1], -0.3, 0], [lo[i + 1], hi[i + 1], 0], [lo[i], hi[i], 0], [0, 0, 1], tone); const s = (hi[i + 1] - hi[i]) / (lo[i + 1] - lo[i]), e = 0.05; G.quad(P, [lo[i], hi[i] + 0.1, e], [lo[i + 1], hi[i + 1] + 0.1, e], [lo[i + 1], hi[i + 1] + 0.1, -0.32], [lo[i], hi[i] + 0.1, -0.32], [0, 1, 0.1 - s * 0.1], dim(tone, 1.12)); G.quad(P, [lo[i], hi[i] - 0.05, e], [lo[i + 1], hi[i + 1] - 0.05, e], [lo[i + 1], hi[i + 1] + 0.1, e], [lo[i], hi[i] + 0.1, e], [0, 0, 1], tone); }
    for (let r = 0; r < 6; r++) for (let x = lo[0] + (r % 2) * 0.45; x < R - 0.1; x += 0.9) { const h = x < 6.9 ? 0.62 : x < 10 ? 0.62 + (x - 6.9) * 0.374 : 1.78, y0 = r * 0.3 - 0.02; if (y0 + 0.3 < h) { G.box(P, x, x + 0.012, y0, y0 + 0.3, 0, 0.004, dim(tone, 0.62)); if (r) G.box(P, x, Math.min(R, x + 0.9), y0 - 0.006, y0 + 0.006, 0, 0.004, dim(tone, 0.62)); } } // joints
    G.disc(P, 10.9, 1.08, 0.012, 0.25, dim(tone, 1.15), 18); G.disc(P, 10.9, 1.08, 0.016, 0.18, [0.01, 0.01, 0.01], 18); for (const x of [-0.07, 0, 0.07]) G.box(P, 10.9 + x - 0.008, 10.9 + x + 0.008, 0.92, 1.24, 0.016, 0.026, iron);
    G.quad(P, [3.1, 0.5, 0], [6.9, 0.5, 0], [6.9, 0.5, -3], [3.1, 0.5, -3], [0, 1, 0], [0.09, 0.065, 0.045]); for (let i = 0; i < 8; i++) { const a = 6.9 + i * 0.39, h = 0.62 + i * 0.145; G.box(P, a, a + 0.39, 0.2, h, -1.5, -0.3, dim(tone, 0.95 + (i % 2) * 0.05), true); } G.quad(P, [10, 1.78, 0], [R, 1.78, 0], [R, 1.78, -4], [10, 1.78, -4], [0, 1, 0], dim(tone, 0.9)); q([6.9, -0.3, -1.5], [10, -0.3, -1.5], [10, 1.78, -1.5], [6.9, 1.4, -1.5], [0, 0, 1], dim(tone, 0.8));
    // iron railing, hydrangeas, parasol and café chairs
    const H = (x) => (x < 6.9 ? 0.72 : x < 10 ? 0.72 + (x - 6.9) * 0.374 : 1.88); for (let x = 3.3; x < R; x += 0.17) G.box(P, x - 0.008, x + 0.008, H(x), H(x) + (x < 6.9 ? 0.75 : 0.92), -0.14, -0.124, iron); for (const [a, b] of [[3.2, 6.9], [6.9, 10], [10, R]]) for (const k of [0.1, a < 6 ? 0.68 : 0.88]) G.beam(P, a, H(a + 0.001) + k, b, H(b - 0.001) + k, 0.03, -0.15, -0.115, iron);
    let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 46; i++) { const x = 3.6 + rnd() * 3.1, h = 0.7 + rnd() * 1.05, r = 0.16 + rnd() * 0.12, g = 0.7 + rnd() * 0.7; G.ball(P, x, h, -0.55 - rnd() * 0.9, r, r * 0.85, r, [0.05 * g, 0.12 * g, 0.035 * g], 9, 6); } for (let i = 0; i < 26; i++) { const r = 0.07 + rnd() * 0.05; G.ball(P, 3.7 + rnd() * 2.9, 1 + rnd() * 0.9, -0.3 - rnd() * 0.45, r, r, r, [0.62, 0.63, 0.55], 8, 5); }
    const cx = 12.1, cz = -1.55, red = rgb("#8c3a2c"); G.lathe(P, cx, cz, [[0.03, 1.78], [0.03, 4.4]], [0.3, 0.22, 0.14], 6); for (let i = 0; i < 8; i++) { const a = (i * PI) / 4, b = ((i + 1) * PI) / 4, m = (a + b) / 2, r = 1.65, p = (t, y, k = r) => [cx + k * Math.cos(t), y, cz + k * Math.sin(t)]; G.quad(P, p(a, 3.75), p(b, 3.75), [cx, 4.42, cz], [cx, 4.42, cz], [Math.cos(m) * 0.35, 0.93, Math.sin(m) * 0.35], dim(red, 0.85 + (i % 2) * 0.2)); G.quad(P, p(a, 3.6), p(b, 3.6), p(b, 3.75), p(a, 3.75), [Math.cos(m), 0, Math.sin(m)], red); }
    for (const [x, z] of [[11.1, -0.9], [13.1, -1]]) { G.lathe(P, x, z, [[0.18, 1.8], [0.02, 1.83], [0.02, 2.5], [0.3, 2.51], [0.3, 2.54], [0.005, 2.54]], iron, 9); for (const s of SIDES) { G.box(P, x + s * 0.55 - 0.2, x + s * 0.55 + 0.2, 2.2, 2.24, z - 0.2, z + 0.2, iron, true); G.box(P, x + s * 0.75 - 0.015, x + s * 0.75 + 0.015, 2.2, 2.66, z - 0.2, z + 0.2, iron, true); for (const a of SIDES) for (const b of SIDES) G.box(P, x + s * 0.55 + a * 0.18 - 0.01, x + s * 0.55 + a * 0.18 + 0.01, 1.78, 2.2, z + b * 0.18 - 0.01, z + b * 0.18 + 0.01, iron); } }
    const a = G.L(0, 0, -0.1), b = G.L(R, 0, -0.1); W.colliders.addSeg(a[0], a[2], b[0], b[2], "wall"); }

  // ---------- on the fronts ----------
  const blade = (G, id, x, y0, y1, z0, z1, frame = iron) => { G.box(P, x - 0.035, x + 0.035, y0 - 0.02, y1 + 0.02, z0 - 0.02, z1 + 0.02, frame, true); G.signOn(id, [x - 0.04, y0, z0], [x - 0.04, y0, z1], [x - 0.04, y1, z1], [x - 0.04, y1, z0], [-1, 0, 0]); G.signOn(id, [x + 0.04, y0, z1], [x + 0.04, y0, z0], [x + 0.04, y1, z0], [x + 0.04, y1, z1], [1, 0, 0]); for (const y of [y0 + 0.1, y1 - 0.1]) G.box(P, x - 0.012, x + 0.012, y - 0.012, y + 0.012, 0, z0, frame, true); };
  const dark = (G, w, h, holes, t) => { let x = 0; for (const [a, b, c, d] of holes) { G.box(P, x, a, 0, h, 0, 0.035, t, true); G.box(P, a, b, 0, c, 0, 0.035, t, true); if (d < h) G.box(P, a, b, d, h, 0, 0.035, t, true); x = b; } G.box(P, x, w, 0, h, 0, 0.035, t, true); }; // painted ground floor, open at the windows [left, right, low, high]
  const h = wall("16479,11346"); if (h) blade(h.F, "hotel", 1.9, 4.6, 6.3, 0.25, 0.85, rgb("#8e1f2a"));
  const p = wall("16491,11536"); if (p) for (const u of [2.1, 5.7, 8.7, 11.3]) p.F.sign("grille", u - 0.6, u + 0.6, 4.25, 6.8, 0.06, [0.5, 0.5, 0.5]); // the parish: tall barred windows
  const e = wall("16078,11711"); if (e) { const G = e.F, x0 = 7.8, x1 = 9.2, m = 8.5; // number 8: a door with fish scales behind the glass, under a crooked old beam
    for (const s of SIDES) { const a = m + s * 0.3, w = 0.22; G.sign("lattice", a - w, a + w, 0.98, 2.42, 0.03); for (const y of [0.93, 2.42]) G.box(P, a - w - 0.03, a + w + 0.03, y, y + 0.05, 0, 0.05, bark, true); for (const t of SIDES) G.box(P, a + t * (w + 0.015) - 0.018, a + t * (w + 0.015) + 0.018, 0.95, 2.45, 0, 0.05, bark, true); }
    G.beam(P, x0 - 0.9, 3.3, x1 + 0.9, 3.42, 0.26, -0.02, 0.07, dim(bark, 0.7)); G.sign("n8", m - 0.14, m + 0.14, 3.62, 3.9, 0.03); }
  const b3 = wall("15947,11852"); if (b3) dark(b3.F, 7.8, 0.95, [], [0.022, 0.023, 0.026]);
  const b13 = wall("16190,11339"); if (b13) dark(b13.F, 13.9, 3.75, [[1.65, 2.55, 1.3, 2.7], [4.7, 6.3, 1.3, 2.7], [9.25, 10.15, 1.3, 2.7]], [0.024, 0.025, 0.028]);
  const mod = wall("16300,11097"); if (mod) for (let x = 0.9; x < 20.3; x += 0.42) mod.F.box(P, x - 0.03, x + 0.03, 0.1, 3.3, 0.02, 0.14, rgb("#6a4a34"), true);
  const t = wall("16028,11811"); if (t) { const p = t.F.L(TABLE[0], 0, TABLE[1]); W.colliders.addSeg(p[0], p[2], p[0], p[2], "t", 0.12); }

  // ---------- the Suzuki, two wheels up on the kerb, nose to Rue Saint-Honoré ----------
  { const [u, v] = JIMNY, y = (du, dv, l) => { const [x, z] = at(ROCH, u + du, v + dv); return terrain(x, z) + (l ? up(x, z) - terrain(x, z) : 0); }, w = [-1.125, 1.125].map((q) => [y(q, -0.7, 1), y(q, 0.7, 0)]), mean = (w[0][0] + w[0][1] + w[1][0] + w[1][1]) / 4, roll = (w[0][1] + w[1][1] - w[0][0] - w[1][0]) / 2 / 1.4, pitch = (w[0][0] + w[0][1] - w[1][0] - w[1][1]) / 2 / 2.25, unit = (q) => { const l = Math.hypot(...q); return q.map((k) => k / l); };
    const X = unit([-ROCH.D[1], roll, ROCH.D[0]]), Z = unit([-ROCH.D[0], pitch, -ROCH.D[1]]), Y = unit([Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]]), o = at(ROCH, u, v); drawJimny((k) => geo(...o, k), { o: [o[0], mean, o[1]], x: X, y: Y, z: Z });
    const a = at(ROCH, u - 0.95, v), b = at(ROCH, u + 0.95, v); W.colliders.addSeg(...a, ...b, "car", 0.8); }
  // ---------- the dachshund: on the pavement just right of the door of number 19; its way out is the doorway ----------
  { const u = 50.7 + DOOR19, place = (q, v, look) => { const [x, z] = at(ROCH, q, v), d = [look[0] * ROCH.D[0] - look[1] * ROCH.D[1], look[0] * ROCH.D[1] + look[1] * ROCH.D[0]]; return [x, z, up(x, z), Math.atan2(-d[0], -d[1])]; }; W.dachshund = { home: place(u + 0.95, -3.2, [-0.75, 0.66]), door: place(u + 0.1, -3.72, [-1, 0.1]) }; }
}
