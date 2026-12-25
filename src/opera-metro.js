// The two entrances of the metro station Opéra that stand on the square, one on each island, with the stone balustrades that Joseph
// Cassien-Bernard drew for this square instead of Guimard's ironwork. Outlines, direction and number of steps: OpenStreetMap (nodes
// 688074786 and 688074807, walls 339023635 and 339030857). Look: street photos of 2025 and 2026, Panoramax 5e84a067, 922f2371, 5d2a40b2,
// 26ed7f33, b55938ac, 179deb77. None of them shows a sign or a map on these two entrances, so there is none here.
// The way down, the hole in the paving and the walls that stop the car are shared with the stairways of src/champs-stairs.js.
const PI = Math.PI, SIDES = [-1, 1];
const S = (a, b, c, d) => { const o = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], e = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2], l = Math.hypot(e[0] - o[0], e[1] - o[1]); return { o, d: [(e[0] - o[0]) / l, (e[1] - o[1]) / l], w: Math.hypot(a[0] - b[0], a[1] - b[1]) / 2 - 0.2, l: l - 0.2, kind: "opera" }; }; // the two ends of the open side, then of the closed side
export const OPERA_WELLS = [S([1625.4, 574.4], [1634.8, 571.7], [1623.9, 568.9], [1633.3, 566.3]), S([1644.03, 610.88], [1637.83, 612.68], [1645.7, 616.7], [1639.4, 618.5])]; // north island, stairs towards the opera; south island, stairs towards Rue de la Paix. Its open side is drawn 0.5 m further in than mapped, where the paving of the island has a joint
// The survey measured the ground inside the stairwells, so that the paving sagged by up to a metre round them: levelled between the corners of the island
export function fillWells(edit, ground) {
  for (const s of OPERA_WELLS) { const at = (u, v) => [s.o[0] - s.d[1] * u + s.d[0] * v, s.o[1] + s.d[0] * u + s.d[1] * v], U = s.w + 5, V0 = -3, V1 = s.l + 5, H = [[-U, V0], [U, V0], [-U, V1], [U, V1]].map((q) => ground(...at(...q))), c = at(0, s.l / 2), R = s.w + s.l;
    edit(c[0] - R, c[0] + R, c[1] - R, c[1] + R, (x, z, h) => { const a = x - s.o[0], b = z - s.o[1], u = b * s.d[0] - a * s.d[1], v = a * s.d[0] + b * s.d[1]; if (Math.abs(u) > s.w + 1.2 || v < -1.2 || v > s.l + 1.2) return h; const p = (u + U) / (2 * U), q = (v - V0) / (V1 - V0); return Math.max(h, (H[0] * (1 - p) + H[1] * p) * (1 - q) + (H[2] * (1 - p) + H[3] * p) * q); }); }
}
export const byOpera = (p) => Math.hypot(p[0] - 1635, p[1] - 592) < 90;

const stone = [0.5, 0.455, 0.37], pale = [0.56, 0.51, 0.42], stoneD = [0.38, 0.345, 0.28], iron = [0.02, 0.022, 0.024], white = [0.72, 0.71, 0.68], granite = [0.34, 0.335, 0.32];
// path: the line of the parapet, round corners included. V(i, o, y): its point i, o metres outwards, y above the pavement
export function operaParapet(F, prismOf, { path, V, X, g, w, l, floor }) {
  const P = "opPlain", prism = prismOf(P);
  for (let i = 0; i + 1 < path.length; i++) {
    const solid = path[i].end && path[i + 1].end && Math.hypot(path[i + 1].x - path[i].x, path[i + 1].z - path[i].z) < 0.9; prism(i, -0.21, 0.21, -0.5, 0.24, stone); prism(i, -0.17, 0.17, 0.24, 0.3, pale); prism(i, -0.25, 0.25, 0.9, 1.0, pale, true); prism(i, -0.21, 0.21, 1.0, 1.07, stone);
    if (solid) { prism(i, -0.15, 0.15, 0.3, 0.9, stone); continue; }
    const a = V(i, 0, 0), b = V(i + 1, 0, 0), len = Math.hypot(b[0] - a[0], b[2] - a[2]), ux = (b[0] - a[0]) / len, uz = (b[2] - a[2]) / len, at = (s, o, y) => [a[0] + ux * s - uz * o, a[1] + ((b[1] - a[1]) * s) / len + y, a[2] + uz * s + ux * o];
    for (const [s0, s1] of [[0, 0.21], [len - 0.21, len]]) { for (const k of SIDES) F.quad(P, at(s0, k * 0.15, 0.3), at(s1, k * 0.15, 0.3), at(s1, k * 0.15, 0.9), at(s0, k * 0.15, 0.9), [-uz * k, 0, ux * k], stone); const e = s0 ? s0 : s1, q = s0 ? -1 : 1; F.quad(P, at(e, -0.15, 0.3), at(e, 0.15, 0.3), at(e, 0.15, 0.9), at(e, -0.15, 0.9), [ux * q, 0, uz * q], stoneD); }
    const n = Math.max(2, Math.round((len - 0.42) / 0.255)); for (let k = 0; k < n; k++) { const [x, y, z] = at(0.21 + ((len - 0.42) * (k + 0.5)) / n, 0, 0); F.lathe(P, x, z, [[0.085, y + 0.3], [0.085, y + 0.34], [0.055, y + 0.37], [0.115, y + 0.5], [0.095, y + 0.6], [0.045, y + 0.76], [0.07, y + 0.82], [0.085, y + 0.86], [0.085, y + 0.9]], pale, 8); }
  }
  for (const s of SIDES) { const x = s * X, y = g(x, 0.05); F.lathe(P, x, 0.05, [[0.56, y - 0.4], [0.56, y + 0.1], [0.55, y + 0.14], [0.5, y + 0.18], [0.5, y + 0.84], [0.55, y + 0.89], [0.55, y + 0.96], [0.5, y + 1.0], [0.5, y + 1.12], [0.53, y + 1.15], [0.52, y + 1.2], [0.36, y + 1.29], [0.18, y + 1.35], [0, y + 1.37]], stone, 24, { hard: true }); } // the two round posts at the head of the stairs
  { // the white lintel over the passage, with its round lights
    const y1 = -0.34, y0 = floor + 2.25, z = -l + 0.02; F.quad(P, [-w, y0, z], [w, y0, z], [w, y1, z], [-w, y1, z], [0, 0, 1], white); F.box(P, -w, w, y1, y1 + 0.06, -l, z + 0.03, stoneD); const n = w > 4 ? 5 : 4, m = (y0 + y1) / 2, r = Math.min(0.13, (y1 - y0) * 0.36);
    for (let i = 0; i < n; i++) { const x = -w + (2 * w * (i + 0.5)) / n; F.disc(P, x, m, z + 0.012, r * 1.25, [0.12, 0.12, 0.12], 14); F.disc(P, x, m, z + 0.02, r, [1.2, 1.18, 1.05], 14); } }
  { // iron handrails: two free ones that start on the pavement, one along each wall
    const y = g(0, 0), drop = y - floor, run = -(l - 0.55); for (const s of SIDES) { const x = (s * w) / 3; F.tube(P, [[x, y - 0.1, 0.32, 0.024], [x, y + 0.9, 0.32, 0.024], [x, y + 0.98, 0.24, 0.024], [x, y + 0.98, -0.1, 0.024], [x, y + 0.98 - drop, run, 0.024]], iron, 6); F.tube(P, [[x, y + 0.55, 0.32, 0.014], [x, y + 0.55, -0.1, 0.014], [x, y + 0.55 - drop, run, 0.014]], iron, 4); for (const t of [0.02, 0.35, 0.7, 0.98]) F.tube(P, [[x, y - drop * t - 0.05, -0.1 + (run + 0.1) * t, 0.018], [x, y + 0.98 - drop * t, -0.1 + (run + 0.1) * t, 0.018]], iron, 4);
      F.tube(P, [[s * (w - 0.1), y + 0.9, 0, 0.022], [s * (w - 0.1), y + 0.9 - drop, run, 0.022]], iron, 5); } }
  { const n = 8, a = -X + 0.42, L = -2 * a, at = (i, z, e) => { const x = a + (L * i) / n; return [x, g(x, z) + e, z]; }; for (let i = 0; i < n; i++) { F.quad(P, at(i, 0.75, 0.055), at(i + 1, 0.75, 0.055), at(i + 1, -0.1, 0.055), at(i, -0.1, 0.055), [0, 1, 0], granite); for (const z of [0.75, -0.1]) F.quad(P, at(i, z, -0.12), at(i + 1, z, -0.12), at(i + 1, z, 0.055), at(i, z, 0.055), [0, 0, z > 0 ? 1 : -1], granite); } } // pale strip of granite before the first step
}
