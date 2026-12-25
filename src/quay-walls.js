// The walls of the Seine quays between the Pont de la Concorde and the Pont des Arts, on both banks, and the splayed ends of the Pont Royal and
// the Pont du Carrousel. The height survey has one point every 4 m, which turned these upright walls into rough slopes.
// Lines: IGN BD TOPO, "mur de soutènement" and "pont" (references/far-bank.md). Not drawn: the ramps and stairs down to the water.
import { ST, STP, P, pale, dim } from "./pr-kit.js";

const O = [1896.66, 1666.79], EX = [0.9322, 0.362], EZ = [-0.362, 0.9322], at = (u, v) => [O[0] + EX[0] * u + EZ[0] * v, O[1] + EX[1] * u + EZ[1] * v]; // the Louvre's axes: u eastwards along the river, v southwards
const LOW = 28.5, WATER = 27.19, REACH = 40, SOFT = 12;
// [u, v, what the piece that starts here is, its height]: "b" = under a bridge, "s" = splay of the Pont Royal, carried by the vault below
const NORTH = [[-1183.7, 110.9], [-1141.9, 114.5], [-1108.6, 117.2], [-1095.7, 117.9], [-884.3, 136.4], [-868.7, 137.5], [-796, 142.7, "b"], [-783, 145.7], [-777, 146.1], [-717.1, 150.9], [-656, 156.4], [-617, 159.7], [-576.1, 162.9], [-509, 168.5], [-411, 176.8], [-410.3, 179.3],
  [-382.7, 181, "s", 35.35], [-374, 192.8, "b", 35.35], [-356.6, 194.1, "s", 35.35], [-344.7, 183.4, , 35.35], [-324.8, 185.4], [-296, 184.7], [-262.9, 182.7], [-225.9, 181.1], [-178.4, 179.6], [-167.8, 179.2],
  [-165.9, 182.1, , 34.3], [-165, 188.6, , 34.4], [-152, 188, "b", 34.4], [-118, 187.3, , 34.4], [-105, 186.3, , 34.4], [-105.7, 179, , 34.3], [-90.5, 178], [30, 173.7], [30.8, 169.6], [62, 169.1], [87, 168.1], [106.4, 166.3], [125.7, 164.5], [132.6, 162.7], [204.1, 143.7], [212.1, 140.5, "b"], [221.7, 142.9], [227.1, 143], [254.7, 138], [259.1, 133.9], [279.7, 130.4], [338.8, 120], [355.3, 115.9]];
const SOUTH = [[352, 315.3], [310.9, 301.2], [302.7, 298.5], [292.4, 297.3], [236, 296.9], [228.7, 293.9, "b"], [214.9, 295.7], [210.2, 297.5], [182.4, 298.6], [158.6, 300.5], [148.4, 302.2], [137, 306.3], [116.5, 314.8], [108.3, 317.2], [100.9, 319.2], [93.4, 320.6], [83.8, 321.6], [73.7, 323.4], [58.5, 323.8], [58.5, 319.4], [57.4, 317.6], [27.3, 318.7], [26.8, 323.6], [-31.9, 323.2],
  [-99.8, 322.7, , 34.2], [-101.6, 320.2, , 34.4], [-111, 310, , 34.6], [-117, 310, "b", 34.6], [-150, 311.2, , 34.6], [-155, 311.4, , 34.6], [-162.2, 322.9, , 34.2], [-163.1, 324.5], [-345, 317.2, , 35.1], [-357.6, 316.7, "s", 35.25], [-366, 304, "b", 35.33], [-383.4, 302.3, "s", 35.33], [-395.7, 313.4, , 35.25], [-412, 312.4, , 35.1], [-438.7, 310.8], [-494.4, 301.9], [-508.6, 308.1], [-517.4, 306.1], [-564.5, 294.9], [-568.5, 294.5], [-627.4, 290.2], [-636.1, 289], [-653.6, 290.2], [-671.4, 289.1], [-706.8, 287], [-721.6, 286.2], [-721.7, 290], [-761.6, 287.8], [-788.9, 286.2], [-794, 285, "b"], [-806.6, 284], [-811.4, 284.8], [-811.3, 288], [-842.4, 287.2], [-948.3, 280.6], [-1025, 275], [-1163.2, 267.3], [-1196.2, 264.7]];
// pieces of at most 8 m; the street side is on the left of a -> b
const SEGS = []; let CELLS = null, RINGS = [];
const BOX = 8, HALF = BOX * 0.7072, cell = (x, z) => Math.floor(x / BOX) * 4096 + Math.floor(z / BOX);
export function prepareQuays(D, ground, unflat) {
  SEGS.length = 0; CELLS = new Map(); RINGS = D.surf.eau.map((p) => indexed(unflat(p.r[0])));
  for (const line of [NORTH, SOUTH]) { const pts = line.map(([u, v, kind, h]) => ({ p: at(u, v), kind, h })), all = [];
    for (let i = 0; i + 1 < pts.length; i++) { const A = pts[i], B = pts[i + 1], dx = B.p[0] - A.p[0], dz = B.p[1] - A.p[1], L = Math.hypot(dx, dz), n = Math.ceil(L / 8), nx = dz / L, nz = -dx / L; // nx, nz: towards the street
      const h = (t) => { const x = A.p[0] + dx * t, z = A.p[1] + dz * t; if (A.h && B.h) return A.h + (B.h - A.h) * t; if (A.h && !t) return A.h; if (B.h && t === 1) return B.h; let m = -1; for (const d of [7, 9]) m = Math.max(m, ground(x + nx * d, z + nz * d)); return m; };
      for (let k = 0; k < n; k++) all.push({ a: [A.p[0] + (dx * k) / n, A.p[1] + (dz * k) / n], b: [A.p[0] + (dx * (k + 1)) / n, A.p[1] + (dz * (k + 1)) / n], ha: h(k / n), hb: h((k + 1) / n), nx, nz, kind: A.kind, first: k === 0, last: k === n - 1 && B.kind === "b", fixed: !!A.h }); }
    for (let i = 1; i < all.length; i++) all[i - 1].hb = all[i].ha = (all[i - 1].hb + all[i].ha) / 2;
    let s = 0; const total = all.reduce((t, q) => t + Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]), 0); for (const q of all) { q.l = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]); q.end = [Math.min(s, total - s), Math.min(s + q.l, total - s - q.l)]; s += q.l; SEGS.push(q); }
  }
  for (const q of SEGS) { q.dx = q.b[0] - q.a[0]; q.dz = q.b[1] - q.a[1]; q.l2 = q.l * q.l; const R = REACH + HALF, lo = (v) => Math.floor((v - R) / BOX), hi = (v) => Math.floor((v + R) / BOX);
    for (let i = lo(Math.min(q.a[0], q.b[0])); i <= hi(Math.max(q.a[0], q.b[0])); i++) for (let k = lo(Math.min(q.a[1], q.b[1])); k <= hi(Math.max(q.a[1], q.b[1])); k++) {
      const x = (i + 0.5) * BOX, z = (k + 0.5) * BOX, t = Math.max(0, Math.min(1, ((x - q.a[0]) * q.dx + (z - q.a[1]) * q.dz) / q.l2)), d = Math.hypot(x - q.a[0] - q.dx * t, z - q.a[1] - q.dz * t); if (d > R) continue;
      const c = i * 4096 + k, l = CELLS.get(c); if (l) l.push([q, d]); else CELLS.set(c, [[q, d]]); } }
  for (const [c, l] of CELLS) { const most = Math.min(...l.map((e) => e[1])) + 2 * HALF + 0.01; CELLS.set(c, l.filter((e) => e[1] <= most).map((e) => e[0])); } // only the pieces that can be the nearest somewhere in this square
}
// The nearest piece of wall: d > 0 on the street side.
function near(x, z, ends = false) {
  const l = CELLS?.get(cell(x, z)); if (!l) return null; let best = null, bd = REACH, lat = 0;
  for (const s of l) { const t = Math.max(0, Math.min(1, ((x - s.a[0]) * s.dx + (z - s.a[1]) * s.dz) / s.l2)), ex = x - s.a[0] - s.dx * t, ez = z - s.a[1] - s.dz * t, d = Math.sqrt(ex * ex + ez * ez); if (d > bd + 1e-6) continue; const o = ex * s.nx + ez * s.nz; if (d > bd - 1e-6 && Math.abs(o) <= lat) continue; bd = d; lat = Math.abs(o); best = { s, t, d: o >= 0 ? d : -d }; }
  if (best && !ends && ((best.t === 0 && best.s.end[0] === 0) || (best.t === 1 && best.s.end[1] < 1e-6))) return null; // past the end of a wall
  return best;
}
export const quayDistance = (x, z) => { const n = near(x, z, true); return n ? Math.abs(n.d) : 1e9; }; // how far the nearest wall is, for cutting the ground into smaller pieces
export const quaySide = (x, z) => near(x, z)?.d ?? 1e9;
export const quayCut = (x, z) => { const n = near(x, z); return !n ? 1e9 : n.s.kind === "b" ? Math.abs(n.d) : n.d; }; // the same, but the street goes on across a bridge
// The outline of the water, its edges sorted into strips 2 m high: a point is compared with the few edges of its own strip instead of the whole river.
const STRIP = 2;
function indexed(r) {
  const rows = new Map(), put = (k, i) => { const l = rows.get(k); if (l) l.push(i); else rows.set(k, [i]); };
  for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; for (let k = Math.floor((Math.min(a[1], b[1]) - 0.3) / STRIP); k <= Math.floor((Math.max(a[1], b[1]) + 0.3) / STRIP); k++) put(k, i); }
  return { r, rows };
}
const inside = ({ r, rows }, x, z) => { const l = rows.get(Math.floor(z / STRIP)); if (!l) return false; let c = false; for (const i of l) { const a = r[i], b = r[(i + 1) % r.length]; if (b[1] > z !== a[1] > z && x < ((a[0] - b[0]) * (z - b[1])) / (a[1] - b[1]) + b[0]) c = !c; } return c; };
const atShore = (x, z) => RINGS.some(({ r, rows }) => (rows.get(Math.floor(z / STRIP)) || []).some((i) => { const a = r[i], b = r[(i + 1) % r.length]; if (x < Math.min(a[0], b[0]) - 0.3 || x > Math.max(a[0], b[0]) + 0.3) return false; const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) <= 0.25; })); // within 25 cm of the edge
const wet = (x, z) => RINGS.some((r) => inside(r, x, z)) && !atShore(x, z);
// Which level a surveyed surface belongs to, given its triangles: -1 the low quay, 1 the street, 2 a bridge, 0 nowhere near.
export function quayLevel(pts) {
  let lo = 0, hi = 0, over = 0; for (let i = 0; i + 2 < pts.length; i += 3) { const [a, b, c] = [pts[i], pts[i + 1], pts[i + 2]], x = (a[0] + b[0] + c[0]) / 3, z = (a[1] + b[1] + c[1]) / 3, n = near(x, z, true); if (!n) continue; const s = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2; if (n.d > 0) hi += s; else if (RINGS.some((r) => inside(r, x, z))) over += s; else lo += s; }
  return !lo && !over ? (hi ? 1 : 0) : over > lo && over > hi / 9 ? 2 : lo > hi ? -1 : 1;
}
// force: 1 or -1 takes the height of the upper or the lower side, for points that lie on the wall itself
export function quayGround(x, z, y, force = 0) {
  const n = near(x, z); if (!n) return y; const { s, t } = n, d = force > 0 ? Math.max(0, n.d) : force < 0 ? Math.min(-0.01, n.d) : n.d, soft = s.fixed ? 26 : SOFT, top = s.ha + (s.hb - s.ha) * t, fade = Math.min(1, (s.end[0] + (s.end[1] - s.end[0]) * t) / 8);
  if (d >= 0) { if (d > soft) return y; const k = Math.max(0, Math.min(1, (soft - d) / 6)); return y + Math.max(0, top - y) * k * k * (3 - 2 * k); }
  if (wet(x, z)) return d > -14 ? Math.min(y, 26.6) : y;
  const k = Math.max(0, Math.min(1, (14 + d) / 4)) * fade; return d > -14 || y < LOW ? Math.max(Math.min(LOW, y + 99 * fade), y + (LOW - y) * k) : y;
}

const local = (x, z) => [(x - O[0]) * EX[0] + (z - O[1]) * EX[1], (x - O[0]) * EZ[0] + (z - O[1]) * EZ[1]];
const splay = (u, v, more = 0) => (u > -384 - more && u < -343.5 + more && v > 180.5 - more && v < 196) || (u > -397 - more && u < -356.5 + more && v > 301 && v < 317.5 + more);
export const underSplay = (x, z) => splay(...local(x, z), 5); // hollow below the ends of the Pont Royal: no ground there
// Kerbs of the road under the quay, which the city's map draws right across the ends of the two road bridges.
export const lowKerb = (a, b) => { const [u, v] = local((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), p = local(...a), q = local(...b); return (splay(u, v, 1.5) || (u > -167 && u < -104 && v > 180 && v < 192)) && Math.abs(q[0] - p[0]) > 2.5 * Math.abs(q[1] - p[1]); };

// ---------- drawing ----------
const UP = [0, 1, 0], LIFT = 0.15;
export function buildQuayWalls(geo, W) {
  const stone = dim(ST, 0.92), foot = dim(ST, 0.62);
  for (const q of SEGS) { const { a, b, nx, nz, l } = q, ta = q.ha + LIFT, tb = q.hb + LIFT, off = (p, d) => [p[0] + nx * d, p[1] + nz * d], g = geo(a[0], a[1], "opStone"), c = geo(a[0], a[1], P), u0 = Math.hypot(a[0] - 1000, a[1] - 1000) / 4, uv = (y0, y1) => [u0, u0 + l / 4, y0 / 4, y1 / 4], out = [-nx, 0, -nz], inn = [nx, 0, nz];
    const strip = (g, d0, y0a, y0b, y1a, y1b, n, t, tt = t) => { const A = off(a, d0), B = off(b, d0); g.quad([A[0], y0a, A[1]], [B[0], y0b, B[1]], [B[0], y1b, B[1]], [A[0], y1a, A[1]], n, uv(y0a, y1a), t, tt); };
    const flat = (g, d0, d1, ya, yb, n, t) => { const A = off(a, d0), B = off(b, d0), C = off(b, d1), D = off(a, d1); g.quad([A[0], ya, A[1]], [B[0], yb, B[1]], [C[0], yb, C[1]], [D[0], ya, D[1]], n, [u0, u0 + l / 4, 0, Math.abs(d1 - d0) / 4], t); };
    if (q.kind === "b") { continue; }
    if (q.kind === "s") strip(g, -0.02, ta - 2.6, tb - 2.6, ta - 0.3, tb - 0.3, out, stone); else { strip(g, -0.02, LOW - 0.3, LOW - 0.3, LOW + 1.6, LOW + 1.6, out, foot, stone); strip(g, -0.02, LOW + 1.6, LOW + 1.6, ta - 0.3, tb - 0.3, out, stone); }
    strip(c, -0.16, ta - 0.32, tb - 0.32, ta - 0.02, tb - 0.02, out, pale); flat(c, -0.16, 0, ta - 0.02, tb - 0.02, UP, pale); flat(c, -0.16, 0, ta - 0.32, tb - 0.32, [0, -1, 0], dim(pale, 0.5)); // string course
    strip(g, 0, ta - 0.02, tb - 0.02, ta + 0.88, tb + 0.88, out, ST); strip(g, 0.42, ta - 0.3, tb - 0.3, ta + 0.88, tb + 0.88, inn, STP); // solid parapet and its coping
    strip(c, -0.07, ta + 0.88, tb + 0.88, ta + 1.04, tb + 1.04, out, pale); strip(c, 0.49, ta + 0.88, tb + 0.88, ta + 1.04, tb + 1.04, inn, pale); flat(c, -0.07, 0.49, ta + 1.04, tb + 1.04, UP, pale); flat(c, -0.07, 0.49, ta + 0.88, tb + 0.88, [0, -1, 0], dim(pale, 0.5));
    { const w = geo(a[0], a[1], "sidewalk"), D = [a, b, off(b, 1.6), off(a, 1.6)], y = [ta, tb, tb, ta], n = D.map((p, i) => w.v(p[0], y[i] - 0.03, p[1], 0, 1, 0, p[0] / 3, p[1] / 3)); w.tri(n[0], n[1], n[2]); w.tri(n[0], n[2], n[3]); } // pavement right up to the parapet
    for (const [end, ta] of [q.first ? [a, q.ha + LIFT] : 0, q.last ? [b, q.hb + LIFT] : 0].filter(Boolean)) { const p = off(end, 0.21), r = 0.36, B = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([e, f]) => [p[0] + (-nz * e + nx * f), p[1] + (nx * e + nz * f)]); for (let i = 0; i < 4; i++) { const A = B[i], C = B[(i + 1) % 4], m = [(A[0] + C[0]) / 2 - p[0], (A[1] + C[1]) / 2 - p[1]]; c.quad([A[0], ta - 0.32, A[1]], [C[0], ta - 0.32, C[1]], [C[0], ta + 1.12, C[1]], [A[0], ta + 1.12, A[1]], [m[0] / r, 0, m[1] / r], [0, 0.2, 0, 0.35], pale); } c.quad(...B.map((e) => [e[0], ta + 1.12, e[1]]), UP, [0, 0.2, 0, 0.2], pale); } // post at every bend
    const ex = ((b[0] - a[0]) / l) * 0.45, ez = ((b[1] - a[1]) / l) * 0.45, A = off(a, 0.45), B = off(b, 0.45); W.colliders.addSeg(A[0] - ex, A[1] - ez, B[0] + ex, B[1] + ez, "wall"); // a little longer, to close the corners
  }
  // the vaults that carry the splays of the Pont Royal: each a half cone rising from the corner between bridge and quay
  for (const [tip, p, r] of [[[-372.9, 181.4], [-382.7, 181], [-374, 192.8]], [[-354.8, 183], [-344.7, 183.4], [-356.6, 194.1]], [[-385, 313.6], [-395.7, 313.4], [-383.4, 302.3]], [[-367.2, 315.6], [-357.6, 316.7], [-366, 304]]]) {
    const T = at(...tip), A = at(...p), B = at(...r), y0 = 29.2, y1 = 35.35 + LIFT - 2.55, N = 10, e = (i) => { const t = i / N; return [A[0] + (B[0] - A[0]) * t, y1 - 2.2 * (2 * t - 1) ** 2, A[1] + (B[1] - A[1]) * t]; }, g = geo(A[0], A[1], "opStone");
    for (let i = 0; i < N; i++) { const E = e(i), F = e(i + 1), ux = E[0] - T[0], uy = E[1] - y0, uz = E[2] - T[1], vx = F[0] - T[0], vy = F[1] - y0, vz = F[2] - T[1]; let n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const m = Math.hypot(...n) * (n[1] > 0 ? -1 : 1); n = n.map((k) => k / m); g.quad([T[0], y0, T[1]], [T[0], y0, T[1]], F, E, n, [i / 8, (i + 1) / 8, 0, 2.4], dim(ST, 0.6), dim(ST, 0.8));
      const l = Math.hypot(B[0] - A[0], B[1] - A[1]), o = [(B[1] - A[1]) / l, -(B[0] - A[0]) / l], sg = (T[0] - A[0]) * o[0] + (T[1] - A[1]) * o[1] > 0 ? -1 : 1; g.quad(E, F, [F[0], y1 + 0.02, F[2]], [E[0], y1 + 0.02, E[2]], [o[0] * sg, 0, o[1] * sg], [(i * l) / N / 4, ((i + 1) * l) / N / 4, E[1] / 4, y1 / 4], dim(ST, 0.92)); }
  }
  // the edge of the low quay above the water
  for (const ring of RINGS) for (let { r } = ring, i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.ceil(L / 8)); if (L < 0.05) continue;
    for (let k = 0; k < n; k++) { const a = [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n], b = [p[0] + ((q[0] - p[0]) * (k + 1)) / n, p[1] + ((q[1] - p[1]) * (k + 1)) / n], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, w = near(mx, mz); if (!w || (w.d > 0 && !splay(...local(mx, mz)))) continue;
      let nx = (q[1] - p[1]) / L, nz = -(q[0] - p[0]) / L; if (!inside(ring, mx + nx * 0.4, mz + nz * 0.4)) { nx = -nx; nz = -nz; } const g = geo(a[0], a[1], "opStone"), c = geo(a[0], a[1], P), y = LOW + LIFT, u = (k * L) / n / 4, v = ((k + 1) * L) / n / 4, t = dim(pale, 0.72);
      g.quad([a[0], WATER - 1, a[1]], [b[0], WATER - 1, b[1]], [b[0], y - 0.22, b[1]], [a[0], y - 0.22, a[1]], [nx, 0, nz], [u, v, 0, 0.6], dim(ST, 0.42), dim(ST, 0.75)); const A = [a[0] + nx * 0.06, a[1] + nz * 0.06], B = [b[0] + nx * 0.06, b[1] + nz * 0.06], C = [b[0] - nx * 0.5, b[1] - nz * 0.5], D = [a[0] - nx * 0.5, a[1] - nz * 0.5];
      c.quad([A[0], y - 0.22, A[1]], [B[0], y - 0.22, B[1]], [B[0], y + 0.02, B[1]], [A[0], y + 0.02, A[1]], [nx, 0, nz], [u, v, 0, 0.06], t); c.quad([A[0], y + 0.02, A[1]], [B[0], y + 0.02, B[1]], [C[0], y + 0.02, C[1]], [D[0], y + 0.02, D[1]], UP, [u, v, 0, 0.14], t); } }
}
