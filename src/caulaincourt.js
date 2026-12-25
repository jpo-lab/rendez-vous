// The Caulaincourt bridge over the Montmartre cemetery (1887-1888): iron lattice trusses that stand up as parapets,
// guard rails along the kerbs, cast-iron columns below. Sources, sizes and doubts: references/galette.md.
import { terrain, ground } from "./data.js";
import { frame } from "./garnier.js";

const O = [1522.2, -1045], C = 0.7146, S = 0.6995, Q0 = 21.8, Q1 = 166, END = 173.1, LEFT = -8.6, RIGHT = 7.3; // along the bridge from the south, and to the right of it
export const bridgeLocal = (x, z) => [(x - O[0]) * C - (z - O[1]) * S, (x - O[0]) * S + (z - O[1]) * C];
const world = (q, p) => [O[0] + q * C + p * S, O[1] - q * S + p * C];
export const caulaincourtDeck = (x, z) => { const [q, p] = bridgeLocal(x, z); return q > Q0 - 0.5 && q < Q1 + 0.5 && p > -9 && p < 8.6; }; // the cemetery runs through underneath
export const caulaincourtEdge = (x, z) => { const [q, p] = bridgeLocal(x, z); return q > 0.5 && q < 172 && ((p > 6.5 && p < 7.7) || (p < -7.8 && p > -8.9)); }; // no garden railing on the bridge
export const caulaincourtSpan = (x, z) => { const [q, p] = bridgeLocal(x, z); return Math.abs(p) < 2 && q > -2 && q < 175; };

const iron = [0.17, 0.34, 0.33], ironD = [0.11, 0.23, 0.225], ironP = [0.24, 0.42, 0.4], rail = [0.085, 0.05, 0.043], hand = [0.13, 0.15, 0.18], stone = [0.62, 0.57, 0.48], pale = [0.72, 0.68, 0.6], under = [0.07, 0.085, 0.085], P = "opPlain";
export function buildCaulaincourt(geo, W) {
  const h = (q) => terrain(...world(q, 0)), stop = (a, b) => W.colliders.addSeg(...world(...a), ...world(...b), "wall");
  const SPAN = 24, nS = 6, step = (Q1 - Q0) / nS;
  for (let s = 0; s < nS; s++) { // one frame for each span, so that far ones can be left out
    const a = Q0 + s * step, base = h(a), slope = (h(a + step) - base) / step, F = frame(geo, base, {}, a, 0, 0, 1, { O, EX: [C, -S], EZ: [S, C], keys: { opPlain: "mrPlain", opStone: "teStone" } }), Y = (q) => slope * q;
    const bar = (q0, q1, y0, y1, z0, z1, t, all = true) => { const A = Y(q0), B = Y(q1); // follows the slope of the deck
      F.quad(P, [q0, A + y0, z1], [q1, B + y0, z1], [q1, B + y1, z1], [q0, A + y1, z1], [0, 0, 1], t); F.quad(P, [q0, A + y0, z0], [q1, B + y0, z0], [q1, B + y1, z0], [q0, A + y1, z0], [0, 0, -1], t);
      F.quad(P, [q0, A + y1, z0], [q1, B + y1, z0], [q1, B + y1, z1], [q0, A + y1, z1], [0, 1, 0], t); if (all) F.quad(P, [q0, A + y0, z0], [q1, B + y0, z0], [q1, B + y0, z1], [q0, A + y0, z1], [0, -1, 0], t.map((v) => v * 0.6)); };
    for (const [p, d] of [[LEFT, 1], [RIGHT, -1]]) { // d points to the road
      const lo = -0.95, hi = 1.85, z = (u, v) => [Math.min(p + d * u, p + d * v), Math.max(p + d * u, p + d * v)], n = 12, w = step / n;
      bar(0, step, hi - 0.03, hi + 0.03, ...z(-0.28, 0.24), ironP); bar(0, step, hi - 0.3, hi - 0.03, ...z(-0.03, 0.03), iron); bar(0, step, lo, lo + 0.05, ...z(-0.28, 0.24), ironD); bar(0, step, lo, lo + 0.34, ...z(-0.03, 0.03), iron);
      bar(0, step, 0.98, 1.03, ...z(0.17, 0.23), iron); bar(0, step, 0.24, 0.29, ...z(0.17, 0.23), iron); // guard bars in front of the lattice, on the pavement side
      for (let q = 0.07; q < step; q += 0.135) F.quad(P, [q - 0.011, Y(q) + 0.24, p + d * 0.2], [q + 0.011, Y(q) + 0.24, p + d * 0.2], [q + 0.011, Y(q) + 1, p + d * 0.2], [q - 0.011, Y(q) + 1, p + d * 0.2], [0, 0, d], iron);
      for (let i = 0; i < n; i++) { const q0 = i * w, big = i === 0;
        for (const e of big ? [-0.2, 0.2] : [0]) { const [z0, z1] = z(0, 0.2), y = Y(q0); F.box(P, q0 + e - 0.05, q0 + e + 0.05, y + lo, y + hi - 0.03, z0, z1, iron, true); F.box(P, q0 + e - 0.09, q0 + e + 0.09, y + lo, y + hi - 0.03, p - 0.05, p + 0.05, ironP, true); F.box(P, q0 + e - 0.09, q0 + e + 0.09, y + 1.03, y + hi - 0.05, ...z(0.19, 0.215), ironP); }
        const x0 = q0 + 0.1, x1 = q0 + w - 0.1, y0 = lo + 0.34, y1 = hi - 0.3, L = x1 - x0, T = y1 - y0, k = 0.62; // two layers of flat bars, crossing
        for (const m of [1, -1]) for (let c = -T + 0.12; c < L; c += k) { let u0 = Math.max(0, c), u1 = Math.min(L, c + T); if (u1 - u0 < 0.12) continue; const at = (u) => (m > 0 ? x0 + u : x1 - u), v0 = u0 - c, v1 = u1 - c, zz = p + m * 0.022, t = 0.055; const A = [at(u0), y0 + v0 + Y(at(u0))], B = [at(u1), y0 + v1 + Y(at(u1))], N = [-m * t, t];
          for (const f of [1, -1]) F.quad(P, [A[0] - N[0], A[1] - N[1], zz + f * 0.008], [B[0] - N[0], B[1] - N[1], zz + f * 0.008], [B[0] + N[0], B[1] + N[1], zz + f * 0.008], [A[0] + N[0], A[1] + N[1], zz + f * 0.008], [0, 0, f], f === d ? iron : ironP); } }
      const k = d > 0 ? -6.8 : 5.3; if (d > 0 || a < 157) { // guard rail along the kerb: posts with crossed bars
        const e = Math.min(step, 157 - a), top = 1.05; F.tube(P, [[0, Y(0) + top, k, 0.032], [e, Y(e) + top, k, 0.032]], hand, 6); bar(0, e, 0.88, 0.92, k - 0.015, k + 0.015, rail); bar(0, e, 0.3, 0.34, k - 0.015, k + 0.015, rail); const m = Math.round(e / 1.55);
        for (let i = 0; i < m; i++) { const q = (e * i) / m, r = (e * (i + 1)) / m; F.box(P, q - 0.03, q + 0.03, Y(q) + 0.1, Y(q) + top, k - 0.035, k + 0.035, rail, true); for (const [u, v] of [[q, r], [r, q]]) F.tube(P, [[u, Y(u) + 0.34, k, 0.013], [v, Y(v) + 0.88, k, 0.013]], rail, 4, 0, false); }
        stop([a, k], [a + e, k]); } }
    // the deck from below: girders, cross beams, columns with capitals
    F.quad(P, [0, Y(0) - 0.4, LEFT], [step, Y(step) - 0.4, LEFT], [step, Y(step) - 0.4, RIGHT], [0, Y(0) - 0.4, RIGHT], [0, -1, 0], under); for (let i = 0; i < 6; i++) { const q = (step * i) / 6; F.box(P, q - 0.08, q + 0.08, Y(q) - 0.9, Y(q) - 0.4, LEFT, RIGHT, under, true); } for (const p of [-4.6, -0.6, 3.4]) bar(0, step, -0.8, -0.4, p - 0.06, p + 0.06, under);
    if (s) for (const p of [LEFT + 0.1, -3.3, 2, RIGHT - 0.1]) { const g = ground(...world(a, p)) - base, top = -0.95; if (top - g < 1) continue; F.shaft(P, 0, p, g - 0.2, top - 0.55, 0.36, 0.31, iron, 14); F.lathe(P, 0, p, [[0.31, top - 0.55], [0.36, top - 0.5], [0.33, top - 0.42], [0.42, top - 0.2], [0.55, top - 0.12], [0.55, top]], ironP, 14); F.lathe(P, 0, p, [[0.48, g - 0.2], [0.48, g + 0.3], [0.38, g + 0.42]], iron, 12); } // no collider: it would also stop cars on the deck above
  }
  // stone approaches at both ends, with a pier where each truss begins
  const E = (q) => frame(geo, h(q), {}, q, 0, 0, 1, { O, EX: [C, -S], EZ: [S, C], keys: { opPlain: "mrPlain", opStone: "teStone" } });
  for (const [a, b, face] of [[0.4, Q0, 1], [Q1, END - 0.6, -1]]) {
    const F = E(a), base = h(a), top = h(b) - base, low = Math.min(...[a, b].flatMap((q) => [LEFT, 0, RIGHT].map((p) => ground(...world(q, p))))) - base - 0.5, L = b - a;
    for (const [p, d] of [[LEFT, -1], [RIGHT, 1]]) { const z0 = p - 0.24, z1 = p + 0.24; // retaining wall, then its parapet
      for (const [zz, n, y0] of [[d > 0 ? z1 : z0, d, low], [d > 0 ? z0 : z1, -d, -0.1]]) F.quad("opStone", [0, y0, zz], [L, y0, zz], [L, top + 1, zz], [0, 1, zz], [0, 0, n], stone, [0, L / 4, y0 / 4, 0.25]); F.quad(P, [0, 1, z0 - 0.06], [L, top + 1, z0 - 0.06], [L, top + 1.01, z1 + 0.06], [0, 1.01, z1 + 0.06], [0, 1, 0], pale); for (const n of [-1, 1]) { const zz = n > 0 ? z1 + 0.06 : z0 - 0.06; F.quad(P, [0, 0.86, zz], [L, top + 0.86, zz], [L, top + 1.01, zz], [0, 1.01, zz], [0, 0, n], pale); }
      const q = face > 0 ? L - 0.45 : 0.45, y = face > 0 ? top : 0; F.box("opStone", q - 0.45, q + 0.45, low, y + 2.0, p - 0.45, p + 0.45, stone, true); for (const [e, u, v] of [[0.5, 0.9, 1.05], [0.52, 2, 2.1], [0.62, 2.1, 2.2], [0.7, 2.2, 2.42], [0.5, 2.42, 2.55]]) F.box(P, q - e, q + e, y + u, y + v, p - e, p + e, pale, true); }
    const q = face > 0 ? L : 0; F.quad("opStone", [q, low, LEFT], [q, low, RIGHT], [q, (face > 0 ? top : 0) - 0.05, RIGHT], [q, (face > 0 ? top : 0) - 0.05, LEFT], [face, 0, 0], [0.4, 0.37, 0.31], [0, 4, 0, 1.6]); }
}
