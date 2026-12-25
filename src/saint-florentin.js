// Hôtel de Saint-Florentin (Hôtel de Talleyrand), 1767 to 1769: 254 to 258 Rue de Rivoli, between Rue Saint-Florentin (west) and Rue de Mondovi (east).
// Sizes measured on round street photos laid square to the wall and on the laser survey: references/rue-de-rivoli.md, last section.
import { kit, IRON, PI, UP, DOWN, UNIT, PAINT, CASEMENT, tone } from "./rivoli-kit.js";
import { slopes, flat, starts, fence, P } from "./block-kit.js";
import { facing } from "./ce-kit.js";

export const florentinBlock = (o) => starts(o, 1052.97, 1009.84);
// Scraps of mapped fence about a metre long that stood as blank slabs: across this gate, at both ends of the Marine's side front, and at the two corners of Rue Balzac.
const SCRAPS = [[1014.3, 1025.3, 5], [970.4, 1049.4, 1], [983.4, 1055.5, 1], [-746.8, 376.8, 1], [-756.7, 371.2, 1]];
export const cornerScrap = (x, z) => SCRAPS.some(([a, b, r]) => Math.hypot(x - a, z - b) < r);
const BASE = 32.95, SW = [1003.19, 1047.47], SE = [1038.13, 1064.57], NE = [1062.6, 1014.06], NW = [1025.29, 1001.48];
const TINT = [1.04, 0.72, 0], PALE = [0.62, 0.6, 0.53], GREEN = [0.022, 0.04, 0.032], ZINC = [0.2, 0.212, 0.225], CUT = 2, DEEP = 8; // CUT: how far the upper floors stand back from the corner; DEEP: depth of the low part on Rue de Mondovi
const LEDGE = 7.65, EAVES = 17.65, F2 = 13.3, HW = 0.72, WIN = [[0.7, 2.55, 0.64], [3.3, 6.5, HW], [7.75, 11.85, HW], [14.0, 16.2, 0.69]]; // foot, head and half width of the windows, floor by floor
const LOWCOR = [[7.12, 0.14, 0.14], [7.26, 0.16, 0.3], [7.42, 0.23, 0.5]], TOPCOR = [[16.78, 0.14, 0.1], [17.1, 0.13, 0.42], [17.23, 0.2, 0.62], [17.43, 0.22, 0.78]]; // mouldings: height, thickness, how far they stand out

// A street front: a point s metres from its left end, d metres in front of it.
export const front = (A, B) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), e = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], n = [-e[1], 0, e[0]], at = (s, d = 0) => [A[0] + e[0] * s + n[0] * d, A[1] + e[1] * s + n[2] * d]; return { L, n, at, kit: (geo, s, d = 0, base = BASE, tint = TINT) => kit(geo, ...at(s, d), n, base, tint) }; };
const RIV = front(SW, SE), MON = front(SE, NE), FLO = front(NW, SW);

export const moulding = (K, x, X, list, e0 = 0, e1 = 0) => { for (const [y, h, d] of list) K.box(x - e0 * d, X + e1 * d, y, y + h, -0.05, d); };
export function pierced(K, w, y0, y1, C, k, mode, ledge) { // wall of one floor with its windows
  const [a, b, hw] = Array.isArray(k) ? k : WIN[k], o = { mode, ledge }; if (!C.length) return K.wall(0, w, y0, y1, o); K.wall(0, w, y0, a, o); K.wall(0, w, b, y1, o); let from = 0; for (const c of C) { K.wall(from, c - hw, a, b, o); from = c + hw; } K.wall(from, w, a, b, o);
  for (const c of C) { K.reveal(c - hw, c + hw, a, b, 0.32); K.pane(c - hw, c + hw, a, b, -0.32, CASEMENT, 5, Math.floor(Math.abs(Math.sin(c * 91 + a * 9 + K.at(0, 0, 0)[0])) * 230)); }
}
const surround = (K, c, k, d = 0.07, m = 0.24) => { const [a, b, hw] = WIN[k]; for (const s of [-1, 1]) K.box(s < 0 ? c - hw - m : c + hw, s < 0 ? c - hw : c + hw + m, a - (k === 3 ? 0.2 : 0), b, 0, d, K.light, "frStone", false); K.band(c - hw - m, c + hw + m, b, m, d); if (k === 3) K.band(c - hw - m - 0.04, c + hw + m + 0.04, a - 0.3, 0.12, d + 0.06); };
function bars(K, c, near) { // iron grille of a ground-floor window
  const [a, b, hw] = WIN[0], n = near ? 9 : 6; for (let i = 0; i < n; i++) { const x = c - hw + 0.04 + ((2 * hw - 0.08) * i) / (n - 1); K.paint(x - 0.014, x + 0.014, a, b - 0.03, 0.05, IRON); } for (const y of [a + 0.14, b - 0.2]) K.paint(c - hw - 0.06, c + hw + 0.06, y, y + 0.035, 0.06, IRON);
}
function guard(K, c, near) { // the small iron balcony of a first-floor window, on two consoles
  const w = 1.1, d = 0.36; K.box(c - w, c + w, 3.14, 3.3, 0, d); if (near) K.box(c - w + 0.05, c + w - 0.05, 3.04, 3.14, 0, d * 0.7); if (near) for (const s of [-1, 1]) K.bracket(c + s * 0.93, 0.13, 3.06, 0.62, 0.27); if (near) K.box(c - 0.72, c + 0.72, 2.7, 2.96, 0, 0.03, K.light, "frStone", false);
  K.G("frRail").quad(K.at(c - w + 0.05, 3.3, d - 0.04), K.at(c + w - 0.05, 3.3, d - 0.04), K.at(c + w - 0.05, 4.2, d - 0.04), K.at(c - w + 0.05, 4.2, d - 0.04), K.n, [-0.3, 1.3, 0, 1], [1, 1, 1]); K.box(c - w + 0.03, c + w - 0.03, 4.18, 4.22, d - 0.07, d - 0.01, IRON, "frGlass");
  for (const [s, N] of [[-1, K.left], [1, K.right]]) { const x = c + s * (w - 0.05); K.G("frRail").quad(K.at(x, 3.3, 0), K.at(x, 3.3, d - 0.04), K.at(x, 4.2, d - 0.04), K.at(x, 4.2, 0), N, [0.4, 0.62, 0, 1], [1, 1, 1]); }
}
// Balusters between two posts of a plain rail; at(u, d): the point u metres along, d metres outwards (straight or round the corner).
function balusters(K, at, dirs, u0, u1, y, h, near) {
  const n = Math.max(1, Math.round((u1 - u0) / 0.29)), prof = [[0.055, 0], [0.1, 0.3], [0.045, 0.72], [0.075, 1]], g = K.G("frStone"), k = h - 0.26;
  for (let i = 0; i < n; i++) { const u = u0 + ((u1 - u0) * (i + 0.5)) / n, sides = near ? 4 : 1; for (let j = 0; j + 1 < prof.length; j++) for (let q = 0; q < sides; q++) { if (q === 2) continue; /* the back, towards the wall */ const [r, v] = prof[j], [R, V] = prof[j + 1], a = [[-1, 1], [1, 1], [1, -1], [-1, -1]][q], b = [[1, 1], [1, -1], [-1, -1], [-1, 1]][q], pt = (c, r, v) => { const p = at(u + c[0] * r, c[1] * r * (near ? 1 : 0.5)); return [p[0], K.base + y + 0.13 + v * k, p[1]]; }; g.quad(pt(a, r, v), pt(b, r, v), pt(b, R, V), pt(a, R, V), dirs(u)[q], UNIT, tone(K.light, q === 0 ? 1 : 0.86)); } }
}
export function parapet(K, x, X, y, d, posts, near, h = 0.95) { // stone balustrade: posts = [middle, half width], ...
  K.box(x, X, y, y + 0.13, d - 0.11, d + 0.11); K.box(x - 0.02, X + 0.02, y + h - 0.13, y + h, d - 0.13, d + 0.13); const n = K.n, v = (a) => a.map((q) => -q), N = [n, K.right, v(n), K.left], L = [...posts].sort((a, b) => a[0] - b[0]);
  for (const [c, w] of L) K.box(Math.max(x, c - w), Math.min(X, c + w), y, y + h - 0.13, d - 0.1, d + 0.1, tone(K.light, 0.97), "frStone", false);
  for (let i = 0; i + 1 < L.length; i++) balusters(K, (u, o) => { const p = K.at(u, 0, d + o); return [p[0], p[2]]; }, () => N, L[i][0] + L[i][1], L[i + 1][0] - L[i + 1][1], y, h, near);
}
function head(K, c, kind) { // over a second-floor window: frieze, then a straight ledge, a triangle or a curve
  const w = 1.32, y = 12.52; if (kind !== "flat" || K.close) for (const s of [-1, 1]) K.bracket(c + s * 1.08, 0.09, y, 0.6, 0.2); K.box(c - w, c + w, y, y + 0.12, 0, 0.26); K.box(c - w - 0.1, c + w + 0.1, y + 0.12, y + 0.27, 0, 0.38); if (kind === "flat") return;
  const W = w + 0.1, y0 = y + 0.27, H = 0.72, n = kind === "tri" ? 2 : 10, f = (t) => (kind === "tri" ? H * (1 - Math.abs(t)) : H * Math.sqrt(Math.max(0, 1 - t * t * 0.96)) - H * 0.2 * t * t);
  for (let i = 0; i < n; i++) { const a = -1 + (2 * i) / n, b = -1 + (2 * (i + 1)) / n, xa = c + a * W, xb = c + b * W, ya = y0 + f(a), yb = y0 + f(b), l = Math.hypot(xb - xa, yb - ya), N = K.dir(-(yb - ya) / l, (xb - xa) / l, 0), T = 0.13;
    K.quad([xa, y0, 0.05], [xb, y0, 0.05], [xb, yb, 0.05], [xa, ya, 0.05], K.n, tone(K.tint, 0.8)); K.quad([xa, Math.max(y0, ya - T), 0.38], [xb, Math.max(y0, yb - T), 0.38], [xb, yb, 0.38], [xa, ya, 0.38], K.n, K.light); K.quad([xa, ya, 0.38], [xb, yb, 0.38], [xb, yb, 0], [xa, ya, 0], N, tone(K.light, 0.9)); K.quad([xa, Math.max(y0, ya - T), 0.05], [xb, Math.max(y0, yb - T), 0.05], [xb, Math.max(y0, yb - T), 0.38], [xa, Math.max(y0, ya - T), 0.38], K.dir(0, -1, 0), tone(K.light, 0.55)); }
}
// Small blocks under the cornice on a dark ground: a face and one flank each, which is all one sees from below.
export const dentils = (K, x, X, y, h, d, gap) => { const n = Math.round((X - x) / gap), w = (X - x) / n; K.quad([x, y, 0.12], [X, y, 0.12], [X, y + h, 0.12], [x, y + h, 0.12], K.n, tone(K.tint, 0.5)); for (let i = 0; i < n; i++) { const a = x + (i + 0.25) * w, b = a + w * 0.52; K.quad([a, y, d], [b, y, d], [b, y + h, d], [a, y + h, d], K.n, K.light); K.quad([b, y, d], [b, y, 0.12], [b, y + h, 0.12], [b, y + h, d], K.right, tone(K.light, 0.8)); } };
function top(K, x, X, e0, e1, dies) { // dentils, cornice and the low blocking course above it
  K.band(x, X, 16.42, 0.1, 0.05); moulding(K, x, X, TOPCOR, e0, e1); dentils(K, x, X, 16.92, 0.16, 0.26, 0.27); K.box(x, X, EAVES, 18.0, -0.7, -0.35, tone(K.light, 0.95)); for (const c of dies) K.box(Math.max(x, c - 0.5), Math.min(X, c + 0.5), EAVES, 18.14, -0.75, -0.28);
}
// One stretch of front, w metres wide, drawn in its own plane. lower, upper: middles of the windows below and above the balcony.
function stretch(K, w, foot, { lower, upper = lower, heads = [], channel = false, balcony = 0, round = 0, consoles = [], posts = [], near = true, returns = 0, sides = [1, 1], e = [0, 0], tall = true, dies = [], u0 = 0, u1 = w }) { // returns: how far the stretch stands proud of its neighbours, on which sides
  const E = returns ? e.map((v, i) => (sides[i] ? 1 : v)) : e, on = [0, 1].map((i) => (returns && sides[i] ? returns : 0));
  K.close = near; const mode = channel ? 2 : 1; pierced(K, w, 0.55, 3.0, lower, 0, mode, 3.2); pierced(K, w, 3.0, LEDGE, lower, 1, mode, 7.1); K.wall(0, w, foot, 0.55, { ledge: 9 }); K.box(0, w, foot, 0.55, 0, 0.07, tone(K.light, 0.9));
  for (const [x, N, k] of [[0, K.left, 0], [w, K.right, 1]]) if (on[k]) K.quad([x, foot, x ? 0 : -returns], [x, foot, x ? -returns : 0], [x, tall ? EAVES : LEDGE, x ? -returns : 0], [x, tall ? EAVES : LEDGE, x ? 0 : -returns], N, tone(K.tint, 0.85));
  for (const c of lower) { bars(K, c, near); guard(K, c, near); surround(K, c, 1); } if (!channel) K.band(0, w, 6.82, 0.09, 0.05);
  if (balcony) { const [a, b] = Array.isArray(balcony) ? balcony : [0, w], D = 0.95; moulding(K, 0, w, LOWCOR.slice(0, 2), ...E); if (a > 0 || b < w) moulding(K, 0, w, LOWCOR, ...E); for (const c of consoles) { K.box(c - 0.33, c + 0.33, 7.0, 7.2, 0, D - 0.12); K.bracket(c, 0.25, 7.02, 1.5, D - 0.2); }
    const x0 = a - (a > 0 || !on[0] ? 0 : 0.08), x1 = b + (b < w || !on[1] ? 0 : 0.08); K.box(x0 + 0.06, x1 - 0.06, 7.2, 7.4, 0, D - 0.08); K.box(x0, x1, 7.4, LEDGE + 0.02, 0, D); parapet(K, x0 + 0.05, x1 - 0.05, LEDGE + 0.02, D - 0.2, posts, near); for (const [x, k] of [[x0 + 0.12, 0], [x1 - 0.12, 1]]) if (!round || k === round - 1) K.box(x - 0.1, x + 0.1, LEDGE, LEDGE + 0.97, 0, D - 0.3);
  } else moulding(K, 0, w, LOWCOR, ...E);
  if (!tall) return;
  const up = (c) => c > u0 && c < u1; { const span = (y0, y1, k) => { const C = upper.map((c) => c - u0), Q = u0 ? K.sub(u0) : K; pierced(Q, u1 - u0, y0, y1, C, k, 1, k === 2 ? 14.4 : 17.1); }; span(LEDGE, F2, 2); span(F2, EAVES, 3); }
  upper.forEach((c, i) => { if (!up(c)) return; surround(K, c, 2, 0.08, 0.27); surround(K, c, 3); head(K, c, heads[i] || "flat"); K.paint(c - 0.69, c + 0.69, 14.16, 14.19, 0.02, IRON); K.paint(c - 0.69, c + 0.69, 14.3, 14.33, 0.02, IRON);
    if (!balcony || (Array.isArray(balcony) && (c < balcony[0] || c > balcony[1]))) { parapet(K, c - 1.12, c + 1.12, LEDGE, 0.2, [[c - 0.97, 0.15], [c + 0.97, 0.15]], false, 0.8); } });
  top(K, u0, u1, ...E, dies);
}
const pipe = (K, x, foot) => K.box(x - 0.07, x + 0.07, foot + 0.6, 16.7, 0.02, 0.16, [0.5, 0.49, 0.45], "frGlass", false);

// The corner of Rue de Mondovi: square below, cut off above, with a balcony that runs round it and a white glazed bay.
function corner(geo) {
  const A = RIV.at(RIV.L - CUT, 0.12), B = MON.at(CUT, 0.12), F = front(A, B), K = F.kit(geo, 0), w = F.L, c = w / 2, r = 1.8, C = RIV.at(RIV.L - 0.73, -0.73), g = K.G("frStone");
  const ray = (a, q) => { const s = Math.sin(a), k = Math.cos(a); return [C[0] + q * (RIV.n[0] * k + MON.n[0] * s), C[1] + q * (RIV.n[2] * k + MON.n[2] * s)]; }, N = (a) => { const s = Math.sin(a), k = Math.cos(a), v = [RIV.n[0] * k + MON.n[0] * s, 0, RIV.n[2] * k + MON.n[2] * s], l = Math.hypot(...v); return v.map((q) => q / l); }, V = (p, y) => [p[0], BASE + y, p[1]], n = 12;
  for (let i = 0; i < n; i++) { const a = ((PI / 2) * i) / n, b = ((PI / 2) * (i + 1)) / n, m = N((a + b) / 2), band = (y0, y1, q, k = 1) => g.quad(V(ray(a, q), y0), V(ray(b, q), y0), V(ray(b, q), y1), V(ray(a, q), y1), m, UNIT, tone(K.light, k));
    band(7.2, 7.4, r - 0.08, 0.95); band(7.4, LEDGE + 0.02, r); g.quad(V(ray(a, 0), 7.2), V(ray(b, 0), 7.2), V(ray(b, r), 7.2), V(ray(a, r), 7.2), DOWN, UNIT, tone(K.light, 0.55)); g.quad(V(ray(a, r), LEDGE + 0.02), V(ray(b, r), LEDGE + 0.02), V(ray(b, 0), LEDGE + 0.02), V(ray(a, 0), LEDGE + 0.02), UP, UNIT, tone(K.light, 0.88));
    const y = LEDGE + 0.02; for (const [y0, y1, o] of [[y, y + 0.13, 0.11], [y + 0.82, y + 0.95, 0.13]]) { band(y0, y1, r - 0.2 + o); g.quad(V(ray(a, r - 0.2 + o), y1), V(ray(b, r - 0.2 + o), y1), V(ray(b, r - 0.2 - o), y1), V(ray(a, r - 0.2 - o), y1), UP, UNIT, tone(K.light, 0.9)); g.quad(V(ray(b, r - 0.2 - o), y0), V(ray(a, r - 0.2 - o), y0), V(ray(a, r - 0.2 - o), y1), V(ray(b, r - 0.2 - o), y1), m.map((q) => -q), UNIT, tone(K.light, 0.8)); } }
  const R = r - 0.2; balusters(K, (u, o) => ray(u / R, R + o), (u) => { const a = N(u / R), t = [a[2], 0, -a[0]]; return [a, t, a.map((q) => -q), t.map((q) => -q)]; }, 0.16, (R * PI) / 2 - 0.16, LEDGE + 0.02, 0.95, true);
  { const O = SE, tri = [A, B, O].map((p) => V(p, LEDGE)); g.quad(tri[0], tri[2], tri[1], tri[1], UP, UNIT, tone(K.light, 0.85)); } // the floor between the cut wall and the square corner
  pierced(K, w, LEDGE, F2, [], 2, 1, 14.4); pierced(K, w, F2, EAVES, [c], 3, 1, 17.1); surround(K, c, 3); top(K, 0, w, 0.41, 0.41, [0.3, w - 0.3]);
  // the bay: three panes between white posts, a tall white head
  const a = 1.12, b = 0.72, o = 1.05, Q = [[c - a, 0], [c - b, o], [c + b, o], [c + a, 0]].map(([x, d]) => { const p = K.at(x, 0, d); return [p[0], p[2]]; });
  for (let i = 0; i < 3; i++) { const S = front(Q[i], Q[i + 1]), k = S.kit(geo, 0), y0 = LEDGE + 0.02, W = S.L, box = (x, X, y, Y, d0, d1, t = 1) => k.box(x, X, y, Y, d0, d1, PALE.map((q) => q * t), "frGlass"); box(0, W, y0, y0 + 0.62, -0.06, 0.03); k.pane(0.05, W - 0.05, y0 + 0.62, 11.75, 0, CASEMENT, 7, 40 + i * 60); for (const x of [0.04, W - 0.04]) box(x - 0.09, x + 0.09, y0, 11.8, -0.06, 0.07); for (const [y, h, d] of [[11.75, 0.16, 0.1], [11.91, 0.48, 0.05], [12.39, 0.14, 0.16], [12.53, 0.16, 0.26]]) box(-d * 0.4, W + d * 0.4, y, y + h, -0.1, d, 0.97); }
  { const p = Q.map((q) => V(q, 12.69)), z = K.at(c, 13.1, 0); for (let i = 0; i < 3; i++) K.G("frGlass").quad(p[i], p[i + 1], z, z, UP, PAINT, ZINC); }
}

// The screen of the court on Rue Saint-Florentin: a gate with an arched door between two open rows of columns.
function screen(geo, x0, x1) {
  const K = FLO.kit(geo, x0), w = x1 - x0, c = w / 2, h = 4.2, foot = -1.6, g = K.G("frStone"), G0 = -0.7; // G0: the pavement, lower here than on Rue de Rivoli
  const column = (x, d, y0, y1, r) => { K.box(x - r * 1.35, x + r * 1.35, foot, y0, d - r * 1.35, d + r * 1.35); const prof = [[1.3, y0], [1.3, y0 + 0.14], [1.02, y0 + 0.24], [1, y0 + 1.8], [0.86, y1 - 0.62], [0.95, y1 - 0.56], [0.86, y1 - 0.5], [0.88, y1 - 0.36], [1.22, y1 - 0.18]], n = 14; for (let j = 0; j + 1 < prof.length; j++) { const [p, y] = prof[j], [q, Y] = prof[j + 1], up = (p - q) * r / (Math.hypot((p - q) * r, Y - y) || 1), row = (R, yy) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * 2 * PI, N = K.dir(Math.cos(a), up, Math.sin(a)); return g.v(...K.at(x + R * r * Math.cos(a), yy, d + R * r * Math.sin(a)), ...N, 0.3, 0.5, ...tone(K.light, 1)); }), lo = row(p, y), hi = row(q, Y); for (let i = 0; i < n; i++) { g.tri(lo[i], hi[i + 1], lo[i + 1]); g.tri(lo[i], hi[i], hi[i + 1]); } } K.box(x - r * 1.3, x + r * 1.3, y1 - 0.18, y1, d - r * 1.3, d + r * 1.3); };
  const entab = (a, b, d0, d1, e) => { K.box(a, b, 5.95, 6.9, d0, d1, K.tint); K.box(a - e * 0.05, b + e * 0.05, 6.3, 6.4, d0, d1 + 0.05); for (const [y, q, d] of [[6.9, 0.14, 0.12], [7.04, 0.18, 0.3], [7.22, 0.24, 0.48]]) K.box(a - e * d, b + e * d, y, y + q, d0 - d * 0.6, d1 + d); };
  for (const s of [-1, 1]) { const near = c + s * (h + 0.6), far = c + s * (c - 0.6), a = Math.min(near, far), b = Math.max(near, far); for (const x of [near, far]) column(x, -0.75, 0.1, 5.95, 0.4); entab(s < 0 ? 0 : c + h, s < 0 ? c - h : w, -1.25, -0.3, 0); K.box(a, b, foot, 0.1, -1.0, -0.5, tone(K.light, 0.9));
    for (let i = 0, n = 23; i <= n; i++) { const x = a + ((b - a) * i) / n; K.box(x - 0.016, x + 0.016, 0.1, 4.3 + (i % 2) * 0.12, -0.77, -0.74, IRON, "frGlass", false); } for (const y of [0.35, 2.1, 3.9]) K.box(a, b, y, y + 0.05, -0.785, -0.725, IRON, "frGlass"); }
  // the gate itself
  const P1 = kitAt(K, c, 0.35), r = 1.42, sp = 3.3; for (const s of [-1, 1]) { const a = s < 0 ? -h : 2.95, b = s < 0 ? -2.95 : h; P1.box(a, b, foot, 5.95, -2.6, 0, P1.tint); P1.box(a - 0.05, b + 0.05, foot, 0.15, -2.6, 0.07); column(c + s * 2.4, -0.15, 0.1, 5.95, 0.42); }
  const D = kitAt(K, c, -0.95); D.arch(-2.95, 2.95, 0, r, sp, 5.95, { depth: 0.45, w: 0.26, out: 0.07, N: 16, ledge: 6 }); D.wall(-2.95, -r, foot, sp, { ledge: 6 }); D.wall(r, 2.95, foot, sp, { ledge: 6 }); for (const s of [-1, 1]) D.quad([s * r, foot, s < 0 ? -0.45 : 0], [s * r, foot, s < 0 ? 0 : -0.45], [s * r, sp, s < 0 ? 0 : -0.45], [s * r, sp, s < 0 ? -0.45 : 0], s < 0 ? D.right : D.left, tone(D.tint, 0.7));
  D.paint(-r, r, foot, sp + r, -0.45, GREEN); for (const s of [-1, 1]) for (const [y, Y] of [[G0 + 0.3, 1.0], [1.2, 3.1], [3.35, 4.1]]) { const a = Math.min(s * 0.12, s * 1.22), b = Math.max(s * 0.12, s * 1.22); D.box(a, b, y, Y, -0.45, -0.4, GREEN.map((v) => v * 1.5), "frGlass"); } D.paint(-0.015, 0.015, foot, sp + r - 0.05, -0.39, [0.008, 0.012, 0.01]);
  P1.quad([-2.95, 5.95, -1.3], [2.95, 5.95, -1.3], [2.95, 5.95, 0], [-2.95, 5.95, 0], DOWN, tone(P1.tint, 0.55)); { const E = kitAt(K, c, 0.35); const b = (x, X, y, Y, d0, d1, t) => E.box(x, X, y, Y, d0, d1, t); b(-h, h, 5.95, 6.95, -2.6, 0, E.tint); for (const [y, q, d] of [[6.95, 0.16, 0.14], [7.11, 0.2, 0.34], [7.31, 0.26, 0.55]]) b(-h - d, h + d, y, y + q, -2.6 - d * 0.5, d); b(-h + 0.1, h - 0.1, 7.57, 8.0, -2.5, -0.1); }
  for (const s of [-1, 1]) { const k = K, x = s < 0 ? -0.55 : w + 0.55; k.box(x - 0.03, x + 0.03, 5.3, 5.36, 0, 0.9, IRON, "frGlass"); k.box(x - 0.17, x + 0.17, 4.35, 4.95, 0.7, 1.04, [0.55, 0.4, 0.2], "frGlass"); k.box(x - 0.2, x + 0.2, 4.95, 5.08, 0.67, 1.07, IRON, "frGlass"); k.box(x - 0.1, x + 0.1, 5.08, 5.3, 0.77, 0.97, IRON, "frGlass"); k.box(x - 0.13, x + 0.13, 4.27, 4.35, 0.74, 1.0, IRON, "frGlass"); } // lanterns on the ends of the wings
}
let theGeo; const kitAt = (K, x, d) => { const p = K.at(x, 0, d); return kit(theGeo, p[0], p[2], K.n, BASE, TINT); };

export function buildSaintFlorentin(geo, W) {
  theGeo = geo; const plain = (s) => { const q = (K) => (K.sub = (u) => kitAt(K, u, 0), K); return q(s); };
  // Rue de Rivoli: three windows, a middle part with a stone balcony, three windows, the corner part
  const Rk = (s, d = 0) => plain(RIV.kit(geo, s, d)), a = 10.47, b = 21.84, c = 31.95, L = RIV.L, D = 0.22;
  stretch(Rk(0), a, -1.2, { lower: [2.74, 5.98, 9.0], e: [1, 0], dies: [0.5, 4.4, 7.6] });
  stretch(Rk(a, D), b - a, -1.1, { lower: [2.46, 5.68, 8.9], heads: ["tri", "arch", "tri"], channel: true, balcony: 1, returns: D, consoles: [0.62, 4.06, 7.3, 10.74], posts: [[0.34, 0.34], [4.07, 0.36], [7.29, 0.36], [11.03, 0.34]], dies: [0.5, 4.07, 7.29, 10.87] });
  stretch(Rk(b), c - b, -1, { lower: [2.9, 5.92, 8.95], dies: [0.6, 4.1, 7.1] }); pipe(Rk(0), a - 0.12, -0.4); pipe(Rk(0), b + 0.14, -0.4);
  stretch(Rk(c, 0.12), L - c + 0.12, -0.9, { lower: [2.12, 5.14], upper: [2.12], heads: ["tri"], channel: true, balcony: [0, L - c - 0.73], round: 1, returns: 0.12, sides: [1, 0], consoles: [0.55, 3.63, 6.45], posts: [[0.34, 0.34], [3.63, 0.34], [L - c - 0.9, 0.17]], u1: L - c - CUT, e: [0, 0.41], dies: [0.5, 4.1] });
  // Rue de Mondovi: the corner part, eight windows, then a low part with a terrace and a house of two upper floors
  const Mk = (s, d = 0) => plain(MON.kit(geo, s, d)), m1 = 10.45, m2 = 34.5, m3 = 43.5, M = MON.L, row = (x, n, s) => Array.from({ length: n }, (_, i) => x + i * s);
  stretch(Mk(-0.12, 0.12), m1 + 0.12, -0.9, { lower: [2.1, 5.5, 8.85], upper: [5.5, 8.85], heads: ["tri", "tri"], channel: true, balcony: [0.85, m1 + 0.12], round: 2, returns: 0.12, sides: [0, 1], consoles: [0.6, 3.8, 7.15, 10.15], posts: [[1.02, 0.17], [3.8, 0.34], [7.15, 0.34], [10.3, 0.3]], near: false, u0: CUT + 0.12, e: [0.41, 0], dies: [4, 7.1, 10] });
  stretch(Mk(m1), m2 - m1, -0.9, { lower: row(1.72, 8, 3.03), near: false, dies: row(3.2, 7, 3.03), e: [0, 1] }); pipe(Mk(0), m1 + 0.14, -0.4);
  stretch(Mk(m2), M - m2, -0.9, { lower: row(1.6, 7, 3.05), near: false, tall: false });
  { const K = Mk(m3), w = M - m3; pierced(K, w, LEDGE, 13.6, [2.9, 6.2, 9.5], 2, 1, 13.4); for (const x of [2.9, 6.2, 9.5]) { surround(K, x, 2, 0.08, 0.27); parapet(K, x - 1.12, x + 1.12, LEDGE, 0.2, [[x - 0.97, 0.15], [x + 0.97, 0.15]], false, 0.8); K.box(x - 1.42, x + 1.42, 12.5, 12.7, 0, 0.34); } moulding(K, 0, w, [[13.05, 0.2, 0.3], [13.25, 0.35, 0.6]], 1, 0); }
  // plain walls over the terrace and at the back
  const back = (p, q, y0, y1, k = 1.02) => { const F = front(p, q); F.kit(geo, 0).wall(0, F.L, y0, y1, { c: [k, 0.45, 0], mode: 0, ledge: y1 + 3 }); };
  back(MON.at(m2), MON.at(m2, -DEEP), LEDGE - 0.1, EAVES); back(MON.at(m3, -DEEP), MON.at(m3), LEDGE - 0.1, 13.6); back(MON.at(m2, -DEEP), MON.at(M, -DEEP), LEDGE - 0.1, 20.3); back(MON.at(M - 0.02, -DEEP), MON.at(M - 0.02), 13.5, 18.2);
  { const top = (s0, s1, y, t) => flat(geo, [MON.at(s0), MON.at(s1), MON.at(s1, -DEEP), MON.at(s0, -DEEP)], BASE + y, t); top(m2, m3, LEDGE - 0.02, [0.3, 0.29, 0.27]); top(m3, M, 13.55, ZINC); const { F } = facing(geo, MON.at((m2 + m3) / 2, -0.8), BASE, MON.n[0], MON.n[2]); for (const x of [-2.6, 0.4, 2.9]) F.ball(P, x, LEDGE + 0.75, 0, 0.75, 0.7, 0.7, [0.035, 0.07, 0.025], 9, 6); }
  corner(geo);
  // Rue Saint-Florentin: two wings alike, and the screen of the court between them
  const Fk = (s) => plain(FLO.kit(geo, s)), wing = 16.8, S0 = FLO.L - 16.72, bays = [2.95, 6.57, 10.2, 13.8]; for (const s of [0, S0]) stretch(Fk(s), 16.75, -1.6, { lower: bays, balcony: [4.75, 12.0], consoles: [4.76, 8.38, 11.99], posts: [[4.95, 0.2], [8.38, 0.34], [11.8, 0.2]], near: s > 0, e: [1, 1], dies: [0.5, 4.8, 8.4, 12, 16.2] });
  screen(geo, wing, S0);
  // the court: three plain fronts, seen through the columns
  const CT = [[1018.02, 1016.64], [1040.11, 1026.65], [1032.05, 1043.22], [1010.46, 1032.41]]; for (let i = 0; i < 3; i++) { const F = front(CT[i], CT[i + 1]); const K = plain(F.kit(geo, 0)), n = Math.round(F.L / 3.3), X = row(F.L / n / 2, n, F.L / n); K.wall(0, F.L, -1.6, 0.55); pierced(K, F.L, 0.55, 3, X, 0, 1, 3.1); pierced(K, F.L, 3, LEDGE, X, 1, 1, 7.1); pierced(K, F.L, LEDGE, F2, X, 2, 1, 14); pierced(K, F.L, F2, EAVES, X, 3, 1, 17.1); moulding(K, 0, F.L, LOWCOR.slice(1)); moulding(K, 0, F.L, TOPCOR.slice(2)); }
  // roof: low zinc slopes behind the cornice
  const T = [SW, RIV.at(L - CUT), MON.at(CUT), MON.at(m2), MON.at(m2, -DEEP), MON.at(M, -DEEP), [1034.49, 1002.6], NW, CT[0], CT[1], CT[2], CT[3]]; flat(geo, slopes(geo, T, [1, 1, 1, 0.3, 0.3, 0, 0, 1, 0.7, 0.7, 0.7, 1], [[0, EAVES], [0.5, EAVES + 0.05], [3, 19.3], [5, 20.2]].map(([d, y]) => [d, BASE + y]), ZINC), BASE + 20.2, ZINC);
  fence(W, [[1052.97, 1009.84], NE, SE, SW, NW, [1032.22, 1005.02], [1034.49, 1000.6], [1050.12, 1008.42]]);
}
