// The stairways down from the pavements of the Champs-Élysées: metro (stone balustrades) and car parks (solid parapets with a dark slit under the coping),
// the way down to the tunnel under the Étoile, and three Morris columns. Outlines: OpenStreetMap ("fence", "retaining_wall", "wall" and "steps").
// Look: street photos of 2025, Panoramax b5a71f51, da5b79dd, cfa7d5de (metro), e4bd2129, 7fcb4788, 35a8e05b, 43981c02 (car parks), 5d8dab28, a57b4622
// (tunnel). [Inference] The five stairways of the south side are drawn like their neighbours on the north side: no photo of them was at hand.
import { frame } from "./garnier.js";
import { terrain } from "./data.js";
import { OPERA_WELLS, operaParapet } from "./opera-metro.js";

const PI = Math.PI, SIDES = [-1, 1], P = "csStone", LIFT = 0.15;
const at = (q, p) => [-1097.28 + 0.4344 * q + 0.9007 * p, 247.17 - 0.9007 * q + 0.4343 * p]; // as in src/champs-kit.js, which must not be loaded this early
// outline q0..q1, the open end at p = m, the closed end at p = b
const S = (q0, q1, m, b, kind) => { const s = Math.sign(b - m); return { o: at((q0 + q1) / 2, m), d: [0.9007 * s, 0.4343 * s], w: (q1 - q0) / 2 - 0.2, l: Math.abs(b - m) - 0.2, kind }; };
export const WELLS = [
  S(18.4, 21.8, 424.2, 432.4, "metro"), S(18.1, 22.1, 439.2, 444.2, "metro"), S(17.1, 20.6, 971.3, 978.2, "metro"), S(17, 20.6, 1009.4, 1003.5, "metro"), // north side
  S(-22.3, -18, 451.4, 458, "metro"), S(-20.6, -17.1, 971.3, 978.2, "metro"), S(-20.6, -17, 1009.5, 1003.5, "metro"), // south side
  S(19.4, 22.2, 555.5, 561.2, "park"), S(19.4, 22.3, 650.3, 644.8, "park"), S(19.4, 22.3, 671.6, 677.3, "park"), S(19.4, 22.3, 766, 760.7, "park"), S(18.8, 22.6, 828.2, 814.4, "park"),
  S(-22.5, -18, 374.7, 395, "park"), S(-22.4, -17.8, 596.7, 578.7, "park"), S(17.2, 25.5, 250.8, 194.5, "tunnel"), ...OPERA_WELLS,
  { o: [1002.4, 1053.7], d: [0.897, 0.442], w: 1.25, l: 4.9, kind: "metro" }, // Concorde station, exit 3, before the Hôtel de Saint-Florentin: Panoramax 2f1f698f and the plan in OpenStreetMap
];
const COLUMNS = [[17.3, 826.7], [17.4, 723], [18.3, 436]]; // [Inference] each place read from one photo laid flat, about 1 m either way
const place = (s, x, z) => { const [ex, ez] = [-s.d[0], -s.d[1]]; return [s.o[0] + ez * x + ex * z, s.o[1] - ex * x + ez * z]; };
export const wellHoles = WELLS.map((s) => [[-s.w, 0], [s.w, 0], [s.w, -s.l], [-s.w, -s.l]].map(([x, z]) => place(s, x, z)));
wellHoles.splice(-1, 1, [[1002.953, 1052.579], [1003.2925, 1052.7465], [1003.3528, 1055.563], [1001.848, 1054.821]], [[1003.2945, 1052.7475], [1007.348, 1054.745], [1006.243, 1056.987], [1003.3548, 1055.564]]); // the last stairway lies across the seam of two pavements: one hole in each
export const nearWell = (x, z, m = 8) => WELLS.some((s) => { const a = x - s.o[0], b = z - s.o[1], v = a * s.d[0] + b * s.d[1], u = Math.abs(a * s.d[1] - b * s.d[0]); return v > -m && v < s.l + m && u < s.w + m; });
export const wellRamp = (ring) => { const c = at(21.4, 222); let x = 0, z = 0; for (const p of ring) { x += p[0] / ring.length; z += p[1] / ring.length; } return Math.hypot(x - c[0], z - c[1]) < 25; }; // the survey's own flat outline of the way down

const stone = [0.52, 0.46, 0.36], stoneD = [0.4, 0.35, 0.27], conc = [0.4, 0.385, 0.345], concD = [0.27, 0.26, 0.235], slit = [0.03, 0.03, 0.032], step = [0.25, 0.245, 0.235], dark = [0.016, 0.016, 0.018], wallT = [0.32, 0.3, 0.26], road = [0.105, 0.105, 0.11], green = [0.018, 0.05, 0.04], greenL = [0.03, 0.075, 0.06], paper = [0.42, 0.4, 0.35];

export function buildWells(geo, W) {
  for (const s of WELLS) {
    const c = place(s, 0, -s.l / 2), base = terrain(...c) + LIFT, { w, l, kind } = s, F = frame(geo, base, null, 0, 0, 0, 1, { O: s.o, EX: [-s.d[1], s.d[0]], EZ: [-s.d[0], -s.d[1]], keys: {} }), g = (x, z) => terrain(...place(s, x, z)) + LIFT - base;
    const opera = kind === "opera", metro = opera || kind === "metro", tunnel = kind === "tunnel", D = tunnel ? 4.4 : opera ? 3.3 : 3.1, T = metro ? stone : conc;
    // ---------- the way down ----------
    const y0 = g(0, 0) - (tunnel ? LIFT : 0); if (tunnel) F.quad(P, [-w, y0 - 0.02, 1.2], [w, y0 - 0.02, 1.2], [w, y0 - 0.02, -0.1], [-w, y0 - 0.02, -0.1], [0, 1, 0], road); const n = opera ? 20 : 18, run = Math.min(l - 0.35, 5.6) / n, flat = [];
    if (tunnel) for (let i = 0; i < 56; i++) { const a = -(l * i) / 56, b = -(l * (i + 1)) / 56, y = (z) => y0 - (D + y0 - g(0, -l)) * Math.min(1, -z / (l * 0.85)); F.quad(P, [-w, y(a), a], [w, y(a), a], [w, y(b), b], [-w, y(b), b], [0, 1, 0], road); for (const k of SIDES) F.box(P, Math.min(k * w, k * (w - 0.55)), Math.max(k * w, k * (w - 0.55)), y(b) - 0.4, y(b) + 0.16, b, a, [0.3, 0.29, 0.26]); flat[0] = y(b); }
    else {
      for (let i = 0; i < n; i++) { const y = y0 - ((i + 1) * D) / n, z = -0.35 - i * run; F.quad(P, [-w, y, z], [w, y, z], [w, y + D / n, z], [-w, y + D / n, z], [0, 0, -1], step); F.quad(P, [-w, y, z], [w, y, z], [w, y, z - run], [-w, y, z - run], [0, 1, 0], step.map((v) => v * (1 - i * 0.035))); F.quad(P, [-w, y + 0.004, z], [w, y + 0.004, z], [w, y + 0.004, z - 0.04], [-w, y + 0.004, z - 0.04], [0, 1, 0], [0.42, 0.4, 0.35]); }
      F.quad(P, [-w, y0, 0], [w, y0, 0], [w, y0, -0.35], [-w, y0, -0.35], [0, 1, 0], [0.42, 0.41, 0.38]); flat[0] = y0 - D; F.quad(P, [-w, flat[0], -0.35 - n * run], [w, flat[0], -0.35 - n * run], [w, flat[0], -l], [-w, flat[0], -l], [0, 1, 0], [0.07, 0.068, 0.064]);
      if (!opera) for (const k of SIDES) F.tube(P, [[k * (w - 0.1), y0 + 0.85, 0.05, 0.022], [k * (w - 0.1), y0 + 0.85, -0.35, 0.022], [k * (w - 0.1), y0 + 0.85 - D * 0.95, -0.35 - n * run, 0.022]], [0.3, 0.3, 0.29], 5);
    }
    const bot = Math.min(flat[0], y0 - D) - 0.5, m = Math.max(1, Math.round(l / 5)); for (const k of SIDES) for (let i = 0; i < m; i++) { const a = -(l * i) / m, b = -(l * (i + 1)) / m; F.quad(P, [k * w, bot, a], [k * w, bot, b], [k * w, g(k * w, b) + 0.02, b], [k * w, g(k * w, a) + 0.02, a], [-k, 0, 0], wallT.map((v) => v * 0.4), [0, 1, 0, 1], wallT); }
    const yb = g(0, -l), H = flat[0] + (tunnel ? 3.4 : 2.25); F.quad(P, [-w, H, -l], [w, H, -l], [w, yb + 0.02, -l], [-w, yb + 0.02, -l], [0, 0, 1], wallT); F.quad(P, [-w, bot, -l], [w, bot, -l], [w, H, -l], [-w, H, -l], [0, 0, 1], dark);
    // ---------- the parapet: up one side, round the closed end, down the other ----------
    const X = w + 0.2, B = -l - 0.2, R = tunnel ? 0.05 : Math.min(0.9, X * 0.5), path = [], add = (x, z, end) => path.push({ x, z, end }), k2 = Math.max(1, Math.round(l / (metro ? 2.4 : 1.6)));
    for (let i = 0; i <= k2; i++) add(-X, 0.05 + ((B + R - 0.05) * i) / k2, false); for (let i = 1; i < 5; i++) { const a = PI + (PI / 2) * (i / 5); add(-X + R + Math.cos(a) * R, B + R + Math.sin(a) * R, true); } add(-X + R, B, true); const across = Math.max(1, Math.round((2 * (X - R)) / 1.6)); for (let i = 1; i <= across; i++) add(-X + R + (2 * (X - R) * i) / across, B, false);
    for (let i = 1; i < 5; i++) { const a = -PI / 2 + (PI / 2) * (i / 5); add(X - R + Math.cos(a) * R, B + R + Math.sin(a) * R, true); } add(X, B + R, true); for (let i = 1; i <= k2; i++) add(X, B + R + ((0.05 - B - R) * i) / k2, false);
    const N = path.map((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], L = Math.hypot(b.x - a.x, b.z - a.z); return [(b.z - a.z) / L, -(b.x - a.x) / L]; }); // to the left of the walk: outwards
    const sgn = N[0][0] < 0 ? 1 : -1, V = (i, o, y) => { const p = path[i]; return [p.x + N[i][0] * sgn * o, g(p.x, p.z) + y, p.z + N[i][1] * sgn * o]; };
    const prismOf = (P) => (i, o0, o1, a, b, t, under = false) => { const j = i + 1, n = [(N[i][0] + N[j][0]) / 2 * sgn, 0, (N[i][1] + N[j][1]) / 2 * sgn], len = Math.hypot(path[j].x - path[i].x, path[j].z - path[i].z), u = [0, len / 4, a / 4, b / 4];
      F.quad(P, V(i, o1, a), V(j, o1, a), V(j, o1, b), V(i, o1, b), n, t, u); F.quad(P, V(i, o0, a), V(j, o0, a), V(j, o0, b), V(i, o0, b), [-n[0], 0, -n[2]], t, u); F.quad(P, V(i, o0, b), V(j, o0, b), V(j, o1, b), V(i, o1, b), [0, 1, 0], t); if (under) F.quad(P, V(i, o0, a), V(j, o0, a), V(j, o1, a), V(i, o1, a), [0, -1, 0], t.map((v) => v * 0.5)); }; const prism = prismOf(P);
    if (opera) operaParapet(F, prismOf, { path, V, X, g, w, l, floor: flat[0] }); else for (let i = 0; i < path.length - 1; i++) {
      const len = Math.hypot(path[i + 1].x - path[i].x, path[i + 1].z - path[i].z), solid = path[i].end && path[i + 1].end;
      if (metro) {
        prism(i, -0.17, 0.17, -0.5, 0.2, stone); prism(i, -0.18, 0.18, 0.8, 0.96, stone, true); const nb = Math.max(1, Math.round(len / 0.3)); for (let k = 0; k < nb; k++) { const f = (k + 0.5) / nb, a = V(i, 0, 0), b = V(i + 1, 0, 0), x = a[0] + (b[0] - a[0]) * f, z = a[2] + (b[2] - a[2]) * f, y = a[1] + (b[1] - a[1]) * f; F.lathe(P, x, z, [[0.07, y + 0.2], [0.115, y + 0.36], [0.05, y + 0.62], [0.085, y + 0.8]], stoneD, 7); }
      } else {
        prism(i, -0.16, 0.16, -0.6, 0.6, conc); prism(i, -0.12, 0.13, 0.6, 0.72, slit); prism(i, -0.21, 0.21, 0.72, 0.92, conc, true); // the slit runs dark all round; short blocks carry the coping along the straight parts
        if (!solid) { const a = V(i, 0, 0), b = V(i + 1, 0, 0), q = (f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f], e = 0.16 / len, A = q(0.5 - e), C = q(0.5 + e), n = [N[i][0] * sgn, N[i][1] * sgn]; for (const o of [0.17, -0.17]) F.quad(P, [A[0] + n[0] * o, A[1] + 0.58, A[2] + n[1] * o], [C[0] + n[0] * o, C[1] + 0.58, C[2] + n[1] * o], [C[0] + n[0] * o, C[1] + 0.73, C[2] + n[1] * o], [A[0] + n[0] * o, A[1] + 0.73, A[2] + n[1] * o], [n[0] * Math.sign(o), 0, n[1] * Math.sign(o)], concD); }
      }
    }
    if (!opera) for (const k of SIDES) { const y = g(k * X, 0.05); // the two ends beside the opening
      F.lathe(P, k * X, 0.05, metro ? [[0.4, y - 0.5], [0.4, y + 0.12], [0.35, y + 0.17], [0.35, y + 0.82], [0.4, y + 0.88], [0.4, y + 1], [0.3, y + 1.06], [0, y + 1.12]] : [[0.34, y - 0.5], [0.34, y + 0.58], [0.33, y + 0.72], [0.37, y + 0.72], [0.37, y + 0.91], [0, y + 0.92]], T, 16); if (!metro) F.lathe(P, k * X, 0.05, [[0.345, y + 0.55], [0.345, y + 0.7]], slit, 16); }
    { // the general ground is left out within 8 m of a stairwell (src/world.js): a dark sheet under the paving, so that no sky shows through its seams
      const cut = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n), xs = [...cut(-X - 14, -X, 5), ...cut(X, X + 14, 5)], zs = [...cut(B - 14, B, 5), ...cut(B, 0, Math.ceil(l / 3)).slice(1), ...cut(0, 14, 5).slice(1)], y = (x, z) => g(x, z) - LIFT - 0.14;
      for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < zs.length; j++) { const [x0, x1, z0, z1] = [xs[i], xs[i + 1], zs[j], zs[j + 1]]; if (x0 > -X - 0.01 && x1 < X + 0.01 && z0 > B - 0.01 && z1 < 0.01) continue; F.quad(P, [x0, y(x0, z1), z1], [x1, y(x1, z1), z1], [x1, y(x1, z0), z0], [x0, y(x0, z0), z0], [0, 1, 0], [0.12, 0.118, 0.115]); }
    }
    const stop = (a, b) => W.colliders.addSeg(...place(s, ...a), ...place(s, ...b), "wall"), e = X + 0.15; stop([-e, 0.3], [-e, B - 0.1]); stop([e, 0.3], [e, B - 0.1]); stop([-e, B - 0.15], [e, B - 0.15]); stop([-e, 0.3], [e, 0.3]);
  }
  // ---------- Morris columns: dark green cast iron, a six-sided cornice, a ribbed dome with a spike (photos 43981c02, 3385ad32). The posters are left blank ----------
  for (const [q, p] of COLUMNS) {
    const o = at(q, p), F = frame(geo, terrain(...o) + LIFT, null, 0, 0, 0, 1, { O: o, EX: [1, 0], EZ: [0, 1], keys: {} }), six = (r, y) => [r, y];
    F.lathe(P, 0, 0, [[0.78, -0.2], [0.78, 0.12], [0.7, 0.18], [0.7, 0.5], [0.74, 0.54], [0.67, 0.6]], green, 20); F.lathe(P, 0, 0, [[0.64, 0.6], [0.64, 2.85]], paper, 20); for (let i = 0; i < 3; i++) { const a = (i * 2 * PI) / 3; F.box(P, Math.cos(a) * 0.63 - 0.05, Math.cos(a) * 0.63 + 0.05, 0.6, 2.85, Math.sin(a) * 0.63 - 0.05, Math.sin(a) * 0.63 + 0.05, green, true); }
    F.lathe(P, 0, 0, [[0.67, 2.82], [0.72, 2.9], [0.72, 3.02], [0.95, 3.12], [0.98, 3.2], [0.98, 3.32], [0.8, 3.36], [0.72, 3.42]].map(([r, y]) => six(r, y)), green, 6); F.lathe(P, 0, 0, [[0.6, 3.4], [0.62, 3.52], [0.66, 3.66], [0.6, 3.86], [0.46, 4.02], [0.24, 4.13], [0.1, 4.17], [0.06, 4.3], [0.09, 4.36], [0.02, 4.44], [0, 4.75]], greenL, 14);
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) * (PI / 3); F.ball(P, Math.cos(a) * 0.86, 3.42, Math.sin(a) * 0.86, 0.07, 0.12, 0.07, greenL, 6, 4); } W.colliders.addSeg(...o, ...o, "wall", 0.75);
  }
}
