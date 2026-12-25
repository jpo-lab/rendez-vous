// The underpass of Avenue du Général Lemonnier, below the terrace of the Tuileries: from the end of Pont Royal to Rue de Rivoli.
// Shapes, heights and the streets below ground. Sources and evidence: references/lemonnier.md. Drawn by src/lemonnier-draw.js.
// World metres (x east, z south, y up). No drawing library here: src/peripherique.js hands its questions about this place on to this file.

// The one switch: false takes the tunnel, its ramps and everything that goes with them out of the game again.
export const LEMONNIER = true;

// ---------- plan (walls from the City of Paris survey, rounded to a centimetre) ----------
// s runs along the tunnel from the south mouth (0) to the north mouth (LEN), o to the east of its middle line.
const SW = [1503.7, 1596.41], SE = [1515.78, 1602.13], NW = [1575.74, 1443.71], NE = [1587.84, 1449.58];
const MS = [(SW[0] + SE[0]) / 2, (SW[1] + SE[1]) / 2], MN = [(NW[0] + NE[0]) / 2, (NW[1] + NE[1]) / 2];
export const LEN = Math.hypot(MN[0] - MS[0], MN[1] - MS[1]);
const AX = (MN[0] - MS[0]) / LEN, AZ = (MN[1] - MS[1]) / LEN;
export const so = (x, z) => { const a = x - MS[0], b = z - MS[1]; return [a * AX + b * AZ, -a * AZ + b * AX]; };
export const at = (s, o) => [MS[0] + AX * s - AZ * o, MS[1] + AZ * s + AX * o];
// the two side walls, south to north; on the east side the hall where the car park opens
export const WEST = [SW, [1535.85, 1529.8], [1557.44, 1484.9], [1561.33, 1476.9], [1564.98, 1468.78], [1568.38, 1460.56], [1571.73, 1452.35], NW].map((p) => so(...p));
export const EAST = [SE, [1518.83, 1596], [1522.46, 1590.19], [1526.64, 1584.76], [1530.44, 1580.22], [1533.83, 1575.37], [1536.76, 1570.23], [1538.04, 1568], [1539.68, 1566.03], [1541.64, 1564.36], [1543.88, 1563.2], [1547.52, 1562.19], [1551.65, 1562.24], [1557.6, 1564.53],
  [1567.67, 1545.28], [1565.19, 1543.74], [1563, 1541.8], [1561.17, 1539.53], [1559.74, 1536.98], [1558.73, 1534.2], [1558.21, 1531.24], [1558.21, 1528.24], [1558.73, 1525.28], [1561.87, 1517.66], [1565.34, 1510.19], [1569.14, 1502.88], [1573.65, 1492.35], [1577.4, 1481.53], [1580.35, 1470.46], [1582.17, 1463.27], [1584.67, 1456.29], NE].map((p) => so(...p));
export const GATE = 13; // EAST[GATE] to the next point: the way into the car park, closed here
export const ISLAND = [[1536.47, 1550.73], [1543.57, 1534.7], [1544.94, 1534.75], [1545.31, 1538.44], [1546.94, 1543.08], [1548, 1545.38], [1546.84, 1546.59], [1543.49, 1547.36], [1540.33, 1548.71], [1537.45, 1550.58]]; // traffic island with its three pillars
export const PILLARS = [[1543.5, 1537.8], [1545.6, 1544.6], [1538.6, 1548.2]]; // [Inference] places from the angles in one photo
for (const l of [WEST, EAST]) for (let i = 1; i < l.length; i++) l[i][0] = Math.max(l[i][0], l[i - 1][0] + 0.02); // so that every place along the tunnel has one width
const across = (l, s) => { if (s <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (s <= l[i][0]) { const a = l[i - 1], b = l[i]; return a[1] + ((b[1] - a[1]) * (s - a[0])) / (b[0] - a[0]); } return l[l.length - 1][1]; };
export const west = (s) => across(WEST, s), east = (s) => across(EAST, s);

// ---------- heights ----------
// The road: RGE ALTI on the two ramps and at the mouths; inside [Inference] from the angles in the photographs.
const KNOTS = [[-45, 34], [-37, 33.3], [-29, 32.5], [-22, 31.8], [-15, 31.15], [-7.5, 30.55], [0, 30.05], [8, 29.6], [16, 29.3], [28, 29.1], [60, 29], [LEN - 60, 29], [LEN - 28, 29.1], [LEN - 16, 29.3], [LEN - 8, 29.6], [LEN, 30.05], [LEN + 7.5, 30.5], [LEN + 16, 31.12], [LEN + 24, 31.75], [LEN + 31.5, 32.4], [LEN + 39, 33], [LEN + 46.8, 33.55]];
const SL = KNOTS.map((k, i) => { const a = KNOTS[Math.max(0, i - 1)], b = KNOTS[Math.min(KNOTS.length - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); });
export function road(s) { // a smooth curve through the knots
  let i = 0; while (i + 2 < KNOTS.length && KNOTS[i + 1][0] < s) i++; const a = KNOTS[i], b = KNOTS[i + 1], h = b[0] - a[0], t = Math.max(0, Math.min(1, (s - a[0]) / h)), u = t * t, v = u * t;
  return (2 * v - 3 * u + 1) * a[1] + (v - 2 * u + t) * h * SL[i] + (3 * u - 2 * v) * b[1] + (v - u) * h * SL[i + 1];
}
export const CEILING = 34.5, LOWEST_TOP = 34.95; // underside of the slab; the terrace above is never lower than this over the tunnel
const DEEP = 32.4; // the car counts as down in the underpass below this: the road is lower for 28 m outside each mouth, the garden above never is

// ---------- the two ramps: rectangles in the survey. u runs outwards from the mouth, v to the east ----------
export const WALL = 6.8; // half the width between the ramp walls
const ramp = (m, top, sign, side) => { const l = Math.hypot(top[0] - m[0], top[1] - m[1]); return { m, len: l, sign, dx: (top[0] - m[0]) / l, dz: (top[1] - m[1]) / l, side }; };
// side: heights of the garden along the west and the east wall, every 7.5 m from 22.5 m inside the mouth to the top end (RGE ALTI, 14 m from the middle line, where the ramps no longer blur it)
export const RAMPS = [
  ramp(MS, [1490.26, 1639.6], -1, [[35.02, 35.38], [35.02, 35.38], [35, 35.3], [34.87, 35.12], [34.8, 35.02], [34.75, 34.92], [34.65, 34.8], [34.55, 34.6], [34.5, 34.36], [34.4, 34.15]]),
  ramp(MN, [1602.2, 1404.55], 1, [[35.05, 35.35], [35.03, 35.33], [35, 35.3], [34.88, 35.08], [34.72, 34.96], [34.52, 34.72], [34.4, 34.35], [34.25, 34.05], [34.15, 33.9], [34.05, 33.82]]),
];
export function uv(r, x, z) { const a = x - r.m[0], b = z - r.m[1], u = a * r.dx + b * r.dz, w = a * r.dz - b * r.dx; return [u, -r.sign * w]; }
export const rampAt = (r, u, v) => [r.m[0] + r.dx * u - r.sign * r.dz * v, r.m[1] + r.dz * u + r.sign * r.dx * v];
const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const BOX = [1440, 1375, 1640, 1690];
export const inBox = (x, z) => LEMONNIER && x > BOX[0] && x < BOX[2] && z > BOX[1] && z < BOX[3];
const EDGE = -0.15; // the ground is cut a hand's breadth inside the mouth, so that the carriageway of the ramp ends on its own side

// The ground as one drives on it from above: the trenches of the two ramps, and the terrace whole again where the survey blurred them into it.
export function groundCut(x, z, y) {
  for (const r of RAMPS) {
    const [u, v] = uv(r, x, z); if (u < -30 || u > r.len || v < -23 || v > 26) continue;
    if (u > EDGE && Math.abs(v) < WALL) return y + (road(r.sign < 0 ? -u : LEN + u) - y) * ease((r.len - u) / 9);
    const k = (u + 22.5) / 7.5, i = Math.max(0, Math.min(r.side.length - 2, Math.floor(k))), f = Math.max(0, Math.min(1, k - i)), a = r.side[i], b = r.side[i + 1], e = Math.max(0, Math.min(1, (v + 10) / 20));
    const top = (a[0] + (b[0] - a[0]) * f) * (1 - e) + (a[1] + (b[1] - a[1]) * f) * e, w = ease((r.len - u) / 6) * ease((v < 0 ? 23 + v : 26 - v) / 8) * ease((u + 30) / 10);
    y += (top - y) * w; break;
  }
  const [s, o] = so(x, z); return s > -1 && s < LEN + 1 && o > west(s) - 1 && o < east(s) + 1 ? Math.max(y, LOWEST_TOP) : y;
}
// The road below ground, for something that is already down there: a little past the mouths, so that nothing trips on the line itself.
export function floorBelow(x, z) { const [s, o] = so(x, z); return s >= -1.5 && s <= LEN + 1.5 && o >= west(s) - 0.35 && o <= east(s) + 0.35 ? road(s) : null; }
export const isDeep = (y) => y < DEEP;
// A place on the terrace over the tunnel: whoever is put there by the reset key or a start stands in the garden, not in the tunnel.
export const onTerrace = (x, z) => inBox(x, z) && floorBelow(x, z) !== null;
export function streetNear(x, z) { // the closer end of the underpass, at street level, facing it
  const [s] = so(x, z), r = RAMPS[s < LEN / 2 ? 0 : 1], [px, pz] = rampAt(r, r.len + 6, 0); return { d: Math.hypot(px - x, pz - z), x: px, z: pz, heading: Math.atan2(-r.dx, r.dz) };
}

// Distance to the edge of a trench, negative inside: the painter of the streets makes small triangles near it and none across it.
export function edgeDistance(x, z) {
  let best = 1e9;
  for (const r of RAMPS) {
    const [u, v] = uv(r, x, z), a = Math.abs(v); if (u > r.len) { if (u < r.len + 14 && a < WALL + 8) return 0; continue; } // the open end: neither side of an edge
    const inside = u > EDGE && a < WALL, d = inside ? -Math.min(WALL - a, u - EDGE) : Math.hypot(Math.max(0, a - WALL), Math.max(0, EDGE - u)); if (Math.abs(d) < Math.abs(best)) best = d;
  }
  return best;
}
export const nearTrench = (x, z) => RAMPS.some((r) => { const [u, v] = uv(r, x, z); return u > -14 && u < r.len + 5.7 && Math.abs(v) < WALL + 7; }); // no coarse ground here: src/lemonnier-draw.js lays its own

// The garden fence across the top of both ramps, west and east of the road: the city map knows a line here, the photos show tall railings with gilded points.
export const RAILINGS = [[0, 44.7, -23.4, -7.6], [0, 44.7, 7.6, 12.4], [1, 46.8, -22, -7.6], [1, 46.8, 7.6, 13.6]]; // ramp, u, from v, to v
export const railingEdge = (x, z) => inBox(x, z) && RAILINGS.some(([i, u, v0, v1]) => { const [a, b] = uv(RAMPS[i], x, z); return Math.abs(a - u) < 0.9 && b > v0 - 1.6 && b < v1 + 1.6; });

// ---------- the map ----------
// IGN's lines, joined to the streets at both mouths. Real rules (IGN, OpenStreetMap): three lanes north, one lane south, permits only.
const LINES = [
  { o: 1, w: 90, la: 3, i: 4, a: [1507.8, 1598.7], b: [1579.7, 1446.4], mid: [[1533.5, 1543.4], [1556.3, 1496]] },
  { o: 1, w: 30, la: 1, i: 5, a: [1585.6, 1449.1], b: [1514.1, 1601.7], mid: [[1574, 1476], [1565.5, 1498], [1557, 1517.5], [1553, 1531], [1552, 1545], [1546, 1556], [1536.5, 1565.5], [1526, 1580.5], [1519.5, 1591.5]] }, // round the island, through the hall
];
const NAME = "Avenue du Général Lemonnier";
const un = (f) => { const o = []; let x = 0, z = 0; for (let i = 0; i < f.length; i += 2) { x += f[i]; z += f[i + 1]; o.push([x / 100, z / 100]); } return o; };
export function joinStreets(D, flat) { // the two streets below ground, for the street graph
  const n = D.names.indexOf(NAME), ends = D.roads.flatMap((r) => { const p = un(r.p); return [[...p[0], r.a], [...p[p.length - 1], r.b]]; });
  const node = (q) => ends.reduce((m, e) => { const d = Math.hypot(e[0] - q[0], e[1] - q[1]); return d < m[0] ? [d, e] : m; }, [3, null])[1];
  return LINES.flatMap((l) => { const a = node(l.a), b = node(l.b); return a && b ? [{ a: a[2], b: b[2], w: l.w, n, o: l.o, l: -1, la: l.la, i: l.i, k: 1, p: flat([a, ...l.mid, b]) }] : []; });
}
// What the city map drew on the terrace and the ramps because it knew no tunnel.
export function openSurvey(D) {
  const S = D.surf, mean = (p) => { const r = un(p.r[0]); return r.reduce((m, q) => [m[0] + q[0] / r.length, m[1] + q[1] / r.length], [0, 0]); };
  const inRamp = (p) => { const [x, z] = mean(p); return RAMPS.some((r) => { const [u, v] = uv(r, x, z); return u > 0 && u < r.len && Math.abs(v) < WALL; }); };
  const own = S.ra.filter(inRamp); S.ra = S.ra.filter((p) => !own.includes(p)); S.ch.push(...own.map((p) => ({ r: p.r }))); // the ramps are carriageway, not pavement
  const c = ISLAND.reduce((m, q) => [m[0] + q[0] / ISLAND.length, m[1] + q[1] / ISLAND.length], [0, 0]); S.il = S.il.filter((p) => { const [x, z] = mean(p); return Math.hypot(x - c[0], z - c[1]) > 5; }); // its traffic island stands below, not in the garden
  S.ch = S.ch.filter((p) => { const r = un(p.r[0]); return !(inBox(...r[0]) && r.filter((q) => { const [s, o] = so(...q); return s > -0.5 && s < LEN + 0.5 && o > west(s) - 1 && o < east(s) + 1; }).length > r.length * 0.9); }); // nor does the road below lie across the terrace
  const cars = []; for (let i = 0; i < D.parked.length; i += 4) if (!RAMPS.some((r) => { const [u, v] = uv(r, D.parked[i] / 100, D.parked[i + 1] / 100); return u > 0 && u < r.len + 18 && Math.abs(v) < WALL + 1.5; })) cars.push(...D.parked.slice(i, i + 4)); D.parked = cars; // nobody parks in the lane out of the tunnel (photo of 23 May 2025)
}
