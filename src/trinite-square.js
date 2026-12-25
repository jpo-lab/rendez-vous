// The square in front of Sainte-Trinité: terrace, fountain with three statues, curved stairs, stone balustrade, gate lamps.
// Same axes as src/trinite.js. Evidence: references/sainte-trinite.md, section 4.
import { terrain } from "./data.js";
import { frame, figure } from "./garnier.js";
import { taper } from "./sacre-coeur.js";
import { worldSt, hedge } from "./tuileries.js";
import { BASE, SITE, uvs, triniteWorld, triniteLocal, baluster, person, cream, trim, pale, carved, statue } from "./trinite.js";

const PI = Math.PI, SIDES = [-1, 1], dark = [0.02, 0.02, 0.022], iron = [0.02, 0.026, 0.024], greenI = [0.03, 0.075, 0.05], moss = [0.16, 0.16, 0.12], marble = [0.68, 0.66, 0.61];
const LAMPS = [[-4.3, 49.8], [4.2, 49.7]];
const RIM = [[-15.5, 11.4], [-14.4, 13.6], [-12.2, 15.4], [-9.4, 16.6], [-6.4, 17.9], [-3.2, 18.8], [0, 19.1], [3.2, 18.8], [6.4, 17.9], [9.4, 16.6], [12.2, 15.4], [14.4, 13.6], [15.5, 11.4]];
const INNER = [[11.9, 8.42], [13.3, 8.9], [14.6, 9.9], [15.5, 11.4], [15.9, 13]], OUTER = [[12.6, 5.6], [14.8, 6.1], [16.7, 7.5], [17.9, 9.5], [18.3, 11.8]]; // the stairs' two balustrades, right side
const OLD = [[-13.6, 8.9], [12.8, 8.9]], FOOT = [[-15.7, 14.6], [15.7, 14.6]]; // two old lamps of the survey, set at the foot of the stairs (t21)
const TERR = 8.6, WATER = -2.05, FLOOR = 0.04;

// ---------- what the rest of the game must leave out ----------
const near = (x, z) => Math.hypot(x - SITE.O[0], z - SITE.O[1]) < 75;
export function triniteEdge(x, z) { // iron railings of the city map: the garden's edge is a stone balustrade, drawn here
  if (!near(x, z)) return false; const [q, p] = triniteLocal(x, z); return Math.abs(q) < 52 && p > 1.4 && p < 56;
}
export const triniteLamp = (x, z) => { if (!near(x, z)) return false; const [q, p] = triniteLocal(x, z); return [...LAMPS, ...OLD].some((l) => Math.hypot(l[0] - q, l[1] - p) < 1.2); };
export function triniteHole(ring) { // the lawn round the church: the ring to cut out for the terrace and the basin, or null
  if (!near(...ring[0]) || ring.length < 60) return null; let x = 0, z = 0; for (const r of ring) { x += r[0] / ring.length; z += r[1] / ring.length; } const [q, p] = triniteLocal(x, z); if (Math.abs(q) > 25 || p < 3 || p > 50) return null;
  const side = [[12.4, 6.3], [14.6, 6.7], [16.3, 7.9], [17.4, 9.7], [17.8, 11.7], [15.7, 12.9]]; return [...side, ...RIM.slice(1, -1).reverse(), ...side.slice().reverse().map(([a, b]) => [-a, b])].map(([a, b]) => triniteWorld(a, b));
}

export function buildTriniteSquare(geo, W) {
  const at = (q, p, nx = 0, nz = 1) => frame(geo, BASE, uvs, q, p, nx, nz, SITE), F = at(0, 0), G0 = (q, p) => terrain(...triniteWorld(q, p)) - BASE;
  const wall = (a, b, r) => { const A = triniteWorld(...a), B = triniteWorld(...b); W.colliders.addSeg(A[0], A[1], B[0], B[1], "wall", r); };
  // A stone balustrade from a to b (plan points) on ground heights ya, yb: base, balusters, coping, posts.
  const run = (a, b, ya, yb, { h = 1.05, post = true, gap = 0.3, t = pale, foot = 0.5 } = {}) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < 0.15) return; const G = at(a[0], a[1], -dz / l, dx / l), k = (yb - ya) / l; // x runs from a towards b, or the other way
    const dir = (() => { const p = G.L(1, 0, 0), w = triniteWorld(...a), v = triniteWorld(...b); return (p[0] - w[0]) * (v[0] - w[0]) + (p[2] - w[1]) * (v[1] - w[1]) > 0 ? 1 : -1; })(), P = (u, y, z) => [dir * u, ya + k * u + y, z];
    const beam = (y0, y1, w, tt) => { for (const s of SIDES) G.quad("opPlain", P(0, y0, s * w), P(l, y0, s * w), P(l, y1, s * w), P(0, y1, s * w), [0, 0, s], tt); G.quad("opPlain", P(0, y1, w), P(l, y1, w), P(l, y1, -w), P(0, y1, -w), [0, 1, 0], tt); if (y0 > 0.3) G.quad("opPlain", P(0, y0, w), P(l, y0, w), P(l, y0, -w), P(0, y0, -w), [0, -1, 0], trim); };
    beam(-foot, 0.2, 0.2, t); beam(h - 0.16, h, 0.2, t); const n = Math.max(1, Math.round(l / gap)); for (let i = 0; i < n; i++) { const u = (l * (i + 0.5)) / n; baluster(G, dir * u, ya + k * u + 0.2, 0, h - 0.36, t); }
    if (post) G.box("opPlain", -0.3, 0.3, ya - foot, ya + h + 0.05, -0.26, 0.26, t, true); };

  // ---------- garden edge: the surveyed line, in pieces of about four metres, a hedge behind it ----------
  const edges = W.trinite?.edges || []; let left = 0;
  for (const [u, v] of edges) { const a = triniteLocal(...u), b = triniteLocal(...v), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (m[1] < 3.6 || (Math.abs(m[0]) < 4.6 && m[1] > 40) || (Math.abs(m[0]) < 12.7 && m[1] < 9)) continue;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]); run(a, b, G0(...a) + 0.12, G0(...b) + 0.12, { post: left <= 0, h: 1.0 }); left = left <= 0 ? 3.6 : left - l; wall(a, b);
    const inw = (q) => { const d = [0 - q[0], 26 - q[1]], n = Math.hypot(...d); return [q[0] + (d[0] / n) * 1.25, q[1] + (d[1] / n) * 1.25]; }; if (l > 0.6 && m[1] > 9 && Math.abs(m[0]) > 7) hedge(geo, W, worldSt(...triniteWorld(...inw(a))), worldSt(...triniteWorld(...inw(b))), 1.75, 0.8, a[0] * 3.1 + a[1]); }
  const lantern = (x, b, p) => { F.lathe("teGlow", x, p, [[0.1, b], [0.19, b + 0.42]], [1, 1, 1], 6); for (let k = 0; k < 6; k++) { const a = (k * PI) / 3; F.tube("opPlain", [[x + 0.11 * Math.cos(a), b, p + 0.11 * Math.sin(a), 0.012], [x + 0.2 * Math.cos(a), b + 0.42, p + 0.2 * Math.sin(a), 0.012]], iron, 3); } F.lathe("opPlain", x, p, [[0.23, b + 0.42], [0.21, b + 0.5], [0.1, b + 0.66], [0.1, b + 0.74], [0.02, b + 0.84]], iron, 8); };
  // ---------- gate and its two candelabra ----------
  for (const [q, p] of LAMPS) { const y = G0(q, p) + 0.1; F.lathe("opPlain", q, p, [[0.82, y - 0.5], [0.82, y + 0.25], [0.68, y + 0.35], [0.62, y + 1.0], [0.72, y + 1.1], [0.72, y + 1.25], [0.4, y + 1.4], [0, y + 1.42]], pale, 18, { hard: true }); wall([q, p], [q, p], 0.7);
    F.lathe("opPlain", q, p, [[0.3, y + 1.4], [0.24, y + 1.7], [0.13, y + 1.95], [0.1, y + 2.6], [0.13, y + 2.65], [0.075, y + 2.8], [0.06, y + 4.7], [0.11, y + 4.8], [0.05, y + 5.0]], iron, 10); for (const s of SIDES) { F.tube("opPlain", [[q, y + 4.55, p, 0.035], [q + s * 0.4, y + 4.45, p, 0.03], [q + s * 0.68, y + 4.62, p, 0.03], [q + s * 0.7, y + 4.85, p, 0.03]], iron, 5); F.tube("opPlain", [[q + s * 0.08, y + 4.2, p, 0.02], [q + s * 0.42, y + 4.43, p, 0.02]], iron, 4); }
    for (const [dx, dy] of [[-0.7, 0], [0, 0.42], [0.7, 0]]) lantern(q + dx, y + 4.85 + dy, p); }
  for (const [q, p] of FOOT) { const y = G0(q, p); F.lathe("opPlain", q, p, [[0.24, y - 0.3], [0.24, y + 0.3], [0.16, y + 0.45], [0.12, y + 0.9], [0.07, y + 1.05], [0.055, y + 2.9], [0.1, y + 3.0], [0.06, y + 3.15], [0.1, y + 3.3]], iron, 9); lantern(q, y + 3.3, p); wall([q, p], [q, p], 0.25); }
  { const y = G0(0, 49.9) + 0.1; for (let x = -3.5; x <= 3.45; x += 0.14) F.box("opPlain", x - 0.014, x + 0.014, y, y + 1.15, 49.86, 49.89, greenI, true); for (const h of [0.08, 0.28, 0.95, 1.13]) F.box("opPlain", -3.55, 3.55, y + h, y + h + 0.05, 49.85, 49.9, greenI, true); for (let x = -3.3; x < 3.4; x += 0.42) F.band("opPlain", x, y + 0.61, 0.13, 0.17, 49.86, 49.9, greenI, 0, 2 * PI, 10); wall([-4.3, 49.85], [4.2, 49.85]); }

  // ---------- terrace, basin, statues ----------
  const T = 11.9; for (const s of SIDES) F.quad("opStone", [s * T, FLOOR, 8.42], [s * 12.6, FLOOR, 5.6], [s * 12.6, FLOOR, 2.9], [s * T, FLOOR, 2.9], [0, 1, 0], [0.8, 0.78, 0.74], [0, 0.3, 0, 1.3]); F.quad("opStone", [-T, FLOOR, 2.9], [T, FLOOR, 2.9], [T, FLOOR, TERR], [-T, FLOOR, TERR], [0, 1, 0], [0.8, 0.78, 0.74], [0, 7, 0, 1.4]);
  F.box("opStone", -T, T, -3.4, FLOOR - 0.12, TERR - 0.5, TERR, cream); F.box("opPlain", -T, T, FLOOR - 0.12, FLOOR + 0.12, TERR - 0.5, TERR + 0.14, pale); F.box("opPlain", -T, T, -1.15, -0.95, TERR, TERR + 0.1, trim);
  const PED = [[0, 1.25, 1.95], [-7.6, 0.72, 1.45], [7.6, 0.72, 1.45]]; for (const [a, b] of [[-T, -8.35], [-6.85, -1.3], [1.3, 6.85], [8.35, T]]) run([a, TERR - 0.18], [b, TERR - 0.18], FLOOR + 0.1, FLOOR + 0.1, { h: 1.05 });
  for (const [q, h, top] of PED) { const z = TERR + 0.1, d = q ? 0.6 : 0.95; F.box("opPlain", q - h, q + h, -3.4, 1.15, z - d - 0.3, z + d, pale, true); F.box("opPlain", q - h - 0.14, q + h + 0.14, 1.15, 1.35, z - d - 0.44, z + d + 0.14, trim, true); taper(F, q, z - 0.15, [[h * 0.95, d * 0.95, 1.35], [h * 0.95, d * 0.95, 1.5], [h * 0.8, d * 0.8, 1.6], [h * 0.74, d * 0.74, top]], { key: "opPlain", t: pale });
    F.box("opPlain", q - h - 0.1, q + h + 0.1, -0.3, -0.12, z, z + d + 0.12, trim); for (const x of q ? [0] : [-0.55, 0, 0.55]) { F.disc("opPlain", q + x, 0.62, z + d + 0.02, 0.17, dark, 12); F.band("opPlain", q + x, 0.62, 0.17, 0.25, z + d, z + d + 0.09, carved, 0, 2 * PI, 12); }
    F.lathe("opPlain", q, z + d, [[0.12, -1.75], [0.5 + h * 0.4, -1.35], [0.62 + h * 0.5, -1.15], [0.56 + h * 0.46, -1.12], [0, -1.3]], trim, 18); // shell under the spouts
    if (!q) { person(F, 0, top, z - 0.15, 1.6, 0, marble, [[-0.36, 0.8, 0.12], [0.2, 1.2, 0.2]], 0.03); F.ball("opPlain", 0.3, top + 2.0, z + 0.12, 0.15, 0.3, 0.15, marble, 8, 6); F.ball("opPlain", 0.27, top + 2.42, z + 0.14, 0.12, 0.14, 0.12, marble, 8, 6); for (const s of SIDES) person(F, s * 0.62, top, z + 0.08, 0.92, -s * 0.3, marble, [[-0.12, 1.15, 0.16], [0.14, 1.05, 0.16]], -s * 0.05); } // Charity with an infant on her arm and a child on each side
    else { const A = figure(F, "opPlain", q, top, z - 0.15, 1.36, 0, marble); A.robed([[-0.1, 1.24, 0.18], [0.3, 0.85, 0.12]], q > 0 ? 0.04 : -0.04); for (const s of SIDES) { A.limb([[s * 0.06, 1.3, -0.14, 0.04], [s * 0.15, 1.55, -0.19, 0.06], [s * 0.22, 1.5, -0.21, 0.07], [s * 0.26, 1.2, -0.21, 0.075], [s * 0.25, 0.8, -0.2, 0.06], [s * 0.2, 0.42, -0.18, 0.015]], 8); A.limb([[s * 0.1, 1.3, -0.17, 0.05], [s * 0.16, 1.0, -0.2, 0.08], [s * 0.13, 0.55, -0.18, 0.02]], 6); } } } // folded wings
  { const w = (q, p) => triniteWorld(q, p), g = geo(...SITE.O, "tePool"), ring = [...INNER.slice(0, 3).map(([a, b]) => [-a, b]), ...RIM, ...INNER.slice(0, 3).reverse()], v = (q, p) => { const [x, z] = w(q, p); return g.v(x, BASE + WATER, z, 0, 1, 0, q / 4, p / 4, 0.06, 0.1, 0.095); }, c = v(0, 12.5), ids = ring.map((r) => v(...r)); for (let i = 0; i < ids.length; i++) g.tri(c, ids[i], ids[(i + 1) % ids.length]); // seen from above
    const nor = RIM.map((_, i) => { const a = RIM[Math.max(0, i - 1)], b = RIM[Math.min(RIM.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), off = (i, d) => [RIM[i][0] + nor[i][0] * d, RIM[i][1] + nor[i][1] * d], top = -1.72;
    for (let i = 0; i + 1 < RIM.length; i++) { const lay = (d0, y0, d1, y1, nn, t) => { const p = [off(i, d0), off(i + 1, d0), off(i + 1, d1), off(i, d1)], n = nor[i]; F.quad("opPlain", [p[0][0], y0, p[0][1]], [p[1][0], y0, p[1][1]], [p[2][0], y1, p[2][1]], [p[3][0], y1, p[3][1]], nn || [n[0], 0, n[1]], t); };
      lay(0.45, -3.6, 0.45, top - 0.14, null, trim); lay(0.52, top - 0.14, 0.52, top, null, pale); lay(0, top, 0.52, top, [0, 1, 0], pale); lay(0, -3.2, 0, top, [-nor[i][0], 0, -nor[i][1]], moss); wall(off(i, 0.45), off(i + 1, 0.45)); } }
  // ---------- stairs down to the garden, one on each side ----------
  for (const s of SIDES) { const line = INNER.map(([q, p]) => [s * q, p]), out = OUTER.map(([q, p]) => [s * q, p]), yb = Math.min(G0(...line[4]), G0(...out[4])) + 0.05, N = 14, mix = (l, f) => { const k = Math.min(3, Math.floor(f * 4)), t = f * 4 - k; return [l[k][0] + (l[k + 1][0] - l[k][0]) * t, l[k][1] + (l[k + 1][1] - l[k][1]) * t]; };
    for (let i = 0; i < N; i++) { const y = FLOOR + ((yb - FLOOR) * i) / N, a = mix(line, i / N), b = mix(out, i / N), c = mix(line, (i + 1) / N), d = mix(out, (i + 1) / N), y2 = FLOOR + ((yb - FLOOR) * (i + 1)) / N; F.quad("opPlain", [a[0], y, a[1]], [b[0], y, b[1]], [d[0], y, d[1]], [c[0], y, c[1]], [0, 1, 0], [0.5, 0.48, 0.43]); const m = [(c[0] + d[0]) / 2 - (a[0] + b[0]) / 2, (c[1] + d[1]) / 2 - (a[1] + b[1]) / 2], l = Math.hypot(...m); F.quad("opPlain", [c[0], y2 - 0.6, c[1]], [d[0], y2 - 0.6, d[1]], [d[0], y, d[1]], [c[0], y, c[1]], [m[0] / l, 0, m[1] / l], trim);
      for (const [e, f, sg] of [[a, c, -1], [b, d, 1]]) F.quad("opPlain", [e[0], -3.2, e[1]], [f[0], -3.2, f[1]], [f[0], y + 0.02, f[1]], [e[0], y + 0.02, e[1]], [sg * s, 0, 0], pale); }
    for (const l of [line, out]) for (let k = 0; k < 4; k++) { const y = (j) => FLOOR + ((yb - FLOOR) * j) / 4 + 0.08; run(l[k], l[k + 1], y(k), y(k + 1), { post: true, h: 0.95, foot: 0.15 }); wall(l[k], l[k + 1]); } wall(out[0], [s * 12.9, 4.1]); }
}
