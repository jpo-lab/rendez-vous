// Houses of the Butte that the map draws as one block of one height although their parts differ, and fronts for walls that stand back behind a garden.
// Heights: IGN laser survey, sampled 24 December 2026. The parts are then drawn like any other house, or by hand in src/butte-walls.js.
import { PARTS, ringKey } from "./low-blocks.js";
import { RECORDS } from "./fronts/index.js";

const near = (p, q, d = 0.3) => Math.hypot(p[0] - q[0], p[1] - q[1]) < d;
const flat = (ring) => { let x = 0, z = 0; return ring.flatMap(([a, b]) => { const u = Math.round(a * 100), v = Math.round(b * 100), d = [u - x, v - z]; x = u; z = v; return d; }); }; // the map stores steps in centimetres
// at: first corner on the map, n: number of corners; parts: outline, one letter per side ("s" street, "c" yard, "x" hidden), height, height of the roof above it
export const LOW24 = [[2130.6, -1246.1], [2144.4, -1242.2], [2143.1, -1237.3], [2129.1, -1240.9]], TERRACE = [[1932.8, -1346.1], [1920, -1352], [1920.6, -1353.5], [1924.07, -1360.94], [1936.15, -1355.34], [1934.8, -1351.8]];
const CUT = [
  { at: [2170.8, -1243.2], n: 46, parts: [ // Rue Norvins 24 and its neighbours: a wing with its gable on the street, a house of one storey, a corner house and the tall rest
    [[[2112.2, -1252.3], [2107.2, -1254.6], [2111.33, -1268.45], [2114.9, -1267.4], [2114.1, -1264.5], [2115.7, -1264.2]], "scxccc", 9.8, 0.8],
    [LOW24, "cccs", 3.9, 0],
    [[[2163.8, -1240], [2161.6, -1232.6], [2158.4, -1233.4], [2159.1, -1236.9], [2158.3, -1237.2], [2160.2, -1243.4], [2164.5, -1242]], "xsvsccx", 8.3, 1],
    [[[2170.8, -1243.2], [2169.7, -1238.3], [2163.8, -1240], [2164.5, -1242], [2165.2, -1244.3], [2133.7, -1253.4], [2131.5, -1245.8], [2126.2, -1247.4], [2127.5, -1252.2], [2126.5, -1252.4], [2129.2, -1262], [2126.2, -1262.7], [2126.5, -1264], [2111.33, -1268.45], [2114, -1277.4], [2130, -1272.5], [2132.8, -1282.2], [2130.7, -1282.9], [2136.7, -1303.2], [2147.5, -1300.2], [2141.6, -1279.7], [2141.1, -1279.8], [2139.2, -1273.4], [2139.5, -1273.5], [2138.4, -1269.7], [2134.6, -1270.9], [2131.9, -1261.9], [2167.9, -1251.4], [2169.5, -1263.7], [2176.7, -1263.2], [2176.6, -1254.5], [2175.7, -1242], [2175.1, -1241.8]], "xxxcvcsvvcvcccccvcvvvvcvvccccsssx", 12.6, 1.4],
  ] },
  { at: [1932.8, -1346.1], n: 18, parts: [ // Avenue Junot: garages under a terrace, and the villa behind it
    [TERRACE, "sscxxx", 4, 0],
    [[[1936.15, -1355.34], [1924.07, -1360.94], [1924.7, -1362.3], [1927.3, -1368.2], [1930.8, -1366.7], [1931.2, -1367.3], [1932, -1367.9], [1933.5, -1368], [1934.3, -1367.6], [1935, -1366.8], [1936, -1367.3], [1938.1, -1372.8], [1941.9, -1371.6], [1940.4, -1367.4], [1938.4, -1361.7], [1936.4, -1356]], "xxcccccccccxxcxc", 15.3, 0],
  ] },
];
const SHED = [2308.1, -1157.8]; // low block beside the keeper's house of the reservoir, not to be seen in the photographs behind its green fence: 2.6 m, and not drawn
const HEIGHT = [[[2092.1, -1261.4], 4.2], [[2097.9, -1258.7], 4.2]]; // the small triangular house on Rue Norvins: 4 m by laser, 7 on the map
const FRONT = [[1968.9, -1298.6]]; // the side of the white house above the high wall of Avenue Junot
const WHITE = { wall: "render", color: "#e6e4dc", trim: "#efede6", shutters: "#b9bcb8", frame: "white", surround: false, cornice: "small", panes: 4, sure: 0.6 };
export const shed = (r) => r.length === 4 && near(r[2], SHED);
export function cutButte(D, unflat) {
  Object.assign(RECORDS, {
    "21097,-12534": { ...WHITE, ground: 4.5, up: 1, bays: 0, shutters: "none", shops: [{ x: [0, 5.5], k: "wall" }], note: "gable of a wing above a rubble wall, seen from 08d1571e and 151d3b68" },
    "19689,-12986": { ...WHITE, ground: 4, up: 2, bays: 13, shops: [{ x: [0, 60], k: "wall" }], note: "white house with grey shutters above the garden wall, seen from b3106d1c and 853efb62; its foot is hidden" },
    "19301,-13581": { ...WHITE, ground: 7, up: 2, bays: 0, shutters: "none", cornice: "none", shops: [{ x: [0, 14], k: "wall" }], note: "bare wall of the villa: its arches, balcony and gable are drawn in src/butte-walls.js" },
  });
  for (const c of CUT) {
    const k = D.bld.findIndex((b) => b.r[0].length === c.n * 2 && near(unflat(b.r[0])[0], c.at)); if (k < 0) continue; const b = D.bld[k];
    D.bld.splice(k, 1, ...c.parts.map(([r, f, h, rt]) => { const e = { ...b, r: [flat(r)], f: [f], h: Math.round(h * 10), rt: Math.round(rt * 10) }; delete e.ph; PARTS.set(ringKey(unflat(e.r[0])), h); return e; }));
  }
  for (const b of D.bld) if (b.r[0].length === 8 && Math.abs(b.r[0][0] - 231370) < 100) { const o = unflat(b.r[0]); if (shed(o)) { PARTS.set(ringKey(o), 2.6); b.h = 26; } }
  for (const b of D.bld) { const x = b.r[0][0] / 100, z = b.r[0][1] / 100; if (x < 1900 || x > 2180 || z < -1400 || z > -1180) continue; const o = unflat(b.r[0]);
    for (const [q, h] of HEIGHT) if (o.some((p) => near(p, q))) PARTS.set(ringKey(o), h);
    for (const q of FRONT) o.forEach((p, i) => { const e = o[(i + 1) % o.length]; if (b.f[0][i] === "v" && near([(p[0] + e[0]) / 2, (p[1] + e[1]) / 2], q, 1.5)) b.f[0] = b.f[0].slice(0, i) + "s" + b.f[0].slice(i + 1); }); }
}
