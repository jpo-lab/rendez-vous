// The bridges beside the route: Pont Royal (1689), Pont du Carrousel (1939), and the footbridges Léopold-Sédar-Senghor (1999) and des Arts (1984).
// Sizes and their evidence: references/far-bank.md.
import { P, SIDES, dim, facing, pale, ST, STP } from "./pr-kit.js";
import { taper } from "./sacre-coeur.js";
import { figure } from "./garnier.js";
import { ROYAL, CARROUSEL, deckHeight, seineSpan } from "./bridge-heights.js";
export { seineSpan };

const BED = 26.5, WATER = 27.19 - BED, cream = [0.5, 0.45, 0.355], under = [0.2, 0.18, 0.14], steel = [0.07, 0.075, 0.08], green = [0.03, 0.07, 0.055], wood = [0.2, 0.15, 0.105];
const line = (B) => { const dx = B.b[0] - B.a[0], dz = B.b[1] - B.a[1], L = Math.hypot(dx, dz); return { L, u: [dx / L, dz / L], at: (s) => [B.a[0] + (dx * s) / L, B.a[1] + (dz * s) / L] }; };

// One long front of a stone bridge. n = outward direction, out = distance of the face from the middle line; x in the frame runs to the viewer's right.
function flank(geo, B, side, out, { arches, crown, spring, power = 0.5, key = "opStone", rail = [-99, 999], ends = [-2, 2] }) { // rail: where the parapet runs; ends: how far the wall goes past the two ends
  const l = line(B), n = [l.u[1] * side, -l.u[0] * side], deck = (s) => { const p = l.at(s); return deckHeight(B, ...p) - BED; };
  const frameAt = (s0) => { const K = facing(geo, l.at(s0), BED, ...n), d = n[1] * l.u[0] - n[0] * l.u[1]; return { F: K.F, d, x: (s) => d * (s - s0) }; };
  const strip = (F, x, a, b, ya, yb, ta, tb, z, nz, t, k = key) => { const [p, q, y0, y1, u0, u1] = x(a) < x(b) ? [x(a), x(b), ya, yb, ta, tb] : [x(b), x(a), yb, ya, tb, ta], V = nz > 0 ? [[p, y0, z], [q, y1, z], [q, u1, z], [p, u0, z]] : [[q, y1, z], [p, y0, z], [p, u0, z], [q, u1, z]]; F.quad(k, ...V, [0, 0, nz], t, nz > 0 ? [p / 4, q / 4, y0 / 4, u1 / 4] : [q / 4, p / 4, y0 / 4, u1 / 4]); };
  const top = (s) => deck(s) - (s < rail[0] || s > rail[1] ? 0.9 : 0.35);
  const parapet = (F, x, a, b) => { const A = deck(a), C = deck(b); strip(F, x, a, b, A - 0.35, C - 0.35, A - 0.08, C - 0.08, out + 0.22, 1, cream, P); // string course and solid parapet
    const lay = (y0, y1, z, up) => { const [p, q, g0, g1] = x(a) < x(b) ? [x(a), x(b), y0, y1] : [x(b), x(a), y1, y0]; F.quad(P, [p, g0, z[1]], [q, g1, z[1]], [q, g1, z[0]], [p, g0, z[0]], [0, up, 0], up > 0 ? pale : under); };
    lay(A - 0.08, C - 0.08, [out - 0.02, out + 0.22], 1); lay(A - 0.35, C - 0.35, [out - 0.02, out + 0.22], -1); strip(F, x, a, b, A - 0.08, C - 0.08, A + 0.98, C + 0.98, out + 0.02, 1, ST); strip(F, x, a, b, A - 0.1, C - 0.1, A + 0.98, C + 0.98, out - 0.4, -1, ST); lay(A + 1.05, C + 1.05, [out - 0.46, out + 0.08], 1); strip(F, x, a, b, A + 0.9, C + 0.9, A + 1.05, C + 1.05, out + 0.08, 1, cream, P); strip(F, x, a, b, A + 0.9, C + 0.9, A + 1.05, C + 1.05, out - 0.46, -1, cream, P); };
  for (const [a, b, drop = 0] of arches) { const s0 = (a + b) / 2, { F, x } = frameAt(s0), r = (b - a) / 2, sp = spring + WATER, h = deck(s0) - crown - drop - sp, y = (s) => sp + h * Math.max(0, 1 - ((s - s0) / r) ** 2) ** power, n = 30;
    for (let i = 0; i < n; i++) { const p = s0 - r * Math.cos((Math.PI * i) / n), q = s0 - r * Math.cos((Math.PI * (i + 1)) / n), yp = y(p), yq = y(q); strip(F, x, p, q, yp, yq, top(p), top(q), out, 1, ST);
      const m = d2((yq - yp) * -1, q - p), [e, f, ye, yf] = x(p) < x(q) ? [x(p), x(q), yp, yq] : [x(q), x(p), yq, yp], sg = x(p) < x(q) ? 1 : -1; F.quad(key, [f, yf, 0], [e, ye, 0], [e, ye, out], [f, yf, out], [-m[0] * sg, -m[1], 0], [0.42, 0.39, 0.33], [0, out / 4, i / 4, (i + 1) / 4]);
      strip(F, x, p, q, yp, yq, Math.min(yp + 0.5, top(p)), Math.min(yq + 0.5, top(q)), out + 0.05, 1, cream, P); if (p >= rail[0] && q <= rail[1]) parapet(F, x, p, q); }
    for (const e of [a, b]) { const X = x(e), g = e === a ? x(b) > X : x(a) > X; F.quad(key, [X, -1.5, 0], [X, -1.5, out], [X, sp, out], [X, sp, 0], [g ? 1 : -1, 0, 0], [0.45, 0.42, 0.36], [0, out / 4, 0, sp / 4]); } }
  const solid = [[ends[0], arches[0][0]], ...arches.slice(1).map((q, i) => [arches[i][1], q[0]]), [arches[arches.length - 1][1], l.L + ends[1]]].flatMap(([a, b]) => [[a, Math.min(b, rail[0])], [Math.max(a, rail[0]), Math.min(b, rail[1])], [Math.max(a, rail[1]), b]]).filter(([a, b]) => b > a + 0.01);
  for (const [a, b] of solid) { const { F, x } = frameAt((a + b) / 2); strip(F, x, a, b, -1.5, -1.5, top(a), top(b), out, 1, ST); if (a >= rail[0] - 0.01 && b <= rail[1] + 0.01) parapet(F, x, a, b); }
  return { l, deck, frameAt };
}
const d2 = (a, b) => { const l = Math.hypot(a, b) || 1; return [a / l, b / l]; };

// ---------- Pont Royal ----------
function royal(geo) {
  const PIERS = [16.3, 44.2, 72.4, 99.9], w = 2.2, A = [[-6.3, PIERS[0] - w, 0.4], [PIERS[0] + w, PIERS[1] - w], [PIERS[1] + w, PIERS[2] - w], [PIERS[2] + w, PIERS[3] - w], [PIERS[3] + w, 122.6, 0.4]]; // piers from the aerial picture
  for (const [side, out] of [[-1, 8.9], [1, 8.9]]) { const { frameAt, deck } = flank(geo, ROYAL, side, out, { arches: A, crown: 1.75, spring: 0.8, rail: [1, 112.9], ends: [-7.8, 10.2] });
    for (const s of PIERS) { const { F } = frameAt(s), y1 = WATER + 5.9, y2 = Math.min(deck(s) - 0.7, WATER + 10.2), tip = out + 3.65; // pointed cutwater with a stepped pyramid on top
      for (const q of SIDES) { const V = [[q * w, 0, out], [0, 0, tip]], nn = d2(3.65, w), k = (y0, yb, a, b, sh = 1) => { const lo = [[q * w * a, y0, out], [0, y0, out + 3.65 * a]], hi = [[q * w * b, yb, out], [0, yb, out + 3.65 * b]]; const o = q > 0 ? [lo[1], lo[0], hi[0], hi[1]] : [lo[0], lo[1], hi[1], hi[0]]; F.quad("opStone", ...o, [q * nn[0] * sh, 1 - sh, nn[1] * sh], STP, [0, 1.06, y0 / 4, yb / 4]); }; k(-1.5, y1, 1, 1); const m = 9; for (let i = 0; i < m; i++) { const a = 1.05 - (1.05 * i) / m, ya = y1 + ((y2 - y1) * i) / m, yb = y1 + ((y2 - y1) * (i + 1)) / m; k(ya, yb, a, a); const b = 1.05 - (1.05 * (i + 1)) / m, t = [[q * w * a, yb, out], [0, yb, out + 3.65 * a], [0, yb, out + 3.65 * b], [q * w * b, yb, out]]; F.quad(P, ...(q > 0 ? [t[1], t[0], t[3], t[2]] : t), [0, 1, 0], pale); } } }
    const { F } = frameAt(58.2); F.lathe(P, 0, out + 0.25, [[0.1, deck(58.2) - 1.1], [0.55, deck(58.2) - 0.85], [0.6, deck(58.2) - 0.4], [0.3, deck(58.2) - 0.1]], pale, 10); } // carved keystone, simplified
}

// ---------- Pont du Carrousel ----------
const STATUES = [[1685.7, 1784.1, 0.342, -0.94, 34.35], [1720.6, 1797.3, 0.342, -0.94, 34.35], [1641.9, 1904.1, -0.342, 0.94, 34.5], [1677.7, 1916.7, -0.342, 0.94, 34.5]]; // aerial picture; which way they face is assumed
const PYLONS = [[1676.3, 1773.7], [1734.5, 1792.4], [1626.1, 1906.5], [1686.1, 1930]];
function carrousel(geo, W, terrain) {
  const p1 = 47.4, p2 = 93.7, w = 1.9; for (const [side, out] of [[-1, 17.3], [1, 17.3]]) { const { frameAt } = flank(geo, CARROUSEL, side, out, { arches: [[9.5, p1 - w], [p1 + w, p2 - w], [p2 + w, 131.5]], crown: 1.3, spring: 3.1, power: 0.62, rail: [7.4, 129.4] });
    for (const s of [p1, p2]) { const { F } = frameAt(s), y = WATER + 3.7; F.lathe("opStone", 0, out - 0.6, [[2.5, -1.5], [2.5, y]], STP, 20); F.lathe(P, 0, out - 0.6, [[2.7, y - 0.3], [2.7, y], [1.9, y + 0.7], [0.1, y + 1.0]], cream, 20, { hard: true }); } }
  STATUES.forEach(([x, z, nx, nz, base], i) => { const { F, w: at } = facing(geo, [x, z], base, nx, nz), y = 4.1; F.box(P, -1.95, 1.95, -1, 0.45, -2.35, 2.35, pale, true); taper(F, 0, 0, [[1.7, 2.1, 0.45], [1.6, 2.0, 3.45]], { key: "opStone", t: STP }); F.box(P, -1.85, 1.85, 3.45, 3.75, -2.25, 2.25, pale, true); F.box(P, -1.6, 1.6, 3.75, y, -2.0, 2.0, pale, true);
    F.box(P, -0.75, 0.75, y, y + 0.95, -1.5, -0.2, pale, true); F.box(P, -0.8, 0.8, y + 0.95, y + 1.15, -1.55, -0.95, pale, true); // seat
    const t = [0.5, 0.48, 0.43], T = (pts, r) => F.tube(P, pts.map((q) => [q[0], y + q[1], q[2], q[3]]), t, r ?? 9), k = i % 2 ? 1 : -1; T([[0, 0.9, -0.75, 0.55], [0, 1.45, -0.7, 0.42], [0, 1.95, -0.62, 0.52], [0, 2.25, -0.62, 0.36], [0, 2.42, -0.6, 0.14], [0, 2.55, -0.57, 0.13]], 12); F.ball(P, 0, y + 2.82, -0.52, 0.2, 0.27, 0.23, t, 10, 7); F.ball(P, 0, y + 2.92, -0.6, 0.25, 0.22, 0.26, t, 8, 6);
    for (const s of SIDES) { T([[s * 0.25, 1.05, -0.6, 0.36], [s * 0.36, 1.12, 0.35, 0.33], [s * 0.4, 0.7, 0.62, 0.28], [s * 0.36, 0.08, 0.8 + (s === k ? 0.35 : 0), 0.2]]); T([[s * 0.42, 2.18, -0.62, 0.19], [s * 0.66, 1.75, -0.5, 0.15], [s * 0.6, 1.35, 0.05, 0.12], [s * 0.45, 1.3, 0.35, 0.1]], 7); } T([[-0.55, 0.95, 0.35, 0.16], [0, 0.72, 0.62, 0.3], [0.55, 0.95, 0.35, 0.16]]); for (const s of [-0.45, -0.15, 0.15, 0.45]) T([[s, 0.95, 0.5, 0.17], [s * 1.15, 0.05, 0.75, 0.2]], 6); // gown, simplified
    T([[k * 0.85, 0.05, 0.25, 0.1], [k * 0.75, 1.5, 0.1, 0.11]], 7); const c = [[-1.95, -2.35], [1.95, -2.35], [1.95, 2.35], [-1.95, 2.35]].map((q) => at(...q)); c.forEach((q, j) => W.colliders.addSeg(...q, ...c[(j + 1) % 4], "wall")); });
  for (const [x, z] of PYLONS) { const { F } = facing(geo, [x, z], terrain(x, z), 0.342, -0.94); taper(F, 0, 0, [[1.0, 1.0, -1], [1.0, 1.0, 0.9], [0.72, 0.72, 1.1], [0.6, 0.6, 1.5]], { key: P, t: green }); F.shaft(P, 0, 0, 1.5, 9.4, 0.55, 0.45, green, 12); for (let i = 0; i < 5; i++) F.lathe(P, 0, 0, [[0.46 - i * 0.05, 9.4 + i * 0.52], [0.5 - i * 0.05, 9.5 + i * 0.52], [0.24, 9.66 + i * 0.52], [0.24, 9.92 + i * 0.52]], green, 12); W.colliders.addSeg(x - 0.7, z, x + 0.7, z, "wall"); W.colliders.addSeg(x, z - 0.7, x, z + 0.7, "wall"); }
}

// ---------- footbridges ----------
const SEN = { a: [1108.2, 1514.4], b: [1047.8, 1641.8], h: [[0, 33.25], [0.1, 34.5], [0.2, 35.3], [0.3, 35.8], [0.4, 36.1], [0.5, 36.2], [0.6, 36.05], [0.7, 35.6], [0.8, 34.9], [0.9, 33.9], [1, 32.4]] };
const ribbon = (F, X, a, b, y0, y1, z0, z1, t, k = P) => { const [p, q, g, h] = X(a) < X(b) ? [X(a), X(b), y0, y1] : [X(b), X(a), y1, y0]; F.quad(k, [p, g, z1], [q, h, z1], [q, h, z0], [p, g, z0], [0, 1, 0], t); F.quad(k, [p, g - 0.4, z0], [q, h - 0.4, z0], [q, h - 0.4, z1], [p, g - 0.4, z1], [0, -1, 0], dim(t, 0.5)); for (const [z, s] of [[z1, 1], [z0, -1]]) { const V = [[p, g - 0.4, z], [q, h - 0.4, z], [q, h, z], [p, g, z]]; F.quad(k, ...(s > 0 ? V : [V[1], V[0], V[3], V[2]]), [0, 0, s], steel); } };
function senghor(geo) {
  const l = line(SEN), n = [-l.u[1], l.u[0]], N = 26, half = (s) => 7.4 - Math.max(0, s / l.L - 0.6) * 5, y = (s) => { const p = l.at(s); return deckHeight(SEN, ...p) - BED; }, lo = (s) => { const t = s / l.L; return 1.9 + (y(l.L / 2) - 0.9 - 1.9) * (1 - (2 * t - 1) ** 2); };
  for (let i = 0; i < N; i++) { const a = (l.L * i) / N, b = (l.L * (i + 1)) / N, s0 = (a + b) / 2, F = facing(geo, l.at(s0), BED, ...n).F, d = n[1] * l.u[0] - n[0] * l.u[1], X = (s) => d * (s - s0), ha = half(s0); ribbon(F, X, a, b, y(a), y(b), -ha, ha, wood);
    for (const z of [-ha, ha]) { for (const [r, k] of [[1.05, 0.04], [0.8, 0.018], [0.55, 0.018], [0.3, 0.018]]) F.tube(P, [[X(a), y(a) + r, z, k], [X(b), y(b) + r, z, k]], [0.3, 0.31, 0.32], 5); F.tube(P, [[X(a), y(a), z, 0.03], [X(a), y(a) + 1.05, z, 0.03]], steel, 5); }
    for (const z of [-4.6, -2.2, 2.2, 4.6]) { const e = (s) => Math.min(lo(s), y(s) - 0.55); F.tube(P, [[X(a), e(a), z, 0.2], [X(b), e(b), z, 0.2]], steel, 6); if (y(s0) - lo(s0) > 1) { F.tube(P, [[X(s0), e(s0), z, 0.09], [X(a), y(a) - 0.4, z, 0.07]], steel, 5); F.tube(P, [[X(s0), e(s0), z, 0.09], [X(b), y(b) - 0.4, z, 0.07]], steel, 5); } } for (const s of SIDES) if (y(s0) - lo(s0) > 0.7) F.tube(P, [[X(s0), lo(s0), -4.6, 0.08], [X(s0), lo(s0), 4.6, 0.08]], steel, 5); }
}
const ARTS = { a: [2047.2, 1875.2], b: [1997.4, 2020.4] }, AY = 35.4 - BED;
function arts(geo) {
  const l = line(ARTS), n = [-l.u[1], l.u[0]], d = n[1] * l.u[0] - n[0] * l.u[1], at = (s) => { const F = facing(geo, l.at(s), BED, ...n).F; return [F, (q) => d * (q - s)]; }, H = 5.2, S = 22.05, first = 24.9;
  for (let i = 0; i < 6; i++) { const [F] = at(first + i * S), y = WATER + 4.6; F.box("opStone", -1.5, 1.5, -1.5, y, -H, H, STP, true); for (const s of SIDES) F.lathe("opStone", 0, s * H, [[1.5, -1.5], [1.5, y]], STP, 16); F.box(P, -1.6, 1.6, y, y + 0.35, -H, H, cream, true); for (const s of SIDES) F.lathe(P, 0, s * H, [[1.6, y], [1.6, y + 0.35], [0.05, y + 0.36]], cream, 16, { hard: true }); }
  for (let k = 0; k < 7; k++) { const a = Math.max(0, first + (k - 1) * S), b = Math.min(l.L, first + k * S), s0 = first + (k - 0.5) * S, [F, X] = at((a + b) / 2), y0 = WATER + 5.2, h = AY - 0.5 - y0, r = S / 2 - 0.6, y = (s) => y0 + h * Math.sqrt(Math.max(0, 1 - ((s - s0) / r) ** 2)), m = 12;
    ribbon(F, X, a, b, AY, AY, -H, H, wood); for (const z of [-H + 0.3, -1.8, 1.8, H - 0.3]) for (let i = 0; i < m; i++) { const p = Math.max(a, s0 - r * Math.cos((Math.PI * i) / m)), q = Math.min(b, s0 - r * Math.cos((Math.PI * (i + 1)) / m)); if (q <= p) continue; F.tube(P, [[X(p), y(p), z, 0.13], [X(q), y(q), z, 0.13]], steel, 6); if (AY - 0.4 - y(q) > 0.5) { F.tube(P, [[X(q), y(q), z, 0.06], [X(q), AY - 0.4, z, 0.06]], steel, 5); F.tube(P, [[X(p), y(p), z, 0.045], [X(q), AY - 0.4, z, 0.045]], steel, 4); } }
    for (const z of [-H, H]) { for (const [u, t] of [[1.15, 0.045], [0.12, 0.03]]) F.tube(P, [[X(a), AY + u, z, t], [X(b), AY + u, z, t]], steel, 5); const c = Math.round((b - a) / 1.8); for (let i = 0; i < c; i++) { const p = a + ((b - a) * i) / c, q = a + ((b - a) * (i + 1)) / c; F.tube(P, [[X(p), AY, z, 0.03], [X(p), AY + 1.15, z, 0.03]], steel, 4); F.tube(P, [[X(p), AY + 0.12, z, 0.018], [X(q), AY + 1.12, z, 0.018]], steel, 4); F.tube(P, [[X(p), AY + 1.12, z, 0.018], [X(q), AY + 0.12, z, 0.018]], steel, 4); }
      if (k < 6) { const L = X(first + k * S); F.tube(P, [[L, AY, z, 0.09], [L, AY + 3.3, z, 0.05]], steel, 7); F.lathe(P, L, z, [[0.09, AY + 3.3], [0.22, AY + 3.75]], [0.6, 0.55, 0.42], 8); F.lathe(P, L, z, [[0.27, AY + 3.75], [0.05, AY + 4.05]], steel, 8); } } }
}
export function buildSeineBridges(geo, W, terrain) { royal(geo); carrousel(geo, W, terrain); senghor(geo); arts(geo); }
