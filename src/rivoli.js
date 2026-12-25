// Rue de Rivoli, north side: the arcades of Percier and Fontaine, from Rue Saint-Florentin to Rue du Louvre.
// Sizes measured on street photographs and on the laser survey: references/rue-de-rivoli.md. The Louvre side is src/rivoli-louvre.js.
import { terrain } from "./data.js";
import { kit, st, xz, NORTH, IRON, PI, UP, DOWN, UNIT, PAINT, CASEMENT, SHUTTER, SHOP, CAFE, DOOR, ROLLER, GATE, ENTRESOL, tone, rivoliMaterials } from "./rivoli-kit.js";
import { buildRivoliLouvre } from "./rivoli-louvre.js";

const BAY = 3.94, PIER = 1.22, SPRING = 4.56, SLAB = 7.5, FLOOR1 = 7.71, STRING = 12.55, LEDGE = 15.72, FLOOR3 = 15.92, EAVES = 19.3, BACK = 3.7, THICK = 0.95, CEIL = 6.35;
// Blocks between two side streets, in metres along the street. Floors and balconies stay level within each.
const BLOCKS = [[-68, -5.5], [4.6, 73.2], [85.1, 172.4], [194.9, 342.9], [352.8, 508.8], [520.4, 555.3], [598.2, 658.1], [680.7, 703.4], [724.5, 824.1], [986.9, 1137], [1162.5, 1278.1]];
const levels = [], level = (k) => (levels[k] ??= (() => { const [a, b] = BLOCKS[k]; let h = 0; for (let i = 0; i <= 4; i++) h += terrain(...xz(a + ((b - a) * i) / 4, -5)) / 5; return h + 0.12; })()); // worked out once the map is loaded
export const RIVOLI_EAVES = EAVES;

// Place des Pyramides is arcaded all round: middle of each wall, and the block whose level it shares.
const SQUARE = [[555.3, -18.5, 5], [562.7, -30, 5], [590.8, -30.4, 6], [598.15, -18.9, 6]];
// A mapped building that stands on the arcades: its fronts, its level, and the side walls the arcade turns into for one bay.
export function rivoliHouse(ring, flags, height) {
  const p = ring.map(([x, z]) => st(x, z)), n = p.length; if (!p.some(([s, t]) => s > -70 && s < 1280 && t > -32 && t < -5)) return null;
  const fronts = new Map(), sides = new Map(); let block = -1;
  for (let i = 0; i < n; i++) { const a = p[i], q = p[(i + 1) % n], s = (a[0] + q[0]) / 2, t = (a[1] + q[1]) / 2, L = Math.hypot(a[0] - q[0], a[1] - q[1]); if (flags[i] !== "s" || L < 5) continue;
    let k = SQUARE.find(([u, v]) => Math.hypot(s - u, t - v) < 2.5)?.[2]; // the ring runs westwards along a front that faces south
    if (k === undefined && t > -10.5 && t < -5 && Math.abs(a[1] - q[1]) < 0.2 * L && q[0] < a[0]) k = BLOCKS.findIndex(([u, v]) => s > u && s < v);
    if (k === undefined || k < 0) continue; block = k; fronts.set(i, { left: 0, right: 0 }); }
  if (block < 0) return null;
  for (const [i, f] of fronts) for (const [j, end, side] of [[(i + 1) % n, "a", "left"], [(i + n - 1) % n, "q", "right"]]) {
    if (fronts.has(j)) { f[side] = 2; continue; } const b = p[j], c = p[(j + 1) % n], l = Math.hypot(b[0] - c[0], b[1] - c[1]), a = p[i], q = p[(i + 1) % n], along = Math.abs((b[0] - c[0]) * (a[0] - q[0]) + (b[1] - c[1]) * (a[1] - q[1])) / l / Math.hypot(a[0] - q[0], a[1] - q[1]);
    if ((flags[j] === "s" || flags[j] === "v") && l > 3 && along < 0.55) { sides.set(j, { end, l: l < 5.6 ? l : 4 }); f[side] = 1; } }
  for (const [i, f] of fronts) { const a = p[i], q = p[(i + 1) % n], L = Math.hypot(a[0] - q[0], a[1] - q[1]); f.depth = Math.max(...p.map((v) => Math.abs((v[0] - a[0]) * (q[1] - a[1]) - (v[1] - a[1]) * (q[0] - a[0])) / L)); }
  return { base: level(block), low: height < 10, fronts, sides };
}

// One arcade with the windows above it, between x0 and x1.
function arcade(K, x0, x1, foot, o) {
  const { hash, seed, j, look } = o, c = (x0 + x1) / 2, r = (x1 - x0 - PIER) / 2, a = c - r, b = c + r, { tint, light } = K, h = (k) => hash(seed + 17 * j + 31 * k);
  const pier = (p, q, inner) => { // p..q on the front; inner is the side that faces the opening
    K.wall(p, q, foot, 4.2, { ledge: 4.3 }); K.box(p, q, foot, 0.5, -0.05, 0.06, tone(light, 0.92)); K.quad([p, 4.2, 0], [q, 4.2, 0], [q, SPRING, 0], [p, SPRING, 0], K.n, tint);
    const s = inner > 0 ? q : p, N = inner > 0 ? K.right : K.left; K.quad([s, foot, 0], [s, foot, -THICK], [s, SPRING, -THICK], [s, SPRING, 0], N, tone(tint, 0.74));
    for (const [y, Y, d] of [[4.16, 4.32, 0.06], [4.32, SPRING, 0.13]]) K.box(inner > 0 ? p : p - d, inner > 0 ? q + d : q, y, Y, -THICK, d, light);
  };
  pier(x0, a, 1); pier(b, x1, -1);
  K.arch(x0, x1, c, r, SPRING, SLAB, { depth: THICK, ledge: SLAB - 0.05, w: 0.2, out: 0.05, N: 12, inner: 0.7 });
  K.arch(c - r - 0.44, c + r + 0.44, c, r + 0.24, SPRING, SPRING, { depth: 0, w: 0.2, out: 0.1, N: 12, bare: true });
  lantern(K, c, SPRING + r, -0.35, o.lit);
  const m = Math.max(5, Math.round((x1 - x0) / 0.56)); for (let i = 0; i < m; i++) K.bracket(x0 + ((i + 0.5) * (x1 - x0)) / m, 0.105, SLAB, 0.66, 0.86);
  if (o.low) return;
  // first floor: tall windows on the long balcony, flat cornices on plain friezes
  const w1 = 0.75, w2 = 0.68, w3 = 0.62, plain = { ledge: STRING, mode: 1 };
  K.hole(x0, x1, FLOOR1, STRING, c - w1, c + w1, 7.82, 10.9, plain); K.reveal(c - w1, c + w1, 7.82, 10.9, 0.26);
  K.hole(x0, x1, STRING, LEDGE, c - w2, c + w2, 13.0, 15.0, { ledge: LEDGE }); K.reveal(c - w2, c + w2, 13.0, 15.0, 0.24);
  K.hole(x0, x1, LEDGE, EAVES, c - w3, c + w3, 16.0, 18.05, { ledge: 18.6 }); K.reveal(c - w3, c + w3, 16.0, 18.05, 0.22);
  const win = (w, y, Y, d, k) => { if (h(k) > 0.9) K.pane(c - w, c + w, y, Y, -0.07, SHUTTER, look.shutter, h(k + 9) * 255); else K.pane(c - w, c + w, y, Y, -d, CASEMENT, look.frame, Math.floor(h(k + 5) * 255)); };
  win(w1, 7.82, 10.9, 0.26, 1); win(w2, 13.0, 15.0, 0.24, 2); win(w3, 16.0, 18.05, 0.22, 3);
  for (const [w, y, Y, k] of [[w1, 7.82, 10.9, 1], [w2, 13.0, 15.0, 2]]) {
    for (const s of [-1, 1]) K.box(Math.min(c + s * w, c + s * (w + 0.15)), Math.max(c + s * w, c + s * (w + 0.15)), y, Y, 0, 0.05, light, "frStone", false);
    K.band(c - w - 0.15, c + w + 0.15, Y, 0.16, 0.05);
    if (look.leaves && h(k) <= 0.9) for (const s of [-1, 1]) { const p = s < 0 ? c - w - 0.02 - w : c + w + 0.02; K.pane(p, p + w, y + 0.02, Y, 0.075, SHUTTER, look.shutter, look.roll); } // folded back against the wall
  }
  K.band(c - w1 - 0.3, c + w1 + 0.3, 11.45, 0.14, 0.16); K.band(c - w1 - 0.42, c + w1 + 0.42, 11.59, 0.2, 0.34);
  K.band(c - w2 - 0.2, c + w2 + 0.2, 12.86, 0.12, 0.12); K.rail(c - w2, c + w2, 13.0, 0.42, 0.03);
  for (let i = 0; i < 3; i++) K.bracket(x0 + ((i + 0.5) * (x1 - x0)) / 3, 0.09, LEDGE, 0.42, 0.5);
}
function lantern(K, c, crown, d, lit) { // black iron, six panes, on two rods from the top of the arch
  const y = SPRING + 0.02, glass = lit ? [1.25, 0.98, 0.6] : [0.2, 0.22, 0.23]; K.paint(c - 0.012, c + 0.012, y + 1.0, crown, d, IRON);
  for (const s of [-1, 1]) K.quad([c + s * 0.27, y + 0.62, d], [c + s * 0.29, y + 0.62, d], [c + s * 0.02, y + 1.12, d], [c, y + 1.12, d], K.n, IRON, "frGlass", PAINT);
  const ring = (r, h) => Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * 2 * PI + PI / 6; return [c + r * Math.cos(a), y + h, d + r * Math.sin(a)]; });
  for (const [r0, h0, r1, h1, col, tilt] of [[0.13, 0, 0.23, 0.56, glass, -0.18], [0.26, 0.56, 0.27, 0.64, IRON, 0], [0.27, 0.64, 0.05, 0.86, IRON, 0.7], [0.05, 0.86, 0.04, 0.98, IRON, 0], [0.03, -0.12, 0.14, 0, IRON, -0.7]]) { const p = ring(r0, h0), q = ring(r1, h1);
    for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * 2 * PI + PI / 6, m = Math.hypot(1, tilt); K.quad(p[i], p[i + 1], q[i + 1], q[i], K.dir(Math.cos(a) / m, tilt / m, Math.sin(a) / m), col, "frGlass", PAINT);
      if (col === glass) { const k = 0.008, e = p[i], f = q[i], n = K.dir(Math.cos(a - PI / 6), 0, Math.sin(a - PI / 6)); K.quad([e[0] - k, e[1], e[2] + 0.004], [e[0] + k, e[1], e[2] + 0.004], [f[0] + k, f[1], f[2] + 0.004], [f[0] - k, f[1], f[2] + 0.004], n, IRON, "frGlass", PAINT); } } }
}
// The covered walk behind the piers: paving, ceiling, and the shops between flat stone uprights.
function walk(K, x0, x1, ground, o) {
  const { hash, seed, j } = o, dim = tone(K.tint, 0.62), floor = (x, d) => ground(x, d) + 0.03, c = (x0 + x1) / 2, h = (k) => hash(seed + 23 * j + 41 * k), n = K.n;
  K.quad([x0, floor(x0, 0.02), 0.02], [x1, floor(x1, 0.02), 0.02], [x1, floor(x1, -BACK), -BACK], [x0, floor(x0, -BACK), -BACK], UP, tone(K.tint, 0.5));
  K.quad([x0, CEIL, -THICK], [x1, CEIL, -THICK], [x1, CEIL, -BACK], [x0, CEIL, -BACK], DOWN, tone(K.tint, 0.6)); K.quad([x0, CEIL - 1, -THICK], [x1, CEIL - 1, -THICK], [x1, CEIL, -THICK], [x0, CEIL, -THICK], n.map((v) => -v), dim);
  const foot = Math.min(floor(x0, -BACK), floor(x1, -BACK)) - 0.15, w = 0.42, a = x0 + w, b = x1 - w, z = -BACK;
  for (const [p, q] of [[x0, a], [b, x1]]) { K.wall(p, q, foot, CEIL, { ledge: CEIL, d: z + 0.12, c: dim }); K.quad([p === x0 ? q : p, foot, z], [p === x0 ? q : p, foot, z + 0.12], [p === x0 ? q : p, CEIL, z + 0.12], [p === x0 ? q : p, CEIL, z], p === x0 ? K.right : K.left, dim); }
  const kind = o.low ? 9 : h(1), level = h(2) < 0.45 ? 0 : h(2) < 0.7 ? 1 : h(2) < 0.88 ? 2 : 3, seen = 4 + Math.floor(h(3) * 4) + (h(4) > 0.5 ? 8 : 0), wares = [0, 1, 4, 0, 2, 1, 5, 4][Math.floor(h(5) * 7.99)] + 8 * level + 32 * Math.floor(h(6) * 7.99);
  if (kind === 9) { K.wall(a, b, foot, CEIL, { ledge: CEIL, d: z, c: tone(dim, 0.8) }); return; }
  if (kind < 0.13) K.pane(a, b, foot, 3.25, z, GATE, Math.floor(h(7) * 15.9), 1); else if (kind < 0.3 && level === 0) K.pane(a, b, foot, 3.25, z, ROLLER, 0, Math.floor(h(8) * 255));
  else K.pane(a, b, foot, 3.25, z, kind < 0.48 ? DOOR : kind < 0.6 ? CAFE : SHOP, kind < 0.6 && kind >= 0.48 ? seen - 4 : seen, kind < 0.6 && kind >= 0.48 ? 6 + 8 * level : wares);
  K.quad([a, 3.25, z + 0.05], [b, 3.25, z + 0.05], [b, 3.7, z + 0.05], [a, 3.7, z + 0.05], n, [[0.05, 0.05, 0.055], [0.12, 0.03, 0.035], [0.03, 0.07, 0.05], [0.3, 0.28, 0.24], [0.05, 0.06, 0.1]][Math.floor(hash(seed + 5 + (j >> 1)) * 4.99)], "frGlass", PAINT);
  K.pane(a, b, 3.7, 5.6, z, ENTRESOL, Math.floor(hash(seed + 9) * 15.9), Math.floor(h(9) * 255)); K.wall(a, b, 5.6, CEIL, { ledge: CEIL, d: z, c: dim });
}
// The parts that run the whole length of a front.
function runs(K, x0, x1, low) {
  K.box(x0, x1, SLAB, 7.6, 0, 0.94, tone(K.light, 0.95)); K.box(x0, x1, 7.6, FLOOR1, 0, 1.02);
  if (low) return; K.rail(x0, x1, FLOOR1, 1.04, 0.95);
  K.band(x0, x1, STRING, 0.19, 0.13); K.box(x0, x1, LEDGE, LEDGE + 0.09, 0, 0.56, tone(K.light, 0.95)); K.box(x0, x1, LEDGE + 0.09, FLOOR3, 0, 0.62); K.rail(x0, x1, FLOOR3, 0.92, 0.56);
  K.band(x0, x1, 18.42, 0.12, 0.07); K.blocks(x0, x1, 18.62, 0.2, 0.2, 0.3, 0.56); K.cornice(x0, x1, 18.82, EAVES - 18.82, 0.55);
}
// The rounded zinc roof: distance behind the wall, height.
const ROOF = [[0.1, EAVES], [0.35, 20.2], [0.9, 21.1], [1.7, 22.1], [2.8, 23.2], [4.2, 24.3], [6, 25.2], [8, 25.7], [10, 25.6], [15, EAVES]], ZINC = [0.93, 0.95, 0.98];
const hip = (y) => (y < 22.9 ? (1.6 * (y - EAVES)) / 3.6 : 1.6 + (3.3 * (y - 22.9)) / 2) - 0.04; // the mansard over a side street (src/world.js) leans back this much
function roof(K, x0, x1, hl, hr, depth, uv) {
  const prof = ROOF.filter(([d], i) => i < 7 || d < depth - 1), z = K.G("zinc"), L = (y, a) => x0 + (hl === 2 ? a : hl ? hip(y) : 0), R = (y, a) => x1 - (hr === 2 ? a : hr ? hip(y) : 0); // 2: the front goes round the corner, 1: a side street
  for (let i = 0; i + 1 < prof.length; i++) { const [a, ya] = prof[i], [b, yb] = prof[i + 1], l = Math.hypot(b - a, yb - ya), N = K.dir(0, (b - a) / l, (yb - ya) / l);
    z.quad(K.at(L(ya, a), ya, -a), K.at(R(ya, a), ya, -a), K.at(R(yb, b), yb, -b), K.at(L(yb, b), yb, -b), N, [uv / 5, (uv + x1 - x0) / 5, a / 5, b / 5], ZINC); }
  for (const [on, X, N] of [[hl, L, K.left], [hr, R, K.right]]) if (on !== 2) for (let i = 1; i < 7; i++) { const [a, ya] = prof[i - 1], [b, yb] = prof[i], back = Math.min(depth - 1, 9); z.quad(K.at(X(ya), ya, -a), K.at(X(ya), ya, -back), K.at(X(yb), yb, -back), K.at(X(yb), yb, -b), on ? [N[0] * 0.8, 0.6, N[2] * 0.8] : N, [0, 1, 0, 0.3], ZINC); }
}
function dormer(K, c, seed, hash, frame) { // stone front with a triangular head, zinc cheeks
  const w = 0.62, y = 20.15, Y = 21.95, d = -0.55, P = 0.8; K.hole(c - P, c + P, y - 0.3, Y + 0.15, c - w, c + w, y, Y, { ledge: Y + 1, d }); K.pane(c - w, c + w, y, Y, d - 0.12, CASEMENT, frame, Math.floor(hash(seed) * 255));
  const z = K.G("zinc"), dark = [0.7, 0.72, 0.75]; for (const [s, N] of [[-1, K.left], [1, K.right]]) z.quad(K.at(c + s * P, y - 0.3, d), K.at(c + s * P, y - 0.3, -3.6), K.at(c + s * P, Y + 0.15, -3.6), K.at(c + s * P, Y + 0.15, d), N, UNIT, dark);
  for (const s of [-1, 1]) { const N = K.dir(s * 0.45, 0.89, 0); K.quad([c + s * (P + 0.14), Y + 0.15, d + 0.12], [c, Y + 0.65, d + 0.12], [c, Y + 0.8, d + 0.12], [c + s * (P + 0.14), Y + 0.3, d + 0.12], K.n, K.light); z.quad(K.at(c + s * (P + 0.14), Y + 0.3, d + 0.14), K.at(c, Y + 0.8, d + 0.14), K.at(c, Y + 0.8, -4), K.at(c + s * (P + 0.14), Y + 0.3, -4), N, UNIT, ZINC); }
  K.quad([c - P, Y + 0.15, d], [c + P, Y + 0.15, d], [c, Y + 0.72, d], [c, Y + 0.72, d], K.n, tone(K.tint, 0.8));
}
function stack(K, x, seed, hash) { // chimneys on the wall between two houses
  const top = 26.6 + 1.2 * hash(seed + 3), z0 = -2.6, len = 4.2 + 2 * hash(seed + 4), c = [0.72, 0.64, 0.56], g = K.G("plaster");
  const [a, b] = [x - 0.36, x + 0.36]; g.quad(K.at(a, 21, z0), K.at(b, 21, z0), K.at(b, top, z0), K.at(a, top, z0), K.n, UNIT, c); for (const [X, N] of [[a, K.left], [b, K.right]]) g.quad(K.at(X, 21, z0), K.at(X, 21, z0 - len), K.at(X, top, z0 - len), K.at(X, top, z0), N, [0, len / 6, 0, 1], c);
  g.quad(K.at(a, top, z0), K.at(b, top, z0), K.at(b, top, z0 - len), K.at(a, top, z0 - len), UP, UNIT, c); for (let i = 0; i < 7; i++) { const p = z0 - 0.35 - (i * (len - 0.7)) / 6, q = 0.13; for (const [u, v, N] of [[-q, q, K.n]]) g.quad(K.at(x + u, top, p + q), K.at(x + v, top, p + q), K.at(x + v * 0.8, top + 0.6, p + q), K.at(x + u * 0.8, top + 0.6, p + q), N, UNIT, [0.75, 0.4, 0.27]); for (const [s, N] of [[-1, K.left], [1, K.right]]) g.quad(K.at(x + s * q, top, p - q), K.at(x + s * q, top, p + q), K.at(x + s * q, top + 0.6, p + q), K.at(x + s * q, top + 0.6, p - q), N, UNIT, [0.75, 0.4, 0.27]); }
}

const EXTRA = 0.6; // the pier on a street corner is this much wider
export function buildRivoliFront(geo, W, home, wall, A, B, n, id, hash) { // A, B: the ends of the mapped wall; B is on the left seen from the street
  rivoliMaterials(W.mats); const house = { ...home, ...home.fronts.get(wall) }, w = Math.hypot(A[0] - B[0], A[1] - B[1]), tint = [0.94 + 0.17 * hash(id + 77), 0.35 + 0.45 * hash(id + 78), 0], K = kit(geo, B[0], B[1], n, house.base, tint), low = house.low;
  const ground = (k) => (x, d) => { const p = k.at(x, 0, d); return terrain(p[0], p[2]) - house.base + 0.15; }, G = ground(K), foot = Math.min(G(0, 0), G(w, 0)) - 0.35;
  const look = { frame: Math.floor(hash(id + 5) * 3.99) + (hash(id + 6) > 0.8 ? 8 : 0), shutter: Math.floor(hash(id + 8) * (hash(id + 12) < 0.75 ? 4.9 : 15.9)), leaves: hash(id + 7) < 0.6, roll: Math.floor(hash(id + 14) * 255) };
  const ml = house.left ? EXTRA : 0, mr = house.right ? EXTRA : 0, count = Math.max(1, Math.round((w - ml - mr) / BAY)), bay = (w - ml - mr) / count, o = { hash, seed: id, look, low, lit: true };
  if (!low) K.G("plaster").quad(K.at(0, SLAB, -0.6), K.at(w, SLAB, -0.6), K.at(w, EAVES, -0.6), K.at(0, EAVES, -0.6), n, UNIT, [0.3, 0.3, 0.3]); // casts the shadow of the front
  const strip = (Q, x, X, f) => { if (X - x < 0.01) return; Q.wall(x, X, f, 4.2, { ledge: 4.3 }); Q.box(x, X, f, 0.5, -0.05, 0.06, tone(Q.light, 0.92)); Q.wall(x, X, 4.2, SLAB, { ledge: SLAB }); Q.box(x, X, 4.16, 4.32, 0, 0.06); Q.box(x, X, 4.32, SPRING, 0, 0.13); if (!low) { Q.wall(x, X, FLOOR1, STRING, { ledge: STRING }); Q.wall(x, X, STRING, LEDGE, { ledge: LEDGE }); Q.wall(x, X, LEDGE, EAVES, { ledge: 18.6 }); } Q.bracket((x + X) / 2, 0.105, SLAB, 0.66, 0.86); };
  strip(K, 0, ml, foot); strip(K, w - mr, w, foot);
  for (let j = 0; j < count; j++) { const x = ml + j * bay; arcade(K, x, x + bay, foot, { ...o, j }); walk(K, j ? x : 0, j + 1 < count ? x + bay : w, G, { ...o, j }); if (!low) dormer(K, x + bay / 2, id + j * 7, hash, look.frame); }
  runs(K, house.left ? -1.02 : 0, house.right ? w + 1.02 : w, low);
  if (!low) { roof(K, 0, w, house.left, house.right, Math.max(10, house.depth), hash(id) * 5); if (!house.left && w > 9) stack(K, 0, id, hash); }
  else { const F = K; F.box(0, w, FLOOR1, 7.9, 0.3, 0.75); F.box(0, w, 8.55, 8.75, 0.28, 0.77); for (let i = 0, m = Math.round(w / 0.36); i < m; i++) F.box((i + 0.3) * (w / m), (i + 0.7) * (w / m), 7.9, 8.55, 0.42, 0.62, K.light, "frStone", false); K.quad([0, FLOOR1, 0], [w, FLOOR1, 0], [w, FLOOR1, -4], [0, FLOOR1, -4], UP, tint); }
}
// The arcade turns the corner for one bay. end "q": the wall's far end stands on the corner, on the left seen from the side street.
export function buildRivoliCorner(geo, W, house, side, a, q, n, id, hash) {
  const L = Math.hypot(a[0] - q[0], a[1] - q[1]), ux = (a[0] - q[0]) / L, uz = (a[1] - q[1]) / L, at = (x) => [q[0] + ux * x, q[1] + uz * x], x0 = side.end === "q" ? 0 : L - side.l, B = at(x0);
  const tint = [0.94 + 0.17 * hash(id + 77), 0.35 + 0.45 * hash(id + 78), 0], K = kit(geo, B[0], B[1], n, house.base, tint), p = K.at(0, 0, 0), r = K.at(side.l, 0, 0), foot = Math.min(terrain(p[0], p[2]), terrain(r[0], r[2])) - house.base - 0.2;
  const look = { frame: Math.floor(hash(id + 5) * 3.99) + (hash(id + 6) > 0.8 ? 8 : 0), shutter: Math.floor(hash(id + 8) * (hash(id + 12) < 0.75 ? 4.9 : 15.9)), leaves: hash(id + 7) < 0.6, roll: Math.floor(hash(id + 14) * 255) };
  arcade(K, 0, side.l, foot, { hash, seed: id + 300, j: 0, look, low: house.low, lit: true }); runs(K, side.end === "q" ? 0.001 : 0, side.l, house.low); if (!house.low) for (const y of [FLOOR1, FLOOR3]) K.railEnd(side.end === "q" ? side.l : 0, y, y === FLOOR1 ? 1.04 : 0.92, y === FLOOR1 ? 0.95 : 0.56);
}
export { buildRivoliLouvre };
