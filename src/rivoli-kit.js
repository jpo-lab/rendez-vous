// Shared parts of the Rue de Rivoli (src/rivoli.js, src/rivoli-louvre.js): walls, arches, mouldings, windows and ironwork, drawn
// with the materials of the Avenue de l'Opéra (src/front-materials.js) so the two streets look like one city.
import * as THREE from "three";
import { thinIron } from "./photo.js";

export const PI = Math.PI, UP = [0, 1, 0], DOWN = [0, -1, 0], UNIT = [0, 1, 0, 1], PAINT = [4, 5, 4, 5], IRON = [0.023, 0.024, 0.027], WHITE = [1, 1, 1];
// what a pane of "frGlass" shows
export const CASEMENT = 1, SHUTTER = 2, SHOP = 3, CAFE = 4, DOOR = 5, ROLLER = 6, GATE = 7, ENTRESOL = 8;
// The street's own frame: s metres eastwards from the first arcades, t metres south of the middle of the street.
const O = [1104, 1107], E = [0.8985, 0.439];
export const xz = (s, t) => [O[0] + E[0] * s - E[1] * t, O[1] + E[1] * s + E[0] * t];
export const st = (x, z) => [(x - O[0]) * E[0] + (z - O[1]) * E[1], -(x - O[0]) * E[1] + (z - O[1]) * E[0]];
export const NORTH = [E[1], 0, -E[0]]; // outward normal of the Louvre's street front
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
export const tone = (c, k) => [c[0] * k, c[1], c[2]]; // stone colours are tone, warmth, closeness to a ledge above

// One wall plane: x from left to right as seen from the street, y up from the pavement, d towards the street.
export function kit(geo, x0, z0, n, base, tint, course = 0.42) {
  const right = [n[2], 0, -n[0]], left = [-n[2], 0, n[0]], G = (k) => geo(x0, z0, k), light = tone(tint, 1.06), shade = tone(tint, 0.6);
  const at = (x, y, d) => [x0 + right[0] * x + n[0] * d, base + y, z0 + right[2] * x + n[2] * d], dir = (a, b, c) => [right[0] * a + n[0] * c, b, right[2] * a + n[2] * c];
  const quad = (p, q, r, s, N, c, key = "frStone", uv = UNIT) => G(key).quad(at(...p), at(...q), at(...r), at(...s), N, uv, c);
  const under = (y, Y0) => Math.max(0, Math.min(1, 1 - (Y0 - y) / 3.6)), row = (y) => 64 + y / course;
  const wall = (x, X, y, Y, { ledge = Y + 1.5, mode = 1, d = 0, c = tint } = {}) => { // coursed stone; ledge is the moulding above, where soot gathers
    if (X - x < 0.004 || Y - y < 0.004) return; const u = 128 * mode + 32;
    G("frStone").quad(at(x, y, d), at(X, y, d), at(X, Y, d), at(x, Y, d), n, [u + x, u + X, row(y), row(Y)], [c[0], c[1], under(y, ledge)], [c[0], c[1], under(Y, ledge)]);
  };
  const box = (x, X, y, Y, d0, d1, c = light, key = "frStone", lid = true) => { // front, flanks, top and underside
    const uv = key === "frStone" ? UNIT : PAINT, k = key === "frStone" ? tone : mul;
    quad([x, y, d1], [X, y, d1], [X, Y, d1], [x, Y, d1], n, c, key, uv);
    quad([x, y, d0], [x, y, d1], [x, Y, d1], [x, Y, d0], left, k(c, 0.94), key, uv); quad([X, y, d1], [X, y, d0], [X, Y, d0], [X, Y, d1], right, k(c, 0.94), key, uv);
    if (lid) { quad([x, Y, d1], [X, Y, d1], [X, Y, d0], [x, Y, d0], UP, k(c, 0.88), key, uv); quad([x, y, d0], [X, y, d0], [X, y, d1], [x, y, d1], DOWN, k(c, 0.6), key, uv); }
  };
  const band = (x, X, y, h, d, c = light) => box(x, X, y, y + h, 0, d, c);
  const cornice = (x, X, y, h, d, c = light) => { band(x, X, y, h * 0.3, d * 0.42, c); band(x, X, y + h * 0.3, h * 0.3, d * 0.78, c); band(x, X, y + h * 0.6, h * 0.4, d, c); };
  const reveal = (x, X, y, Y, depth, c = tint) => {
    quad([x, y, -depth], [x, y, 0], [x, Y, 0], [x, Y, -depth], right, tone(c, 0.84)); quad([X, y, 0], [X, y, -depth], [X, Y, -depth], [X, Y, 0], left, tone(c, 0.84));
    quad([x, y, 0], [X, y, 0], [X, y, -depth], [x, y, -depth], UP, tone(c, 0.9)); quad([x, Y, -depth], [X, Y, -depth], [X, Y, 0], [x, Y, 0], DOWN, tone(c, 0.6));
  };
  const hole = (x, X, y, Y, a, b, e, f, o) => { wall(x, a, y, Y, o); wall(b, X, y, Y, o); wall(a, b, y, e, o); wall(a, b, f, Y, o); }; // wall with one opening a..b, e..f
  const pane = (x, X, y, Y, d, kind, a = 0, b = 0) => {
    const w = X - x, h = Y - y, u = 16 * (kind + 16 * a) + 4, v = 16 * Math.max(0, Math.round(y * 4)) + 4, byte = (k) => (Math.min(255, Math.round(k)) + 0.5) / 200;
    G("frGlass").quad(at(x, y, d), at(X, y, d), at(X, Y, d), at(x, Y, d), n, [u, u + w, v, v + h], [byte(w / 0.025), byte(h / 0.025), byte(b)]);
  };
  const paint = (x, X, y, Y, d, c) => quad([x, y, d], [X, y, d], [X, Y, d], [x, Y, d], n, c, "frGlass", PAINT);
  // Wall x..X from the springing to Y with a round arch cut out of it, its curved underside, and a raised moulding.
  const arch = (x, X, c, r, spring, Y, { depth = 0.9, ledge = Y + 0.4, mode = 1, d = 0, col = tint, w = 0.42, out = 0.09, N = 14, inner = 0.72, stripes = 0, bare = false } = {}) => {
    const g = G("frStone"), u = 128 * mode + 32, V = (a, y) => g.v(...at(a, y, d), ...n, u + a, row(y), col[0], col[1], under(y, ledge)), P = (q, a) => [c + q * Math.cos(a), spring + q * Math.sin(a)];
    if (!bare) { wall(x, c - r, spring, Y, { ledge, mode, d, c: col }); wall(c + r, X, spring, Y, { ledge, mode, d, c: col }); }
    for (let k = 0; k < N; k++) {
      const a = PI * (1 - k / N), b = PI * (1 - (k + 1) / N), m = (a + b) / 2, p = P(r, a), q = P(r, b); if (!bare) { const i = [V(...p), V(...q), V(q[0], Y), V(p[0], Y)]; g.tri(i[0], i[1], i[2]); g.tri(i[0], i[2], i[3]); }
      const inw = dir(-Math.cos(m), -Math.sin(m), 0), ow = dir(Math.cos(m), Math.sin(m), 0), C = tone(col, inner), up = stripes && k % 2 ? out + stripes : out, cc = stripes ? tone(col, k % 2 ? 0.8 : 1.05) : tone(col, k % 2 ? 1.07 : 1.02);
      if (depth) quad([...p, d], [...q, d], [...q, d - depth], [...p, d - depth], inw, C);
      if (w) { const e = P(r + w, a), f = P(r + w, b); quad([...p, d + up], [...q, d + up], [...f, d + up], [...e, d + up], n, cc); quad([...e, d], [...e, d + up], [...f, d + up], [...f, d], ow, tone(col, 1.05)); quad([...p, d], [...q, d], [...q, d + up], [...p, d + up], inw, C); }
    }
  };
  // A scrolled bracket: deep under the slab, curling back to the wall.
  const LINE = [[1, 0], [1, 0.16], [0.86, 0.3], [0.52, 0.46], [0.4, 0.66], [0.3, 0.84], [0.02, 1]];
  const bracket = (m, w, y, h, d, c = light) => { const q = G("frStone");
    for (let i = 0; i + 1 < LINE.length; i++) { const a = LINE[i][0] * d, b = LINE[i + 1][0] * d, Ya = y - LINE[i][1] * h, Yb = y - LINE[i + 1][1] * h, l = Math.hypot(a - b, Ya - Yb) || 1;
      quad([m - w, Yb, b], [m + w, Yb, b], [m + w, Ya, a], [m - w, Ya, a], dir(0, -(a - b) / l, (Ya - Yb) / l), tone(c, 1 - 0.4 * LINE[i + 1][1])); }
    for (const [k, N] of [[-1, left], [1, right]]) { const id = [[0, 0], ...LINE].map(([a, v]) => q.v(...at(m + k * w, y - v * h, a * d), ...N, 0, 0, ...tone(c, 0.82))); for (let i = 1; i + 1 < id.length; i++) k > 0 ? q.tri(id[0], id[i + 1], id[i]) : q.tri(id[0], id[i], id[i + 1]); }
  };
  const blocks = (x, X, y, h, w, d, gap, c = light) => { const k = Math.max(1, Math.round((X - x) / gap)); // small blocks under a cornice
    for (let j = 0; j < k; j++) { const m = x + ((j + 0.5) * (X - x)) / k; quad([m - w / 2, y, d], [m + w / 2, y, d], [m + w / 2, y + h, d], [m - w / 2, y + h, d], n, c); quad([m - w / 2, y, 0], [m - w / 2, y, d], [m - w / 2, y + h, d], [m - w / 2, y + h, 0], left, tone(c, 0.9)); quad([m + w / 2, y, d], [m + w / 2, y, 0], [m + w / 2, y + h, 0], [m + w / 2, y + h, d], right, tone(c, 0.9)); quad([m - w / 2, y, 0], [m + w / 2, y, 0], [m + w / 2, y, d], [m - w / 2, y, d], DOWN, shade); } };
  const rail = (x, X, y, h, d) => { // plain bars, a panel of lozenges once in each bay
    G("rvRail").quad(at(x, y, d), at(X, y, d), at(X, y + h, d), at(x, y + h, d), n, [x / BAR, X / BAR, 0, 1], WHITE); paint(x, X, y + h - 0.02, y + h + 0.03, d + 0.02, IRON);
    quad([x, y + h + 0.03, d + 0.02], [X, y + h + 0.03, d + 0.02], [X, y + h + 0.03, d - 0.02], [x, y + h + 0.03, d - 0.02], UP, IRON, "frGlass", PAINT); };
  const railEnd = (x, y, h, d) => { for (const N of [left, right]) G("rvRail").quad(at(x, y, 0), at(x, y, d), at(x, y + h, d), at(x, y + h, 0), N, [0.55, 0.55 + d / BAR, 0, 1], WHITE); };
  return { at, dir, n, left, right, G, quad, wall, box, band, cornice, reveal, hole, pane, paint, arch, bracket, blocks, rail, railEnd, tint, light, shade, base };
}
export const BAR = 3.94; // metres of railing on the sheet, one arcade

export function rivoliMaterials(M) {
  if (M.rvRail) return; let map = null;
  if (typeof document !== "undefined") { const W = 2048, H = 512, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"), px = W / BAR; g.clearRect(0, 0, W, H); g.fillStyle = g.strokeStyle = "#1b1c1e";
    for (const [y, h] of [[0, 16], [70, 9], [430, 10], [486, 14]]) g.fillRect(0, y, W, h); const p0 = 1.72, p1 = 2.22;
    for (let x = 0.066; x < BAR; x += 0.1313) if (x < p0 - 0.03 || x > p1 + 0.03) g.fillRect((x - 0.0085) * px, 0, 0.017 * px, H - 12);
    for (const x of [p0, p1]) g.fillRect((x - 0.013) * px, 0, 0.026 * px, H - 8); g.lineWidth = 8; const m = ((p0 + p1) / 2) * px, w = 0.23 * px;
    for (const [y0, y1] of [[80, 255], [255, 430]]) { g.beginPath(); g.moveTo(m, y0); g.lineTo(m + w, (y0 + y1) / 2); g.lineTo(m, y1); g.lineTo(m - w, (y0 + y1) / 2); g.closePath(); g.stroke(); g.beginPath(); g.arc(m, (y0 + y1) / 2, 26, 0, 7); g.stroke(); }
    map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = THREE.RepeatWrapping; map.anisotropy = 8; }
  M.rvRail = thinIron(new THREE.MeshStandardMaterial({ map, vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.35 }), "rvRail", 0.42);
}
