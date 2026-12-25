// Houses between Place Pigalle and Place de Clichy that the map draws as one block of one height, although parts of them are much lower.
// Each is cut along lines parallel to one of its sides; every part gets the height the IGN laser survey shows there (sampled 24 December 2026)
// and is then drawn like any other house, from its record in src/fronts/north-clichy.json.
import { PARTS, ringKey } from "./low-blocks.js";
import { side, P, SIDES, dim } from "./pr-kit.js";
import { terrain } from "./data.js";
import { GABLE } from "./clichy-blanche.js";
import { SCHOOL } from "./clichy-place.js";

const near = (p, x, z) => Math.hypot(p[0] - x, p[1] - z) < 0.3;
const flat = (ring) => { let x = 0, z = 0; return ring.flatMap(([a, b]) => { const u = Math.round(a * 100), v = Math.round(b * 100), d = [u - x, v - z]; x = u; z = v; return d; }); }; // the map stores steps in centimetres
// The part of an outline on one side of a line. ring: corners; f: one letter per side ("s" street, "x" hidden, "c" yard); cut sides get the letter `new_`.
function clip(ring, f, on, new_) {
  const R = [], F = []; const n = ring.length;
  for (let i = 0; i < n; i++) { const a = ring[i], b = ring[(i + 1) % n], da = on(a), db = on(b);
    if (da >= -0.02) { R.push(a); F.push(db >= -0.02 ? f[i] : da < 0.02 ? new_ : f[i]); }
    if ((da > 0.02 && db < -0.02) || (da < -0.02 && db > 0.02)) { const t = da / (da - db), p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; R.push(p); F.push(da > 0 ? new_ : f[i]); } }
  return R.length > 2 ? [R, F.join("")] : null;
}
// at: first corner on the map; side: number of the side the cuts run along (0 = from the first corner); cuts: [depth to which the part reaches, its
// height, height of the roof above it, letters of the new sides: towards the street, towards the back]. The last depth is 999.
const CUT = [
  { at: [1960.88, -662.18], n: 9, side: 2, parts: [[4.1, 8.4, 0, "", "x"], [999, 16.4, 4.9, "s", ""]] }, // Folies Pigalle: a front 8.4 m high, the house 4 m behind it
  { at: [1987.5, -648.3], n: 6, side: 0, parts: [[5.6, 10.2, 0, "", "x"], [10.6, 14.1, 0, "s", "x"], [999, 20, 0, "s", ""]] }, // 9 Place Pigalle: terraces
];
// Houses whose map height is not that of their street front: for some the map gives the ridge, for others a low wing in the yard. Here the height of the
// front and of the roof above it, both from the laser survey (median half a metre behind the street wall, and the highest tenth of the house).
// First corner x and z, number of corners, front, roof. Worked out on 24 December 2026.
const HEIGHT = [[1720.8,-913.58,15,11.5,0.5], [1690.11,-875.52,6,8.2,1.4], [1688.52,-886.01,4,10.3,0], [1332.94,-907.7,8,23.9,3.8], [1366.31,-865.68,5,18.2,3.8], [1381.95,-978.22,11,14.6,1.8], [1387.14,-979.97,14,17.3,5.1], [1406.39,-1033.64,5,13,2.9], [1415.87,-1001.31,13,18.2,2.9], [1490.45,-970.64,15,25.9,1.5], [1500.87,-839.22,18,19.8,1.5], [1503.05,-982.35,19,23.3,4.0], [1514.08,-897.13,19,24.3,4.1], [1514.76,-993.65,11,20.9,2.0], [1514.76,-993.65,18,22.7,3.5], [1528.03,-891.55,10,21.1,7.9], [1543.66,-959.79,15,22.1,3.4], [1545.88,-863.4,13,21,6.8], [1548.57,-1018.14,19,19.8,6.1], [1555.53,-951.59,8,22.1,3.5], [1561.05,-925.54,5,18.5,2.0], [1566.74,-809.17,12,17.6,5.5], [1567.85,-879.39,12,16.3,4.0], [1573.76,-830.13,10,18.2,3.7], [1574.11,-859.94,4,17.8,1.5], [1580.15,-855.79,7,13.5,1.3], [1583.34,-833.31,11,18.4,3.4], [1587.71,-872.36,9,13.2,1.9], [1602.29,-839.68,17,19.1,2.5], [1604.94,-786.19,12,19.1,3.4], [1608.1,-827.22,10,19.1,2.9], [1608.14,-799.22,4,19,3.3], [1608.59,-805.22,6,19,3.3], [1617.31,-861.8,7,21.1,0.2], [1640.49,-769.99,4,18.5,2.1],  [1652.87,-819.9,7,19.0,2.5], [1654.16,-797.91,10,19.5,1.5], [1654.63,-789.41,26,15.5,1.2], [1657.66,-773.83,15,13.9,6.8], [1658.99,-782.95,16,13.1,5.6], [1690.94,-919.13,4,15.2,1.1], [1690.94,-919.13,9,13.4,4.3], [1692.96,-787.33,16,21.7,4.0], [1700.23,-932.91,4,15.4,1.7], [1708.19,-807.67,10,24.4,6.8], [1710.49,-796.58,7,12.7,0.2], [1713,-818.01,14,18.6,6.8], [1715.67,-1129.77,10,19.7,2.7], [1718.36,-1167.3,11,21.8,4.2], [1720.13,-862.17,4,28.5,0], [1726.6,-877.83,7,20.7,0.4], [1729.1,-949.96,5,15.5,1.9], [1731.06,-894.47,8,17.4,1.8], [1731.06,-894.47,16,12.8,2.7], [1732.68,-928.49,10,13.3,1.3], [1738.69,-1129.06,21,15.6,6.8], [1740.36,-931.15,6,15.3,1.7], [1740.74,-898.25,13,15.2,3.8], [1741.15,-695.13,16,16,4.2], [1743.94,-921.88,10,16,1.1], [1746.54,-802.99,11,20.2,3.9], [1747.97,-870.31,9,19.9,1.8], [1749.55,-849.12,4,22.5,0.8], [1757.06,-859.78,10,17.2,9], [1758.53,-887.8,6,13.9,2.2], [1761.09,-881.12,6,14.8,5.7], [1761.69,-1141.36,13,6.6,3.1], [1763.98,-906.05,39,16.5,1.5], [1770.98,-1131.73,6,12.6,0.3], [1773.64,-732.81,20,19.3,3.4], [1774.15,-909.93,12,16.1,0.2], [1789.05,-755.34,20,13.6,2.8], [1803.33,-735.36,8,15.7,6.0], [1811.62,-760.63,7,21.5,5.2], [1813.3,-727.14,6,20.8,2.7], [1813.51,-772.85,9,19.1,4.3], [1815.83,-699.56,7,18.3,4.1], [1818.55,-709.38,4,17.6,4.5], [1820.84,-615.39,24,19,2.5], [1825.68,-764.85,7,18.5,4.3], [1828.3,-596.15,19,15.8,7.6], [1830.96,-719.89,6,16.6,6.4], [1832.62,-749.01,17,20.6,2.7], [1847.17,-612.31,10,18.4,4.0], [1859.34,-605.21,9,18.6,3.3], [1869.99,-599,9,18.9,3.5], [1874.48,-802.07,10,12.7,1.3], [1878.09,-825.1,7,7.5,2.4], [1880.6,-693.11,17,18.6,3.5], [1880.64,-592.79,8,19.1,3.4], [1885.17,-637.74,9,18.8,2.5], [1890.64,-807.7,12,17.1,2.9], [1891.53,-737.5,19,24.1,1.5], [1896.79,-635.83,11,18.2,3.0], [1898.2,-872.57,17,8.2,3.4], [1900.19,-837.89,10,17.5,3.2], [1905.2,-610.6,14,17.9,2.3], [1907.27,-697.53,10,17.5,3.7], [1910.21,-704.35,5,17.6,2.8], [1913.56,-687.28,8,11.7,8.6], [1913.94,-820.3,10,6.3,3.6], [1915.64,-701.9,10,10.3,3.6], [1919.04,-725.03,4,12.7,1.2], [1919.87,-792.85,10,19,3.1], [1922.31,-669.45,19,11.7,3.6], [1927,-789.71,7,17.7,1.3], [1930.61,-669.92,4,20.5,2.4], [1940.11,-670.5,10,18.4,4.5], [1941.68,-697.92,7,18,3.1], [1948.4,-695.57,10,15.9,2.9], [1950.6,-671.19,16,18.5,4.5], [1952.98,-709.71,10,20.1,2.0], [1953.04,-810.13,5,18,1], [1963.02,-657.19,8,17.2,4.7], [1965.65,-820.64,17,17.2,2.2], [1972.18,-781.28,12,11.9,1.2], [1973.47,-747.39,4,15.6,2.3], [1990.26,-760.63,4,19,0.5], [2001.84,-775.13,7,12.4,2.5], [2003.84,-787.65,10,16.2,4.4], [2004.2,-756.15,4,14.0,0.6], [2007.45,-607.16,9,17.8,4.3], [2007.56,-641.97,7,19.7,1.7], [2012.17,-593.9,4,18.1,4.3], [2028.88,-818.67,6,15.8,6.1], [2033.19,-627.68,6,20.5,3.3], [2033.19,-627.68,6,21.4,5.8], [2039.9,-602.13,5,10.8,3.4], [2039.9,-602.13,10,17.9,0.8], [2043.08,-592.86,6,17,1.9], [2047.58,-724.11,5,16.8,2.2], [2049.07,-773.13,8,15.1,3.5], [2051.99,-758.75,13,17.5,2.5], [2056.54,-788.69,7,18.8,1.5], [2065.75,-788.27,10,15,2.6], [2067.36,-798.99,17,17.6,4.2], [2069.23,-765.7,6,18.5,3.7], [2072.45,-752.32,10,18.5,4.2], [2077.63,-671.46,31,16.8,0.3], [2089.09,-713.06,31,18.9,3.8], [2092.39,-736.59,23,19.2,3.8], [2124.13,-661.14,5,20.6,2.6], [2128.64,-731.39,13,22.2,0.9], [2152.08,-727.89,12,20,3.4], [2155.56,-706.21,11,22.3,3.1], [2169.72,-651.12,18,13.1,2.6]];
// Outlines drawn afresh: first corner and number of corners on the map, new outline, one letter per side, front height, roof above it.
const REDRAW = [
  { at: [1650.67, -832.08], n: 7, ring: GABLE, f: "ssxxs", h: 10.4, rt: 0.4 }, // 3 Place Blanche: the map splits its ground floor off as a block 1 m deep
];
const LETTERS = [ // walls the map takes for party walls because a low front stands before them
  { at: [1426.5, -1077.6], n: 20, f: "pppppcvvvcssssssssss" }, // the hotel behind the arcades of Rue Caulaincourt
];
export function cutBlocks(D, unflat) {
  for (const c of LETTERS) { const b = D.bld.find((q) => q.r[0].length === c.n * 2 && near(unflat(q.r[0])[0], ...c.at)); if (b) { b.f = [c.f, ...b.f.slice(1)]; delete b.ph; } }
  { const k = D.bld.findIndex((q) => q.r[0].length === 40 && near(unflat(q.r[0])[0], 1379.6, -879.6)); if (k >= 0) { const b = D.bld[k]; D.bld.splice(k, 1, ...SCHOOL.map((c) => { const e = { ...b, r: [flat(c.ring)], f: [c.f], h: Math.round(c.h * 10), rt: Math.round(c.rt * 10), rf: 1 }; delete e.ph; delete e.hf; const i = c.front ?? 0, p = c.ring[i], q = c.ring[i + 1], g = terrain((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) - Math.min(...c.ring.map((v) => terrain(...v))); PARTS.set(ringKey(unflat(e.r[0])), c.h + g); return e; })); } } // the school: tower 21 m, wings 18, front 9, pavilion 16
  for (const c of REDRAW) { const b = D.bld.find((q) => q.r[0].length === c.n * 2 && near(unflat(q.r[0])[0], ...c.at)); if (!b) continue; b.r = [flat(c.ring)]; b.f = [c.f]; b.rt = Math.round(c.rt * 10); delete b.ph; const g = c.ring.map((p) => terrain(...p)); PARTS.set(ringKey(unflat(b.r[0])), c.h + g[0] - Math.min(...g)); }
  const at = new Map(HEIGHT.map((h) => [Math.round(h[0]) + "," + Math.round(h[1]), []])); for (const h of HEIGHT) at.get(Math.round(h[0]) + "," + Math.round(h[1])).push(h);
  for (const b of D.bld) { const rows = at.get(Math.round(b.r[0][0] / 100) + "," + Math.round(b.r[0][1] / 100)); if (!rows) continue; const o = unflat(b.r[0]), h = rows.find((q) => q[2] === o.length && near(o[0], q[0], q[1])); if (!h) continue;
    const sides = o.filter((p, i) => b.f[0][i] === "s" || b.f[0][(i + o.length - 1) % o.length] === "s"), foot = sides.length ? sides.reduce((a, p) => a + terrain(p[0], p[1]), 0) / sides.length - Math.min(...o.map((p) => terrain(p[0], p[1]))) : 0;
    b.rt = Math.round(h[4] * 10); PARTS.set(ringKey(o), h[3] + foot); }
  for (const c of CUT) {
    const k = D.bld.findIndex((b) => b.r[0].length === c.n * 2 && near(unflat(b.r[0])[0], ...c.at)); if (k < 0) continue;
    const b = D.bld[k], o = unflat(b.r[0]), p = o[c.side], q = o[(c.side + 1) % o.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); let n = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
    const mid = o.reduce((a, v) => a + (v[0] - p[0]) * n[0] + (v[1] - p[1]) * n[1], 0); if (mid < 0) n = [-n[0], -n[1]]; // inwards
    const deep = (v) => (v[0] - p[0]) * n[0] + (v[1] - p[1]) * n[1], out = []; let from = -99;
    for (const [to, h, rt, front, back] of c.parts) {
      let part = [o, b.f[0]]; if (from > 0) part = clip(part[0], part[1], (v) => deep(v) - from, front); if (part && to < 999) part = clip(part[0], part[1], (v) => to - deep(v), back); from = to; if (!part) continue;
      let [r, f] = part, s = 0; while (s < r.length && (PARTS.has(ringKey([r[s], ...Array(r.length - 1)])) || out.some((e) => near(e.first, ...r[s])))) s++; s %= r.length; r = [...r.slice(s), ...r.slice(0, s)]; f = f.slice(s) + f.slice(0, s);
      const e = { ...b, r: [flat(r)], f: [f], h: Math.round(h * 10), rt: Math.round(rt * 10) }; delete e.ph; PARTS.set(ringKey(unflat(e.r[0])), h); out.push({ first: r[0], e });
    }
    D.bld.splice(k, 1, ...out.map((q) => q.e));
  }
}

// ---------- hand-made parts of these fronts ----------
const rnd = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
export function plant(geo, x, y, z, size, seed, kind = "leafCard", t = [0.4, 0.5, 0.3]) { // two crossed sprays of leaves (or, kind "bloom", stems in flower)
  const g = geo(x, z, kind), k = Math.floor(rnd(seed + 5) * 4), uv = kind === "bloom" ? [k / 4, (k + 1) / 4, 0, 1] : [0, 1, 0, 1], a = rnd(seed) * Math.PI;
  for (const o of [0, Math.PI / 2]) { const c = Math.cos(a + o) * size, s = Math.sin(a + o) * size; g.quad([x - c, y, z - s], [x + c, y, z + s], [x + c, y + size * 1.7, z + s], [x - c, y + size * 1.7, z - s], [0, 1, 0], uv, t.map((v) => v * 0.6), t); }
}
const FOLIES = [[1960.88, -662.18], [1960.3, -671.87], [1973.3, -672.68], [1984.58, -662.77], [1983.13, -656.96], [1975.6, -648.7]], BIO = [[1987.5, -648.3], [1993.32, -646.55], [1999.47, -629.3], [1976.8, -636.61]];
export function buildPigalleHouses(geo, W, uvs) {
  // Folies Pigalle, 11 Place Pigalle. Photos of July 2024 and January 2025: orange-red ground floor with iron shutters, black boards above, the name in
  // black iron letters on the edge of the terrace. Heights: laser 8.4 for the terrace, the rest read off the photos (about half a metre either way).
  { const m = [(FOLIES[2][0] + FOLIES[3][0]) / 2, (FOLIES[2][1] + FOLIES[3][1]) / 2], base = terrain(m[0], m[1]) + 0.12, { F, h } = side(geo, FOLIES, 2, base), red = [0.56, 0.075, 0.028], black = [0.012, 0.012, 0.014], edge = [0.03, 0.03, 0.033], grey = [0.2, 0.205, 0.21];
    const sign = (id, x0, x1, y0, y1, z, t = [0.8, 0.8, 0.8]) => F.quad("pgSign", [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1], t, uvs[id]);
    F.box(P, -h, h, -0.9, 3.25, 0, 0.1, red); for (const [a, b, y] of [[-5.2, -3.7, 2.7], [-2.1, 0.9, 2.75]]) { F.box(P, a, b, -0.4, y, 0.1, 0.12, grey); for (let q = 0.1; q < y; q += 0.13) F.quad(P, [a, q, 0.125], [b, q, 0.125], [b, q + 0.035, 0.125], [a, q + 0.035, 0.125], [0, -0.5, 0.85], dim(grey, 0.45)); F.box(P, a - 0.08, b + 0.08, y, y + 0.22, 0.1, 0.26, red); }
    F.box(P, 2.6, 4.4, -0.4, 2.5, 0.1, 0.13, dim(red, 0.72)); F.box(P, 3.47, 3.53, -0.2, 2.45, 0.13, 0.14, black);
    F.box(P, h - 0.45, h, 3.25, 7.4, 0, 0.14, red); // the red edge towards Rue Duperré
    F.box(P, -h, h - 0.45, 3.25, 6.3, 0, 0.16, black); F.box(P, -h - 0.1, h - 0.35, 6.3, 6.42, 0, 0.75, edge); F.box(P, -h, h - 0.45, 6.42, 11.1, 0, 0.3, black, true); F.box(P, -h - 0.08, h - 0.37, 11.1, 11.2, -0.05, 0.36, edge, true);
    F.quad(P, [-h, 6.42, 0.72], [h - 0.5, 6.42, 0.72], [h - 0.5, 7.5, 0.45], [-h, 7.5, 0.45], [0, 0.25, 0.97], black); sign("night", -h + 1.2, h - 2.0, 6.5, 7.42, 0.735);
    for (const x of [-h - 0.05, h - 0.45]) { F.box(P, x, x + 0.1, 6.42, 11.4, -0.9, 0.3, edge, true); for (let y = 6.7; y < 11.2; y += 0.42) F.box(P, x - 0.01, x + 0.11, y, y + 0.05, -0.9, 0.32, [0.07, 0.07, 0.075]); }
    sign("folie", -1.9, 2.5, 8.05, 9.65, 0.32, [0.85, 0.85, 0.85]);
    sign("folies", -h + 0.2, h - 1.3, 11.55, 13.35, 0.16, [0.9, 0.9, 0.9]); sign("folies", -h + 0.2, h - 1.3, 11.55, 13.35, 0.02, [0.5, 0.5, 0.5]); for (let x = -h + 0.6; x < h - 1.2; x += 1.45) F.box(P, x - 0.03, x + 0.03, 11.1, 13.2, -0.12, -0.06, edge, true); for (const y of [11.75, 13.0]) F.box(P, -h + 0.2, h - 1.3, y, y + 0.05, -0.06, 0, edge, true); }
  // 9 Place Pigalle: beds of plants along the two terraces and round the great window (photos b8d918d6, 42c498bb)
  { const base = terrain(1990.4, -647.4) + 0.12, S = side(geo, BIO, 0, base), F = S.F, h = S.h, seedling = (x, y, z, i, s) => { const p = F.L(x, y, z); plant(geo, p[0], p[1], p[2], s, i, "leafCard", [[0.36, 0.44, 0.24], [0.5, 0.52, 0.28], [0.3, 0.38, 0.24]][i % 3]); };
    F.box(P, -1.45, 1.45, 5.1, 8.7, 0.02, 0.38, [0.035, 0.036, 0.038]); F.quad("opGlass", [-1.15, 5.4, 0.4], [1.15, 5.4, 0.4], [1.15, 8.4, 0.4], [-1.15, 8.4, 0.4], [0, 0, 1], [0.07, 0.085, 0.09]);
    for (let i = 0; i < 16; i++) seedling(-h + 0.3 + ((2 * h - 0.6) * i) / 15, 10.05, -0.5 - rnd(i) * 0.5, i, 0.36 + 0.2 * rnd(i + 3)); for (let i = 0; i < 20; i++) seedling(-h - 1.5 + ((2 * h + 3) * i) / 19, 13.95, -6.1 - rnd(i) * 0.4, i + 40, 0.4 + 0.2 * rnd(i + 9)); }
  // Bouillon Pigalle, 22 Boulevard de Clichy: a navy arcade two storeys high with plants hanging from the gallery (photos 6e8a565a, 55bab293, August 2025)
  { const R = [[2004.7, -733.5], [2024.2, -728.6]], A = R[0], q = R[1], l = Math.hypot(q[0] - A[0], q[1] - A[1]), S = side(geo, [A, q, [q[0], q[1] - 9], [A[0], A[1] - 9]], 0, terrain((A[0] + q[0]) / 2, (A[1] + q[1]) / 2) + 0.12), F = S.F, h = S.h, navy = [0.013, 0.018, 0.04], gold = [0.42, 0.24, 0.07], z = 0.24;
    for (let k = 0; k < 4; k++) { const x0 = -h + 0.05 + k * 3.52, x1 = x0 + 3.52, a = x0 + 0.32, b = x1 - 0.32, m = (a + b) / 2, r = (b - a) / 2, spring = 4.7, rise = 1.25, top = 6.5, arc = (t) => [m - r * Math.cos(t), spring + rise * Math.sin(t)];
      F.box(P, x0, a, -0.6, top, 0.06, z, navy); F.box(P, b, x1, -0.6, top, 0.06, z, navy); for (let i = 0; i < 10; i++) { const u = arc((Math.PI * i) / 10), v = arc((Math.PI * (i + 1)) / 10); F.quad(P, [u[0], u[1], z], [v[0], v[1], z], [v[0], top, z], [u[0], top, z], [0, 0, 1], navy); F.quad(P, [u[0], u[1] - 0.09, z + 0.01], [v[0], v[1] - 0.09, z + 0.01], [v[0], v[1], z + 0.01], [u[0], u[1], z + 0.01], [0, 0, 1], gold); }
      F.quad("opGlass", [a, 3.3, 0.12], [b, 3.3, 0.12], [b, top - 0.2, 0.12], [a, top - 0.2, 0.12], [0, 0, 1], [0.05, 0.05, 0.045]);
      F.box(P, a, b, 3.35, 3.75, 0.1, 0.34, [0.09, 0.05, 0.025]); for (let x = a + 0.08; x < b; x += 0.16) F.box(P, x - 0.012, x + 0.012, 3.75, 4.75, 0.28, 0.3, [0.02, 0.02, 0.022]); F.box(P, a, b, 4.73, 4.78, 0.26, 0.32, [0.02, 0.02, 0.022]);
      for (let i = 0; i < 9; i++) { const p = F.L(a + 0.15 + ((b - a - 0.3) * i) / 8, 2.95 + 0.25 * rnd(i + k * 9), 0.36); plant(geo, p[0], p[1], p[2], 0.34 + 0.16 * rnd(i * 3 + k), i + k * 9, "leafCard", [[0.36, 0.42, 0.18], [0.46, 0.44, 0.2]][i % 2]); } } }
}
