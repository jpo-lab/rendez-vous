// Basilique du Sacré-Cœur. Sizes and their sources are in references/sacre-coeur.md: plan from the map, heights from
// the IGN laser survey, openings read off a front photo whose camera was solved from the laser points.
// Building axes: q towards the east, p towards the front steps, y up from 119.0 m (the forecourt is at y 3.6).
import * as THREE from "three";
import { terrain } from "./data.js";
import { frame, figure, ornament } from "./garnier.js";
import { horse } from "./tuileries.js";

const PI = Math.PI, SIDES = [-1, 1], TILT = 4.47 / 57.2958, C = Math.cos(TILT), S = Math.sin(TILT);
const SITE = { O: [2423, -1187], EX: [C, -S], EZ: [S, C], keys: { opStone: "scStone", opPlain: "scPlain", opGlass: "scGlass", opSign: "scSign" } };
export const sacreFenced = (x, z) => { const a = x - 2423, b = z + 1187, q = C * a - S * b, p = S * a + C * b; return q > -30.5 && q < 28.5 && p > -63 && p < 47; }; // iron railings here, not garden walls
export const sacreParvis = (x, z) => { const a = x - 2423, b = z + 1187, q = C * a - S * b, p = S * a + C * b; return q > -40 && q < 36 && p > 44 && p < 66; }; // pedestrian forecourt: no parked cars, old lanterns
export const sacreWorld = (q, p) => [SITE.O[0] + C * q + S * p, SITE.O[1] - S * q + C * p];

const ashlar = [1, 0.99, 0.96], white = [0.56, 0.54, 0.49], soft = [0.5, 0.48, 0.43], carved = [0.44, 0.415, 0.365], shade = [0.3, 0.285, 0.255], deep = [0.16, 0.15, 0.135];
const tile = [0.92, 0.9, 0.85], dark = [0.02, 0.021, 0.024], glass = [0.03, 0.032, 0.036], lead = [0.07, 0.07, 0.072], green = [0.2, 0.42, 0.34], wood = [0.1, 0.055, 0.035];

// ---------- materials ----------
function canvas(w, h, draw) {
  if (typeof document === "undefined") return null; // test/ruc.mjs builds the city without a browser
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function materials(M, base) {
  const K = new THREE.Color(1.25, 1.25, 1.25), std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, color: K, metalness: 0, ...o });
  const scales = canvas(128, 128, (g) => { // two rows of round-ended stone scales
    g.fillStyle = "#c9c5ba"; g.fillRect(0, 0, 128, 128);
    for (const [y, o] of [[64, 32], [0, 0], [-64, 32]]) for (let x = -64 + o; x < 192; x += 64) { // each scale hangs over the row below it
      g.beginPath(); g.moveTo(x - 31, y); g.lineTo(x - 31, y + 40); g.quadraticCurveTo(x - 28, y + 66, x, y + 74); g.quadraticCurveTo(x + 28, y + 66, x + 31, y + 40); g.lineTo(x + 31, y);
      g.fillStyle = "#c9c5ba"; g.fill(); g.strokeStyle = "rgba(60,54,46,.62)"; g.lineWidth = 5; g.stroke(); }
  });
  if (scales) scales.wrapS = scales.wrapT = THREE.RepeatWrapping;
  M.scStone = M.stone.clone(); M.scStone.color.setRGB(3.05, 3.6, 4.45); // the block photo, brought to white travertine
  M.scPlain = std({ roughness: 0.8, side: THREE.DoubleSide });
  M.scTile = std({ map: scales, roughness: 0.78, side: THREE.DoubleSide }); M.scTile.color.setRGB(1.1, 1.1, 1.1);
  M.scGlass = std({ roughness: 0.12, metalness: 0.1, envMapIntensity: 0.9 });
  M.scSign = std({ map: canvas(1024, 160, (g) => { g.fillStyle = "#c4bfb2"; g.fillRect(0, 0, 1024, 160); g.font = "600 74px Optima, 'Gill Sans', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "rgba(255,255,250,.6)"; g.fillText("COR JESU SACRATISSIMUM", 513, 86, 960); g.fillStyle = "#6d675b"; g.fillText("COR JESU SACRATISSIMUM", 511, 82, 960); }), roughness: 0.8 });
  const hook = (weather) => (sh) => {
    sh.vertexShader = "varying vec3 vSc;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvSc = position - vec3(2423.0, " + base.toFixed(2) + ", -1187.0);");
    sh.fragmentShader = `varying vec3 vSc;
      float scH(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float scN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0);
        return mix(mix(mix(scH(i), scH(i + e.yxx), f.x), mix(scH(i + e.xyx), scH(i + e.yyx), f.x), f.y), mix(mix(scH(i + e.xxy), scH(i + e.yxy), f.x), mix(scH(i + e.xyy), scH(i + 1.0), f.x), f.y), f.z); }
      ` + sh.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      ${weather ? "{ float n = 0.45 * scN(vSc * 0.35) + 0.4 * scN(vSc * vec3(1.9, 0.22, 1.9)) + 0.15 * scN(vSc * 5.0); diffuseColor.rgb *= (0.74 + 0.46 * n) * mix(vec3(0.94, 0.97, 1.0), vec3(1.03, 1.0, 0.95), n); }" : ""} // rain washes this stone pale, sheltered parts stay grey
      totalEmissiveRadiance += diffuseColor.rgb * 0.045 * vec3(1.0, 0.92, 0.8);`);
  };
  for (const k of ["scStone", "scPlain", "scTile", "scGlass", "scSign"]) { const w = k !== "scGlass", id = (w ? "sacreStone" : "sacre"), m = M[k]; m.userData = { hook: hook(w), hookKey: id }; m.onBeforeCompile = m.userData.hook; m.customProgramCacheKey = () => id; }
}

// ---------- shared shapes, also used by src/montmartre.js ----------
const dim = (t, k) => [t[0] * k, t[1] * k, t[2] * k];
// A wall with round-headed openings { c, w, f: foot, s: springing }, side by side. `top` is a height, or steps [[half width, y], ...].
export function pierce(F, x0, x1, y0, top, z, ops, { key = "opStone", t = ashlar, depth = 0.6, back = glass, ring = 0, out = 0.12, rt = white, n = 14, bars = false, inner = soft, edge = carved } = {}) {
  const topAt = (x) => (typeof top === "number" ? top : (top.find((s) => Math.abs(x) <= s[0] + 1e-6) || top[top.length - 1])[1]);
  const cuts = typeof top === "number" ? [] : top.flatMap((s) => [-s[0], s[0]]);
  const strip = (a, b, lo) => { const xs = [a, ...cuts.filter((c) => c > a + 0.01 && c < b - 0.01).sort((p, q) => p - q), b];
    for (let i = 0; i + 1 < xs.length; i++) { const y1 = topAt((xs[i] + xs[i + 1]) / 2); if (y1 > lo) F.quad(key, [xs[i], lo, z], [xs[i + 1], lo, z], [xs[i + 1], y1, z], [xs[i], y1, z], [0, 0, 1], t, [xs[i] / 4, xs[i + 1] / 4, lo / 4, y1 / 4]); } };
  let at = x0;
  for (const o of [...ops].sort((a, b) => a.c - b.c)) { const r = o.w / 2, zb = z - (o.d ?? depth);
    if (o.c - r > at + 0.01) strip(at, o.c - r, y0); at = o.c + r;
    if (o.f > y0 + 0.01) F.quad(key, [o.c - r, y0, z], [o.c + r, y0, z], [o.c + r, o.f, z], [o.c - r, o.f, z], [0, 0, 1], t, [(o.c - r) / 4, (o.c + r) / 4, y0 / 4, o.f / 4]);
    F.quad("opPlain", [o.c - r, o.f, z], [o.c + r, o.f, z], [o.c + r, o.f, zb], [o.c - r, o.f, zb], [0, 1, 0], inner);
    for (const s of SIDES) F.quad("opPlain", [o.c + s * r, o.f, z], [o.c + s * r, o.f, zb], [o.c + s * r, o.s, zb], [o.c + s * r, o.s, z], [-s, 0, 0], inner);
    for (let k = 0; k < n; k++) { const a = PI - (k / n) * PI, b = PI - ((k + 1) / n) * PI, xa = o.c + Math.cos(a) * r, xb = o.c + Math.cos(b) * r, ya = o.s + Math.sin(a) * r, yb = o.s + Math.sin(b) * r, m = (a + b) / 2, y1 = topAt((xa + xb) / 2);
      F.quad(key, [xa, ya, z], [xb, yb, z], [xb, y1, z], [xa, y1, z], [0, 0, 1], t, [xa / 4, xb / 4, ya / 4, y1 / 4]);
      F.quad("opPlain", [xa, ya, z], [xb, yb, z], [xb, yb, zb], [xa, ya, zb], [-Math.cos(m), -Math.sin(m), 0], dim(inner, 0.8)); }
    const bk = "back" in o ? o.back : back; if (bk) { const bkKey = bk === glass ? "opGlass" : bk === ashlar ? "opStone" : "opPlain"; F.quad(bkKey, [o.c - r, o.f, zb], [o.c + r, o.f, zb], [o.c + r, o.s, zb], [o.c - r, o.s, zb], [0, 0, 1], bk, [(o.c - r) / 4, (o.c + r) / 4, o.f / 4, o.s / 4]); F.disc(bkKey, o.c, o.s, zb, r, bk, 18); }
    if (o.bars ?? bars) { for (const x of [-r / 3, r / 3]) F.box("opPlain", o.c + x - 0.025, o.c + x + 0.025, o.f, o.s + r * 0.9, zb, zb + 0.05, lead); const m = Math.max(2, Math.round((o.s + r - o.f) / 0.75)); for (let i = 1; i < m; i++) { const y = o.f + ((o.s + r - o.f) * i) / m, h = y > o.s ? Math.sqrt(Math.max(0, r * r - (y - o.s) ** 2)) : r; F.box("opPlain", o.c - h, o.c + h, y - 0.025, y + 0.025, zb, zb + 0.05, lead); } }
    const rg = o.ring ?? ring; if (rg) { F.band("opPlain", o.c, o.s, r, r + rg, z, z + out, rt, 0, PI, n + 4); F.band("opPlain", o.c, o.s, r + rg, r + rg + 0.12, z, z + out + 0.07, edge, 0, PI, n + 4); }
  }
  if (x1 > at + 0.01) strip(at, x1, y0);
}
export function col(F, x, z, y0, y1, r, t = white, n = 10) { // round shaft on a small foot, with a leafy block capital
  const h = Math.min(0.9, (y1 - y0) * 0.2, r * 3.2); F.lathe("opPlain", x, z, [[r * 1.5, y0], [r * 1.5, y0 + r * 0.6], [r * 1.05, y0 + r * 1.1]], t, n, { hard: true });
  F.lathe("opPlain", x, z, [[r, y0 + r], [r * 0.94, y1 - h]], t, n); F.lathe("opPlain", x, z, [[r * 0.95, y1 - h], [r * 1.15, y1 - h * 0.6], [r * 1.65, y1 - h * 0.25]], carved, n); F.box("opPlain", x - r * 1.75, x + r * 1.75, y1 - h * 0.25, y1, z - r * 1.75, z + r * 1.75, t, true);
}
export const brackets = (F, x0, x1, y0, y1, z, out, step, t = soft) => { const n = Math.max(1, Math.round((x1 - x0) / step)); for (let i = 0; i < n; i++) { const c = x0 + ((x1 - x0) * (i + 0.5)) / n, w = step * 0.22, m = (y0 + y1) / 2; F.box("opPlain", c - w, c + w, m, y1, z, z + out, t); F.box("opPlain", c - w, c + w, y0, m, z, z + out * 0.55, t); } };
// A stack of rectangular levels [half width, half depth, y] about (x, z): battered piers, pyramids, pedestals.
export function taper(F, x, z, lv, { key = "opStone", t = ashlar, cap = true } = {}) {
  const P = ([a, b, y], [i, j]) => [x + i * a, y, z + j * b], Q = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
  for (let k = 0; k + 1 < lv.length; k++) { const p = lv[k], q = lv[k + 1]; Q.forEach((c, i) => { const d = Q[(i + 1) % 4], nx = (c[0] + d[0]) / 2, nz = (c[1] + d[1]) / 2, run = nx ? p[0] - q[0] : p[1] - q[1], up = q[2] - p[2], l = Math.hypot(run, up) || 1, w = nx ? p[1] : p[0], w2 = nx ? q[1] : q[0], y1 = up < 0.05 ? p[2] + run : q[2]; if (w < 1e-3 && w2 < 1e-3) return;
    F.quad(key, P(p, c), P(p, d), P(q, d), P(q, c), [(nx * up) / l, run / l, (nz * up) / l], t, [-w / 4, w / 4, p[2] / 4, y1 / 4]); }); }
  const e = lv[lv.length - 1]; if (cap && e[0] > 0.02) F.quad(key, P(e, Q[0]), P(e, Q[1]), P(e, Q[2]), P(e, Q[3]), [0, 1, 0], t, [-e[0] / 4, e[0] / 4, -e[1] / 4, e[1] / 4]);
}
export function saddle(F, hw, ye, yr, z0, z1, { key = "opStone", t = ashlar, over = 0.3, x = 0 } = {}) { // pitched roof, ridge along z
  const l = Math.hypot(hw, yr - ye), k = (yr - ye) / hw; for (const s of SIDES) F.quad(key, [x + s * (hw + over), ye - over * k, z1], [x + s * (hw + over), ye - over * k, z0], [x, yr, z0], [x, yr, z1], [(s * (yr - ye)) / l, hw / l, 0], t, [z1 / 4, z0 / 4, 0, l / 4]);
}

export function buildSacreCoeur(geo, W, parts) {
  const base = terrain(...SITE.O); materials(W.mats, base);
  const at = (q, p, nx = 0, nz = 1) => frame(geo, base, { cor: [0.01, 0.99, 0.02, 0.98] }, q, p, nx, nz, SITE), F = at(0, 0);
  const cone = geo(...SITE.O, "scTile");
  // A dome of overlapping stone courses. profile [[r, y], ...]; rows of scales from the texture, a raised lip on each course.
  const scaled = (q, p, prof, courses, around, n = 40, rows = 2, lip = 0.07) => {
    const len = [0]; for (let i = 1; i < prof.length; i++) len.push(len[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
    const on = (d) => { let i = 1; while (i < len.length - 1 && len[i] < d) i++; const k = (d - len[i - 1]) / (len[i] - len[i - 1]), a = prof[i - 1], b = prof[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }, tot = len[len.length - 1];
    const put = (r, y, a, nr, ny, u, v, t) => { const s = Math.sin(a), c = Math.cos(a), w = sacreWorld(q + r * s, p + r * c); return cone.v(w[0], base + y, w[1], nr * (C * s + S * c), ny, nr * (-S * s + C * c), u, v, ...t); };
    const ring = (r0, y0, r1, y1, v0, v1, t) => { const d = Math.hypot(r1 - r0, y1 - y0) || 1, nr = (y1 - y0) / d, ny = (r0 - r1) / d; let A = null; for (let j = 0; j <= n; j++) { const a = (j / n) * 2 * PI, u = (j / n) * around, B = [put(r0, y0, a, nr, ny, u, v0, t), put(r1, y1, a, nr, ny, u, v1, t)]; if (A) { cone.tri(A[0], B[0], B[1]); cone.tri(A[0], B[1], A[1]); } A = B; } };
    for (let k = 0; k < courses; k++) { const a = on((tot * k) / courses), b = on((tot * (k + 1)) / courses), plain = k % 4 === 0; ring(a[0] + lip, a[1], b[0] + lip * 0.2, b[1], plain ? 0.3 : 0, plain ? 0.34 : rows / 2, plain ? dim(tile, 1.04) : tile); if (k) ring(a[0] - 0.02, a[1], a[0] + lip, a[1] + 0.005, 0.3, 0.31, dim(tile, 0.5)); }
  };
  // Facets round a centre: fn(frame, half width at the wall)
  const around = (q, p, r, n, a0, fn, count = n) => { const w = (2 * PI) / n; for (let i = 0; i < count; i++) { const a = a0 + i * w, G = at(q + r * Math.sin(a), p + r * Math.cos(a), Math.sin(a), Math.cos(a)); fn(G, r * Math.tan(w / 2), i, (z) => (r + z) * Math.tan(w / 2)); } };
  const slab = (G, wide, y0, y1, z0, z1, t = white) => G.box("opPlain", -wide(z1), wide(z1), y0, y1, z0, z1, t);
  const cross = (q, p, y0, y1, s = 1) => { const h = y1 - y0; F.box("opPlain", q - 0.13 * s, q + 0.13 * s, y0, y1, p - 0.1 * s, p + 0.1 * s, white, true); F.box("opPlain", q - h * 0.27, q + h * 0.27, y0 + h * 0.56, y0 + h * 0.56 + 0.26 * s, p - 0.1 * s, p + 0.1 * s, white, true); for (const d of SIDES) F.ball("opPlain", q + d * h * 0.27, y0 + h * 0.56 + 0.13 * s, p, 0.2 * s, 0.24 * s, 0.14 * s, white, 6, 4); F.ball("opPlain", q, y1, p, 0.2 * s, 0.22 * s, 0.14 * s, white, 6, 4); F.ball("opPlain", q, y0, p, 0.3 * s, 0.26 * s, 0.3 * s, soft, 8, 5); };
  const lantern = (q, p, r, y0, y1, n, rc) => { for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * 2 * PI; col(F, q + r * Math.sin(a), p + r * Math.cos(a), y0, y1, rc, white, 8); } F.lathe("opPlain", q, p, [[0, y1 - 0.02], [r + rc, y1 - 0.02]], deep, 16); F.lathe("opPlain", q, p, [[r * 0.42, y0], [r * 0.42, y1]], shade, 8); };
  const turretDome = (q, p, r, y, h) => { F.lathe("opPlain", q, p, [[r * 1.12, y - 0.3], [r * 1.18, y - 0.1], [r * 1.18, y]], soft, 16, { hard: true }); scaled(q, p, [[r, y], [r * 1.02, y + h * 0.2], [r * 0.9, y + h * 0.5], [r * 0.62, y + h * 0.78], [r * 0.24, y + h]], 6, 16, 16, 2, 0.04); F.ball("opPlain", q, y + h + 0.15, p, 0.22, 0.26, 0.22, soft, 8, 5); F.ball("opPlain", q, y + h + 0.6, p, 0.17, 0.34, 0.17, white, 6, 5); for (const d of SIDES) F.ball("opPlain", q + d * 0.2, y + h + 0.6, p, 0.14, 0.12, 0.1, white, 6, 4); };

  // ---- the great drum, gallery and dome ----
  F.lathe("opStone", 0, 0, [[12.4, 27], [12.4, 37.9], [12, 38.4]], ashlar, 40, { hard: true });
  around(0, 0, 12, 20, PI / 20, (G, w, i, wide) => {
    pierce(G, -w, w, 38, 46.1, 0, [{ c: 0, w: 1.85, f: 38.5, s: 43.3 }], { depth: 0.8, ring: 0.42, out: 0.14, bars: true });
    for (const s of SIDES) col(G, s * (w - 0.42), 0.16, 38.5, 43.15, 0.16, white, 8);
    G.box("opPlain", -w, -0.98, 43.1, 43.35, 0, 0.36, white); G.box("opPlain", 0.98, w, 43.1, 43.35, 0, 0.36, white);
    slab(G, wide, 46.1, 46.3, 0, 0.12); brackets(G, -w, w, 46.3, 46.6, 0, 0.2, 0.3, soft); slab(G, wide, 46.6, 46.75, 0, 0.26); brackets(G, -w, w, 46.75, 47.5, 0, 0.85, 0.63, soft); slab(G, wide, 46.1, 47.5, -0.4, 0, shade);
    slab(G, wide, 47.5, 47.75, -1, 1.0); slab(G, wide, 47.75, 48.3, -1, 1.15); slab(G, wide, 48.3, 49.55, -1, 0.25); slab(G, wide, 49.55, 49.75, -1, 0.42);
    for (const x of [-1.27, 0, 1.27]) G.ball("opPlain", x, 48.95, 0.27, 0.16, 0.16, 0.06, carved, 6, 4);
  });
  around(0, 0, 11.2, 20, PI / 20, (G, w, i, wide) => {
    pierce(G, -w, w, 49.6, 54.1, 0, [-0.62, 0, 0.62].map((c) => ({ c, w: 0.46, f: 51.5, s: 53.1 })), { depth: 0.9, back: dark, n: 8, ring: 0.08, out: 0.06 });
    for (const c of [-0.93, -0.31, 0.31, 0.93]) col(G, c, 0.05, 51.5, 53.1, 0.085, white, 6);
    G.box("opPlain", -1.15, 1.15, 51.32, 51.5, 0, 0.2, white); G.box("opPlain", w - 0.24, w + 0.2, 49.6, 54.1, -0.2, 0.22, white); G.ball("opPlain", w, 54.35, 0.35, 0.22, 0.3, 0.22, carved, 6, 4);
    slab(G, wide, 54.1, 54.35, -0.6, 0.3); slab(G, wide, 54.35, 54.7, -0.6, 0.5); slab(G, wide, 54.7, 56.6, -1.4, -0.45); slab(G, wide, 56.6, 56.95, -1.6, -0.25); for (const x of [-0.6, 0.6]) G.ball("opPlain", x, 55.7, -0.45, 0.3, 0.3, 0.06, carved, 6, 4);
  });
  scaled(0, 0, [[10.05, 56.9], [9.95, 59], [9.6, 61.4], [9, 63.5], [8, 66], [7, 67.8], [6, 69.2], [5, 70.4], [4, 71.4], [3.1, 72.3]], 24, 92, 64, 2);
  F.lathe("opPlain", 0, 0, [[3.35, 72.1], [3.35, 72.6], [2.9, 73], [2.5, 74.2], [2.35, 75.4], [2.65, 75.5], [2.65, 76], [2.3, 76.1], [2.3, 76.9], [0, 76.9]], white, 28, { hard: true });
  lantern(0, 0, 1.7, 76.9, 80.3, 12, 0.17); F.lathe("opPlain", 0, 0, [[1.95, 80.3], [1.95, 81], [2.2, 81.1], [2.2, 81.6], [1.95, 82]], white, 28, { hard: true });
  scaled(0, 0, [[1.98, 81.9], [1.9, 83], [1.55, 84.2], [1, 85.1], [0.3, 85.8]], 7, 20, 28, 2, 0.05); cross(0, 0, 85.8, 88.8, 1.25);

  // ---- the four smaller domes, each on a square block with a blind arch ----
  for (const sq of SIDES) for (const sp of SIDES) { const q = sq * 14.5, p = sp * 14.5, A = 5.9;
    const steps = [[2.6, 25.6], [3.2, 25], [3.8, 24.4], [4.4, 23.7], [5, 22.9], [A, 22.1]];
    steps.forEach(([h, y], k) => { const lo = k + 1 < steps.length ? steps[k + 1][1] : 0; // chamfered block, one course per step
      const ring = []; for (const [i, j] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) { const a = [i * A, j * h], b = [i * h, j * A]; if (i * j > 0) ring.push(b, a); else ring.push(a, b); }
      for (let i = 0; i < 8; i++) { const a = ring[i], b = ring[(i + 1) % 8], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); l > 0.05 && Math.abs(dx) > 0.01 && Math.abs(dz) > 0.01 && F.quad("opStone", [q + a[0], lo, p + a[1]], [q + b[0], lo, p + b[1]], [q + b[0], y, p + b[1]], [q + a[0], y, p + a[1]], [-dz / l, 0, dx / l], ashlar, [0, l / 4, lo / 4, y / 4]); } });
    steps.forEach(([h, y], k) => { const g = k ? steps[k - 1][0] : 0; for (const i of SIDES) for (const j of SIDES) F.quad("opStone", [q + i * A, y, p + j * h], [q + i * h, y, p + j * A], [q + i * g, y, p + j * A], [q + i * A, y, p + j * g], [0, 1, 0], ashlar, [0, h / 4, 0, 0.3]); });
    for (const [nx, nz, open] of [[sq, 0, true], [0, sp, true], [-sq, 0, false], [0, -sp, false]]) { const G = at(q + nx * A, p + nz * A, nx, nz);
      if (!open) { pierce(G, -A, A, 18, steps, 0, []); continue; }
      pierce(G, -A, A, 18, steps, 0, [{ c: 0, w: 7.1, f: 19, s: 20.5 }], { depth: 0.75, back: ashlar, ring: 0.55, out: 0.2, n: 26 });
      G.band("opPlain", 0, 21.85, 1.82, 2.12, -0.75, -0.6, white, 0, 2 * PI, 32); G.disc("opGlass", 0, 21.85, -0.7, 1.32, glass, 24);
      for (let i = 0; i < 10; i++) { const a = ((i + 0.5) / 10) * 2 * PI; G.disc("opGlass", 1.32 * Math.cos(a), 21.85 + 1.32 * Math.sin(a), -0.7, 0.4, glass, 12); G.tube("opPlain", [[0.35 * Math.cos(a), 21.85 + 0.35 * Math.sin(a), -0.68, 0.035], [1.7 * Math.cos(a), 21.85 + 1.7 * Math.sin(a), -0.68, 0.035]], lead, 4, 0, false); } }
    around(q, p, A, 8, 0, (G, w, i, wide) => {
      slab(G, wide, 25.6, 26.15, -1, 0.28); pierce(G, -w, w, 26.1, 32.2, 0, [-0.8, 0.8].map((c) => ({ c, w: 1.12, f: 28.6, s: 31.3 })), { depth: 0.8, back: dark, ring: 0.26, out: 0.1, n: 12 });
      for (const c of [-1.52, 0, 1.52]) col(G, c, 0.02, 28.6, 31.25, 0.13, white, 8); G.box("opPlain", -1.8, 1.8, 28.3, 28.6, 0, 0.16, white);
      for (const s of SIDES) G.box("opPlain", s * (w - 0.28) - 0.28, s * (w - 0.28) + 0.28, 26.15, 32.95, -0.1, 0.16, white);
      brackets(G, -w + 0.55, w - 0.55, 32.25, 32.95, 0, 0.42, 0.5); slab(G, wide, 32.95, 33.25, -1, 0.5); slab(G, wide, 33.25, 33.7, -1.4, 0.62); G.ball("opPlain", wide(0.2), 34.15, 0.2, 0.42, 0.55, 0.42, carved, 8, 5);
    });
    F.lathe("opPlain", q, p, [[5.75, 33.7], [5.75, 34.6]], white, 40); scaled(q, p, [[5.72, 34.5], [5.75, 36], [5.55, 37.6], [5.15, 39.2], [4.55, 41.4], [3.95, 43], [3, 44.7], [2.05, 45.8]], 13, 52, 40, 2);
    F.lathe("opPlain", q, p, [[2.15, 45.7], [2.15, 46], [1.75, 46.4], [1.5, 47], [1.7, 47.1], [1.7, 47.6], [0, 47.6]], white, 20, { hard: true });
    lantern(q, p, 1.18, 47.6, 49.8, 10, 0.12); F.lathe("opPlain", q, p, [[1.38, 49.8], [1.38, 50.4], [1.58, 50.5], [1.58, 50.9], [1.4, 51]], white, 20, { hard: true });
    scaled(q, p, [[1.42, 50.95], [1.3, 51.9], [0.95, 52.9], [0.25, 53.7]], 5, 14, 20, 2, 0.04); cross(q, p, 53.7, 55.3, 0.8);
    { // the gabled corner turret, or the pointed one at the back
      const a = sq * 19.9, b = sp * 20.3; F.box("opStone", a - 1.25, a + 1.25, 0, 23.6, b - 1.25, b + 1.25, ashlar, true); F.box("opPlain", a - 1.4, a + 1.4, 21.1, 21.4, b - 1.4, b + 1.4, white, true);
      for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const G = at(a + nx * 1.25, b + nz * 1.25, nx, nz); G.quad("opPlain", [-1.35, 23.6, 0.05], [1.35, 23.6, 0.05], [0, 25.3, 0.05], [0, 25.3, 0.05], [0, 0, 1], white); for (const s of SIDES) G.beam("opPlain", s * 1.5, 23.5, 0, 25.4, 0.2, -1.25, 0.18, white); }
      F.lathe("opPlain", a, b, [[1.2, 24], [1.2, 26.6]], white, 16); turretDome(a, b, 1.25, 26.7, 2.7); }
  }

  // ---- nave and front ----
  for (const s of SIDES) { const G = at(s * 9.6, 21, s, 0); pierce(G, -11.4, 11.4, 0, 28.6, 0, [-4.2, -3, 3, 4.2].map((c) => ({ c, w: 0.7, f: 21.4, s: 25 })), { ring: 0.22, depth: 0.5, n: 8 }); G.box("opPlain", -11.4, 11.4, 28.6, 29.3, -0.4, 0.3, white); brackets(G, -11.4, 11.4, 28, 28.6, 0, 0.25, 0.9); }
  saddle(F, 9.7, 29.3, 35.6, 6, 32.2);
  const N = at(0, 32.6);
  for (const s of SIDES) { const c = s * 5.4;
    pierce(N, Math.min(s * 2.9, s * 8.3), Math.max(s * 2.9, s * 8.3), 12.5, 25.7, 0, [{ c, w: 2.1, f: 16.2, s: 22.85, back: ashlar }], { depth: 0.85, ring: 0.42, out: 0.1, n: 20 }); N.band("opPlain", c, 22.85, 1.68, 2.2, 0, 0.22, white, 0, PI, 24);
    for (let i = 0; i < 13; i++) { const a = ((i + 0.5) / 13) * PI; N.ball("opPlain", c + 1.94 * Math.cos(a), 22.85 + 1.94 * Math.sin(a), 0.22, 0.13, 0.13, 0.05, carved, 6, 4); }
    pierce(N, c - 1.04, c + 1.04, 16.2, 21.4, -0.45, [{ c, w: 0.84, f: 16.4, s: 20.2 }], { depth: 0.3, back: glass, n: 10, bars: true }); N.box("opPlain", c - 1.05, c + 1.05, 21.4, 21.75, -0.62, -0.2, carved);
    for (const d of SIDES) col(N, c + d * 1.25, 0.12, 16.6, 22.7, 0.13, white, 8); N.box("opPlain", c - 2.3, c - 1.05, 22.7, 22.9, 0, 0.3, white); N.box("opPlain", c + 1.05, c + 2.3, 22.7, 22.9, 0, 0.3, white);
    // the carved scenes: one larger figure with others kneeling (photos f3, sw1); their exact gestures are not modelled
    figure(N, "opPlain", c + s * 0.12, 21.75, -0.35, 1.15, -s * 0.4, white).robed([[-0.4, 1.0, 0.3], [0.3, 1.25, 0.2]], 0.08); figure(N, "opPlain", c - s * 0.55, 21.75, -0.25, 0.95, s * 0.5, soft).seated(s, [[s * 0.4, 0.8, 0.2], [s * 0.3, 0.6, 0.25]]); N.ball("opPlain", c + s * 0.62, 22.3, -0.35, 0.3, 0.5, 0.2, soft, 8, 5);
    brackets(N, Math.min(s * 3, s * 8.1), Math.max(s * 3, s * 8.1), 25.7, 26.35, 0, 0.42, 0.72); N.box("opPlain", Math.min(s * 2.9, s * 8.2), Math.max(s * 2.9, s * 8.2), 25.7, 26.35, -0.5, 0, shade); N.box("opPlain", Math.min(s * 2.9, s * 8.2), Math.max(s * 2.9, s * 8.2), 26.35, 26.75, -0.5, 0.55, white); N.box("opStone", Math.min(s * 2.9, s * 8.2), Math.max(s * 2.9, s * 8.2), 26.75, 28.2, -0.5, 0.3, ashlar);
    { const w0 = s * 9.3, yA = (x) => 34.6 - 0.83 * Math.abs(x); N.quad("opStone", [w0, 26.7, 0], [0, 26.7, 0], [0, yA(0), 0], [w0, yA(9.3), 0], [0, 0, 1], ashlar, [w0 / 4, 0, 6.7, 8.6]); N.beam("opPlain", w0, yA(9.3), 0, yA(0), 0.55, -0.8, 0.5, white); for (let i = 0; i < 9; i++) { const x = s * (3.1 + i * 0.6); N.box("opPlain", x - 0.12, x + 0.12, yA(x) - 0.42, yA(x) + 0.05, 0, 0.4, soft); }
      const ex = s * 5.2, ey = 29.35; N.ball("opPlain", ex, ey, 0.12, 0.2, 0.42, 0.18, soft, 8, 5); N.ball("opPlain", ex + s * 0.05, ey + 0.52, 0.2, 0.13, 0.15, 0.15, soft, 6, 4); for (const d of SIDES) for (let k = 0; k < 4; k++) N.tube("opPlain", [[ex + d * 0.12, ey + 0.2, 0.1, 0.07], [ex + d * (0.5 + k * 0.06), ey + 0.62 - k * 0.24, 0.12, 0.09], [ex + d * (0.72 - k * 0.05), ey + 0.36 - k * 0.3, 0.08, 0.04]], soft, 5); }
  }
  // the middle bay
  pierce(N, -2.96, 2.96, 12.5, 25.7, 0.6, [{ c: 0, w: 3.1, f: 16.6, s: 22.75, back: null }], { depth: 1.1, ring: 0.36, out: 0.12, n: 24 }); N.band("opPlain", 0, 22.75, 1.92, 2.35, 0.6, 0.86, white, 0, PI, 28);
  for (let i = 0; i < 17; i++) { const a = ((i + 0.5) / 17) * PI; N.ball("opPlain", 2.12 * Math.cos(a), 22.75 + 2.12 * Math.sin(a), 0.86, 0.12, 0.12, 0.05, carved, 6, 4); }
  pierce(N, -1.56, 1.56, 16.6, 24.4, -0.45, [{ c: 0, w: 1.3, f: 18.3, s: 22.8 }], { depth: 0.4, ring: 0.3, bars: true }); N.box("opPlain", -1.2, 1.2, 17.9, 18.25, -0.45, -0.1, white);
  for (const s of SIDES) { N.box("opStone", Math.min(s * 2.96, s * 2.955), Math.max(s * 2.96, s * 2.955), 12.5, 28.2, 0, 0.6, ashlar); N.box("opPlain", s * 2.25 - 0.78, s * 2.25 + 0.78, 13.6, 16.9, 0.55, 1.35, white); for (const x of [2.58, 1.92]) col(N, s * x, 0.95, 16.9, 21.95, 0.23, white, 14); N.box("opPlain", s * 2.25 - 0.8, s * 2.25 + 0.8, 21.95, 22.75, 0.55, 1.35, white); N.lathe("opPlain", s * 2.75, 0.72, [[0.13, 22.75], [0.13, 25.4]], white, 8); }
  N.box("opPlain", -3.05, 3.05, 25.7, 26.5, -0.4, 0.8, white); ornament(N, -2.9, 2.9, 26.1, 0.82, carved); N.box("opPlain", -3.15, 3.15, 26.5, 26.65, -0.4, 0.95, white); N.box("opPlain", -2.96, 2.96, 26.65, 28.2, -0.4, 0.75, white); N.sign("cor", -2.75, 2.75, 26.95, 27.9, 0.77);
  N.box("opPlain", -3.1, 3.1, 28.2, 28.4, -0.6, 0.95, white);
  // the niche above it, with Christ showing his heart
  for (const s of SIDES) { N.box("opPlain", s * 2.28 - 0.72, s * 2.28 + 0.72, 28.4, 29.1, 0, 0.95, white); for (const x of [2.62, 1.95]) col(N, s * x, 0.55, 29.1, 32.9, 0.2, white, 12); N.box("opPlain", s * 2.28 - 0.72, s * 2.28 + 0.72, 32.9, 33.35, -0.5, 0.95, white); }
  pierce(N, -2.92, 2.92, 28.4, [[1.4, 36.2], [2.92, 35.5]], 0.2, [{ c: 0, w: 2.65, f: 28.7, s: 33.4, back: soft, d: 1.3 }], { ring: 0.3, out: 0.45, n: 22 }); N.band("opPlain", 0, 33.4, 1.7, 2.1, 0.2, 0.75, white, 0, PI, 24);
  N.quad("opPlain", [-2.92, 35.4, 0.5], [2.92, 35.4, 0.5], [0, 36.95, 0.5], [0, 36.95, 0.5], [0, 0, 1], white); for (const s of SIDES) { N.beam("opPlain", s * 3.2, 35.35, 0, 36.85, 0.32, -2, 0.95, white); N.box("opStone", Math.min(s * 2.9, s * 2.92), Math.max(s * 2.9, s * 2.92), 28.4, 35.5, -2, 0.2, ashlar); }
  taper(N, 0, 0.2, [[0.55, 0.45, 37], [0.45, 0.35, 37.5], [0.5, 0.4, 37.7], [0.5, 0.4, 38.5], [0.2, 0.2, 38.8]], { key: "opPlain", t: white });
  { const A = figure(N, "opPlain", 0, 28.75, 0.0, 2.72, 0, [0.62, 0.61, 0.58]); A.robed([Object.assign([-0.32, 1.62, 0.2], { e: [-0.34, 1.2, 0.08] }), [0.02, 1.28, 0.24]], 0.03); A.limb([[-0.17, 1.42, 0.02, 0.1], [0, 1.44, -0.04, 0.12], [0.18, 1.4, 0.02, 0.1], [0.26, 0.9, 0.06, 0.09], [0.22, 0.3, 0.08, 0.07]], 7); A.limb([[-0.07, 1.6, -0.03, 0.07], [0, 1.52, -0.05, 0.08], [0.07, 1.6, -0.03, 0.07]], 6); A.ball([0, 1.54, 0.1], 0.055, 0.07, 0.05); }
  // corner turrets
  for (const s of SIDES) { const q = s * 9.7, p = 31.1; F.box("opStone", q - 1.62, q + 1.62, 0, 22.8, p - 1.65, p + 1.65, ashlar, true); taper(F, q, p, [[1.62, 1.65, 22.8], [1.45, 1.47, 24.3]]); F.box("opPlain", q - 1.72, q + 1.72, 22.6, 22.82, p - 1.75, p + 1.75, white, true);
    for (const d of SIDES) col(F, q + d * 1.5, p + 1.6, 13.6, 22.5, 0.17, white, 8);
    around(q, p, 1.47, 8, 0, (G, w, i, wide) => { const o = i % 2 === 0; pierce(G, -w, w, 22.8, 26.6, 0, o ? [{ c: 0, w: 0.34, f: 24.3, s: 25.65, back: dark }] : [], { depth: 0.25, n: 6 }); slab(G, wide, 26.6, 27.4, -0.3, 0.08); if (o) ornament(G, -w, w, 27, 0.09, carved); slab(G, wide, 27.4, 27.6, -0.3, 0.14); pierce(G, -w, w, 27.6, 31.2, 0, o ? [{ c: 0, w: 0.34, f: 29.3, s: 30.3, back: dark }] : [], { depth: 0.25, n: 6 }); slab(G, wide, 31.2, 31.6, -0.3, 0.18); });
    turretDome(q, p, 1.42, 31.6, 3.5); }

  // ---- portico ----
  const P = at(0, 39.5), FL = 5.4, open = [{ c: -5.45, w: 3.7 }, { c: 0, w: 3.35 }, { c: 5.45, w: 3.7 }].map((o) => ({ ...o, f: FL, s: 10.75 - o.w / 2, back: null }));
  pierce(P, -8.6, 8.6, 2, 12.72, 0, open, { depth: 1.3, ring: 0.34, out: 0.1, n: 22 }); for (const o of open) { P.band("opPlain", o.c, o.s, o.w / 2 + 0.46, o.w / 2 + 0.74, 0, 0.18, white, 0, PI, 26); for (let i = 0; i < 15; i++) { const a = ((i + 0.5) / 15) * PI, r = o.w / 2 + 0.6; P.ball("opPlain", o.c + r * Math.cos(a), o.s + r * Math.sin(a), 0.18, 0.1, 0.1, 0.04, carved, 6, 4); } }
  P.quad("opStone", [-8.6, 2, -1.3], [8.6, 2, -1.3], [8.6, FL, -1.3], [-8.6, FL, -1.3], [0, 0, 1], ashlar);
  for (const o of open) for (const s of SIDES) { const x = o.c + s * (o.w / 2), y = o.s; P.box("opPlain", x - 0.3 + s * 0.28, x + 0.3 + s * 0.28, y - 0.28, y, -1.35, 0.2, white, true); for (const z of [0.0, -0.62, -1.2]) col(P, x + s * 0.06, z, FL + 0.9, y - 0.25, 0.16, white, 10); P.box("opPlain", x - 0.36 + s * 0.32, x + 0.36 + s * 0.32, FL - 2.4, FL + 0.9, -1.45, 0.32, white, true); }
  ornament(P, -8.4, 8.4, 11.6, 0.04, soft); brackets(P, -8.6, 8.6, 12.1, 12.72, 0, 0.42, 0.62); P.box("opPlain", -8.6, 8.6, 12.72, 13, -1.4, 0.55, white); P.box("opStone", -8.6, 8.6, 13, 13.6, -0.5, 0.4, ashlar, true);
  P.quad("opPlain", [-10.4, 13, 0.3], [10.4, 13, 0.3], [10.4, 13, -6.9], [-10.4, 13, -6.9], [0, 1, 0], soft); P.quad("opPlain", [-10.4, 11.9, 0], [10.4, 11.9, 0], [10.4, 11.9, -6.9], [-10.4, 11.9, -6.9], [0, -1, 0], shade); P.quad("opPlain", [-10.4, FL, 0], [10.4, FL, 0], [10.4, FL, -6.9], [-10.4, FL, -6.9], [0, 1, 0], soft);
  for (const s of SIDES) { const G = at(s * 10.3, 36.1, s, 0); pierce(G, -3.4, 3.4, 1.5, 12.72, 0, [{ c: -0.2 * s, w: 3.2, f: FL, s: 9.1, back: null }], { depth: 1.2, ring: 0.34, n: 20 }); brackets(G, -3.3, 1.6, 12.1, 12.72, 0, 0.35, 0.62); G.box("opPlain", -3.4, 3.4, 12.72, 13, -0.6, 0.45, white); G.box("opStone", -3.4, 3.4, 13, 13.6, -0.5, 0.3, ashlar, true);
    G.quad("opStone", [-3.4, FL, -1.2], [-1.8 - 0.2 * s, FL, -1.2], [-1.8 - 0.2 * s, 12, -1.2], [-3.4, 12, -1.2], [0, 0, -1], ashlar); G.quad("opStone", [1.4 + 0.2 * s, FL, -1.2], [3.4, FL, -1.2], [3.4, 12, -1.2], [1.4 + 0.2 * s, 12, -1.2], [0, 0, -1], ashlar); }
  for (let k = 0; k < 12; k++) P.box("opPlain", -8.7, 8.7, 2, FL - 0.155 * k, 0.3 + k * 0.34, 0.66 + k * 0.34, k % 2 ? white : soft); // the twelve steps
  pierce(N, -8.4, 8.4, 2, 12.4, -0.02, [{ c: 0, w: 2.6, f: FL, s: 8.6, back: wood }, { c: -5.45, w: 2, f: FL, s: 8.4, back: wood }, { c: 5.45, w: 2, f: FL, s: 8.4, back: wood }], { depth: 0.6, ring: 0.4, t: dim(ashlar, 0.8) });
  // the two bronze riders on their battered piers
  for (const s of SIDES) { taper(P, s * 9.65, -1.35, [[1.42, 2.25, 1.5], [1.32, 2.12, 9.9], [1.02, 1.95, 10.9], [0.98, 1.9, 12.9], [0.86, 1.8, 13.2], [0.86, 1.8, 14.2]]); P.box("opPlain", s * 9.65 - 1.05, s * 9.65 + 1.05, 14.2, 14.7, -3.3, 0.6, green, true); P.box("opPlain", s * 9.65 - 1.42, s * 9.65 + 1.42, 9.75, 9.95, -3.55, 0.9, white, true);
    const B = at(s * 9.65, 38.05, -1, 0), y = 14.7, k = 1.22; horse(B, y, green, k, 0); B.box("opPlain", -1.6, 1.7, y, y + 0.08, -0.55, 0.55, green, true);
    const R = figure(B, "opPlain", -0.05 * k, y + 1.45 * k, 0, 1.42, PI / 2, green); for (const d of SIDES) R.limb([[d * 0.12, 0.12, 0.02, 0.13], [d * 0.34, -0.12, 0.26, 0.1], [d * 0.36, -0.55, 0.12, 0.065], [d * 0.36, -0.62, 0.28, 0.045]]);
    R.limb([[0, 0.08, 0, 0.19], [0, 0.32, 0, 0.15], [0, 0.56, 0.02, 0.19], [0, 0.7, 0, 0.12], [0, 0.8, 0.01, 0.06]], 9); R.head([0, 0.94, 0.03]); R.limb([[0, 0.62, -0.12, 0.13], [0, 0.3, -0.24, 0.2], [0, -0.1, -0.42, 0.22], [0, -0.35, -0.5, 0.08]], 8, 0.2);
    if (s > 0) { R.limb([[-0.2, 0.68, 0, 0.075], [-0.4, 0.86, 0.12, 0.06], [-0.42, 1.12, 0.2, 0.045]]); R.limb([[-0.42, 1.05, 0.2, 0.03], [-0.44, 1.98, 0.3, 0.012]], 5); R.limb([[-0.52, 1.18, 0.21, 0.02], [-0.32, 1.18, 0.21, 0.02]], 4); R.limb([[0.2, 0.68, 0, 0.075], [0.3, 0.42, 0.18, 0.06], [0.14, 0.34, 0.42, 0.04]]); }
    else { R.limb([[-0.2, 0.68, 0, 0.075], [-0.36, 0.78, 0.2, 0.06], [-0.3, 1.06, 0.4, 0.045]]); R.limb([[-0.3, 0.5, 0.42, 0.014], [-0.3, 1.3, 0.42, 0.026]], 5); R.limb([[-0.42, 1.16, 0.42, 0.022], [-0.18, 1.16, 0.42, 0.022]], 4); R.limb([[0.2, 0.68, 0, 0.075], [0.3, 0.42, 0.18, 0.06], [0.14, 0.34, 0.42, 0.04]]); for (let i = 0; i < 7; i++) { const a = (i / 7) * 2 * PI; R.ball([Math.sin(a) * 0.1, 1.08, 0.02 + Math.cos(a) * 0.1], 0.028, 0.05, 0.028); } } }

  // ---- side blocks ----
  const lancets = (G, f = 8.6) => { pierce(G, -G.w, G.w, 0, 17.4, 0, [{ c: -1.55, w: 0.78, f, s: 13.7 }, { c: 0, w: 0.95, f, s: 15.6 }, { c: 1.55, w: 0.78, f, s: 13.7 }], { depth: 0.55, ring: 0.2, out: 0.1, bars: true }); G.box("opPlain", -2.4, 2.4, f - 0.3, f, 0, 0.28, white); G.box("opPlain", -G.w, G.w, 17.4, 17.75, -0.4, 0.42, white); G.box("opStone", -G.w, G.w, 17.75, 19.3, -0.5, 0.3, ashlar); G.box("opPlain", -G.w, G.w, 19.3, 19.6, -0.6, 0.42, white);
    for (const s of SIDES) { G.box("opStone", s * (G.w - 0.8) - 0.8, s * (G.w - 0.8) + 0.8, 0, 16.4, 0, 0.55, ashlar); G.quad("opPlain", [s * (G.w - 0.8) - 0.8, 16.4, 0.55], [s * (G.w - 0.8) + 0.8, 16.4, 0.55], [s * (G.w - 0.8) + 0.8, 17.4, 0], [s * (G.w - 0.8) - 0.8, 17.4, 0], [0, 0.5, 0.85], white); G.tube("opPlain", [[s * (G.w - 0.3), 17.6, 0.2, 0.26], [s * (G.w - 0.3), 17.8, 1, 0.22], [s * (G.w - 0.3), 18, 1.5, 0.17], [s * (G.w - 0.3), 17.85, 1.75, 0.09]], carved, 6); } };
  const wall = (q, p, nx, nz, w) => { const G = at(q, p, nx, nz); G.w = w; return G; };
  for (const s of SIDES) {
    lancets(wall(s * 15.6, 25.6, 0, 1, 4.6)); { const G = wall(s * 20.2, 23.2, s, 0, 2.4); pierce(G, -2.4, 2.4, 0, 17.4, 0, []); G.box("opPlain", -2.4, 2.4, 17.4, 17.75, -0.4, 0.42, white); G.box("opStone", -2.4, 2.4, 17.75, 19.6, -0.5, 0.3, ashlar); }
    F.box("opStone", Math.min(s * 9, s * 20.2), Math.max(s * 9, s * 20.2), 18.9, 19.1, 10, 25.4, ashlar);
    { const G = wall(s * 22.6, 20.8, 0, 1, 2.4); pierce(G, -2.4, 2.4, 0, 19.6, 0, []); F.box("opStone", Math.min(s * 19, s * 25), Math.max(s * 19, s * 25), 18.9, 19.1, 10, 20.6, ashlar); lancets(wall(s * 25, 15.7, s, 0, 5.1)); }
    lancets(wall(s * 25, -15.4, s, 0, 5)); F.box("opStone", Math.min(s * 9, s * 25), Math.max(s * 9, s * 25), 18.9, 19.1, -20.3, -10, ashlar); { const G = wall(s * 23.4, -20.4, 0, -1, 1.6); pierce(G, -1.6, 1.6, 0, 19.6, 0, []); }
    // wall beside the choir, with its pointed corner turret
    const G = wall(s * 21.9, -24.3, s, 0, 4); pierce(G, -4, 4, 0, 13.5, 0, [{ c: 0.6 * s, w: 1.1, f: 7, s: 9.4 }], { ring: 0.24, bars: true }); pierce(G, -4, 4, 13.5, 21.6, 0, [{ c: 0.6 * s, w: 0.8, f: 16.4, s: 18.6 }], { ring: 0.2 }); G.box("opPlain", -4, 4, 21.6, 22.2, -0.5, 0.35, white); for (const x of [-3.3, 0.6 * s - 1.7, 0.6 * s + 1.7]) G.box("opStone", x - 0.45, x + 0.45, 0, 20.4, 0, 0.5, ashlar);
    const a = s * 20.7, b = -27; F.box("opStone", a - 1.3, a + 1.3, 0, 26, b - 1.3, b + 1.3, ashlar, true); F.box("opPlain", a - 1.42, a + 1.42, 23.4, 23.65, b - 1.42, b + 1.42, white, true); for (const [nx, nz] of [[s, 0], [0, 1], [0, -1]]) at(a + nx * 1.31, b + nz * 1.31, nx, nz).box("opPlain", -0.18, 0.18, 24.3, 25.3, 0, 0.02, dark);
    taper(F, a, b, [[1.5, 1.5, 26], [1.5, 1.5, 26.35], [1.35, 1.35, 26.9], [1.05, 1.05, 28], [0.6, 0.6, 29], [0.2, 0.2, 29.4]], { key: "opPlain", t: white }); F.ball("opPlain", a, 29.7, b, 0.25, 0.4, 0.25, soft, 8, 5);
  }

  // ---- transepts ----
  for (const s of SIDES) { const G = at(s * 24.9, 0, s, 0), yA = (x) => 35.1 - 0.52 * Math.abs(x);
    for (const d of SIDES) { const H = at(s * 17, d * 9.6, 0, d); pierce(H, -8, 8, 18, 29.4, 0, []); H.box("opPlain", -8, 8, 29.4, 30.1, -0.4, 0.3, white); }
    saddle(G, 9.8, 30, 35.4, -16, -0.3);
    pierce(G, -9, 9, 0, 12.4, 0, [{ c: 0, w: 2.2, f: 3, s: 7, back: wood }, { c: -4.6, w: 0.9, f: 7.4, s: 9.2 }, { c: 4.6, w: 0.9, f: 7.4, s: 9.2 }], { ring: 0.3 }); for (const d of SIDES) G.beam("opPlain", d * 2.6, 8.4, 0, 12, 0.35, 0, 0.6, white); G.box("opPlain", -9, 9, 12.4, 12.75, -0.3, 0.3, white);
    pierce(G, -9, 9, 12.75, 18.3, 0, [-1.6, 0, 1.6, -6.2, -5, 5, 6.2].map((c) => ({ c, w: 0.85, f: 13.4, s: 16.4 })), { ring: 0.2, bars: true }); G.box("opPlain", -9, 9, 18.3, 18.75, -0.3, 0.42, white); brackets(G, -9, 9, 17.9, 18.3, 0, 0.2, 0.42);
    // three tall windows under one big arch
    pierce(G, -9, 9, 18.75, [[4.2, 29.8], [9, 24.6]], 0, [{ c: 0, w: 6.3, f: 19.2, s: 25, back: ashlar, d: 0.6 }, ...SIDES.flatMap((d) => [4.75, 5.6, 6.45].map((x) => ({ c: d * x, w: 0.6, f: 20.6, s: 22.9, back: glass, d: 0.4, ring: 0.1 })))], { n: 24, ring: 0.5, out: 0.25 });
    for (const [c, sp, w] of [[0, 26, 1.35], [-1.95, 24.5, 1.25], [1.95, 24.5, 1.25]]) { G.quad("opGlass", [c - w / 2, 19.6, -0.55], [c + w / 2, 19.6, -0.55], [c + w / 2, sp, -0.55], [c - w / 2, sp, -0.55], [0, 0, 1], glass); G.disc("opGlass", c, sp, -0.55, w / 2, glass, 16); G.band("opPlain", c, sp, w / 2, w / 2 + 0.3, -0.6, -0.3, white, 0, PI, 16); }
    for (const x of [-0.98, 0.98, -2.85, 2.85]) col(G, x, -0.3, 19.6, 24.4, 0.2, white, 10);
    for (const d of SIDES) { for (const x of [4.32, 5.17, 6.03, 6.88]) col(G, d * x, 0.02, 20.6, 22.8, 0.1, white, 6); brackets(G, Math.min(d * 4.1, d * 7.4), Math.max(d * 4.1, d * 7.4), 23.9, 24.6, 0, 0.35, 0.5); G.box("opPlain", Math.min(d * 3.9, d * 7.5), Math.max(d * 3.9, d * 7.5), 24.6, 24.95, -0.3, 0.45, white);
      G.quad("opStone", [d * 9, 24.6, 0], [d * 4.2, 24.6, 0], [d * 4.2, yA(4.2), 0], [d * 9, yA(9), 0], [0, 0, 1], ashlar, [d * 2.25, d * 1.05, 6.15, 8.2]); G.quad("opStone", [d * 4.2, 29.8, 0], [0, 29.8, 0], [0, yA(0), 0], [d * 4.2, yA(4.2), 0], [0, 0, 1], ashlar, [d * 1.05, 0, 7.45, 8.7]); G.beam("opPlain", d * 9.6, yA(9.6), 0, yA(0), 0.5, -0.8, 0.5, white); for (let i = 0; i < 13; i++) { const x = d * (0.5 + i * 0.6); G.box("opPlain", x - 0.12, x + 0.12, yA(x) - 0.45, yA(x) + 0.05, 0, 0.36, soft); }
      const f = figure(G, "opPlain", d * 4.7, 25.1, 0.25, 1.05, 0, soft); f.robed([[-0.2, 1.1, 0.22], [0.2, 1.1, 0.22]]); for (const e of SIDES) f.wing(e, e * 0.25, 0.7, 5);
      const cx = d * 9.15; G.box("opStone", cx - 1.45, cx + 1.45, 0, 31, -3.3, 0.35, ashlar, true); G.box("opPlain", cx - 1.58, cx + 1.58, 24.6, 24.95, -3.4, 0.5, white, true); G.box("opPlain", cx - 1.58, cx + 1.58, 30.7, 31, -3.4, 0.5, white, true); G.box("opPlain", cx - 0.2, cx + 0.2, 26.8, 28.9, 0.35, 0.37, dark); G.box("opPlain", cx - 0.2, cx + 0.2, 20, 22, 0.35, 0.37, dark); for (const e of SIDES) col(G, cx + e * 1.25, 0.42, 25.2, 30.2, 0.14, white, 8);
      G.quad("opPlain", [cx - 1.5, 31, 0.35], [cx + 1.5, 31, 0.35], [cx, 32.8, 0.35], [cx, 32.8, 0.35], [0, 0, 1], white); G.quad("opPlain", [cx - 1.5, 31, -3.3], [cx + 1.5, 31, -3.3], [cx, 32.8, -3.3], [cx, 32.8, -3.3], [0, 0, -1], white); for (const e of SIDES) G.beam("opPlain", cx + e * 1.75, 30.75, cx, 32.9, 0.3, -3.5, 0.6, white); }
    G.disc("opGlass", 0, 31.6, 0.03, 0.72, dark, 20); G.band("opPlain", 0, 31.6, 0.72, 1.15, 0, 0.16, white, 0, 2 * PI, 24); G.box("opPlain", -0.45, 0.45, 35.4, 36.1, -0.6, 0.4, white, true); G.lathe("opPlain", 0, -0.1, [[0.1, 36], [0.6, 36.4], [0.6, 37], [0, 37.4]], white, 14); }

  // ---- choir: rounded end, ring, chapels ----
  for (const s of SIDES) { const G = at(s * 10.2, -20, s, 0); pierce(G, -10.5, 10.5, 18, 27.4, 0, [-6, -3, 0, 3].map((c) => ({ c: c * s, w: 1, f: 24.6, s: 25.8 })), { ring: 0.2 }); G.box("opPlain", -10.5, 10.5, 27.4, 28.1, -0.4, 0.35, white); }
  saddle(F, 10.3, 28, 34.4, -30, -8); F.box("opStone", -21.8, 21.8, 21.9, 22.1, -30, -20.4, ashlar);
  const half = { a0: PI, a1: 2 * PI }; // the lathe runs from east through north to west
  F.lathe("opStone", 0, -30, [[10.2, 24], [10.2, 27.4]], ashlar, 24, half); F.lathe("opPlain", 0, -30, [[10.2, 27.4], [10.6, 27.5], [10.6, 28.1]], white, 24, { hard: true, ...half }); F.lathe("opStone", 0, -30, [[10.6, 28.1], [5, 31.7], [0.4, 34.4]], ashlar, 24, half); F.lathe("opStone", 0, -30, [[19.6, 23.4], [10.2, 25]], ashlar, 30, half); F.lathe("opStone", 0, -30, [[19.6, 0], [19.6, 22.9]], ashlar, 30, half); F.lathe("opPlain", 0, -30, [[19.6, 22.9], [20, 23], [20, 23.5], [19.6, 23.5]], white, 30, { hard: true, ...half });
  for (const s of SIDES) for (const [q, p] of [[20.3, -33], [16.2, -41.3], [9.3, -46.7]]) { const cq = s * q, a = Math.atan2(cq, p + 30); // direction out of the ring
    around(cq, p, 4.6, 10, a - 0.4 * PI, (G, w, i, wide) => {
      slab(G, wide, 0, 8.2, -0.5, 0.3, soft); G.quad("opPlain", [-wide(0.3), 8.2, 0.3], [wide(0.3), 8.2, 0.3], [w, 8.9, 0], [-w, 8.9, 0], [0, 0.5, 0.85], white); pierce(G, -w, w, 8.2, 16.4, 0, [{ c: 0, w: 1.75, f: 9.2, s: 14.2, back: ashlar }], { depth: 0.45, ring: 0.28, out: 0.1, n: 14 });
      G.quad("opGlass", [-0.5, 10, -0.42], [0.5, 10, -0.42], [0.5, 13.9, -0.42], [-0.5, 13.9, -0.42], [0, 0, 1], glass); G.disc("opGlass", 0, 13.9, -0.42, 0.5, glass, 14); G.band("opPlain", 0, 13.9, 0.5, 0.8, -0.45, -0.3, white, 0, PI, 12);
      for (const x of [-w + 0.3, w - 0.3]) col(G, x, 0.12, 9.2, 14.1, 0.13, white, 8); slab(G, wide, 16.4, 16.75, -0.5, 0.26);
      pierce(G, -w, w, 16.75, 19.6, 0, [-w * 0.66, 0, w * 0.66].map((c) => ({ c, w: 0.62, f: 17.2, s: 18.7, back: shade })), { depth: 0.35, n: 8 }); for (const x of [-w * 0.99, -w * 0.33, w * 0.33]) col(G, x, 0.05, 17.2, 18.65, 0.1, white, 6);
      slab(G, wide, 19.6, 19.8, -0.4, 0.14); brackets(G, -w, w, 19.8, 20.4, 0, 0.42, 0.75); slab(G, wide, 19.8, 20.4, -0.4, 0, shade); slab(G, wide, 20.4, 21.1, -0.6, 0.6); G.ball("opPlain", 0, 21.3, 0.2, 0.3, 0.36, 0.3, soft, 8, 5);
    }, 9);
    F.lathe("opStone", cq, p, [[5, 21.1], [0.2, 23.4]], ashlar, 20); }
  { const A = figure(F, "opPlain", 0, 34.3, -29.5, 1.75, PI, green); F.lathe("opPlain", 0, -29.5, [[0.7, 33.6], [0.5, 34.3], [0, 34.3]], green, 12, { hard: true }); A.robed([Object.assign([-0.4, 2.0, 0.1], { e: [-0.42, 1.62, 0.02] }), [0.3, 0.95, 0.25]]); A.limb([[-0.4, 1.95, 0.1, 0.025], [-0.42, 2.5, 0.14, 0.01]], 5); for (const d of SIDES) A.wing(d, d * 0.45, 0.75, 9); }

  // ---- bell tower ----
  const TQ = 0, TP = -54.7;
  for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const G = at(TQ + nx * 6.5, TP + nz * 6.5, nx, nz);
    pierce(G, -6.6, 6.6, 0, 22.6, 0.2, [{ c: 0, w: 6.2, f: 10, s: 15.6, back: ashlar, d: 0.9 }], { ring: 0.6, out: 0.25, n: 26 }); for (const [c, w, sp] of [[-1.95, 1, 14], [0, 1.1, 16.4], [1.95, 1, 14]]) { G.quad("opGlass", [c - w / 2, 11, -0.66], [c + w / 2, 11, -0.66], [c + w / 2, sp, -0.66], [c - w / 2, sp, -0.66], [0, 0, 1], glass); G.disc("opGlass", c, sp, -0.66, w / 2, glass, 14); G.band("opPlain", c, sp, w / 2, w / 2 + 0.18, -0.7, -0.5, white, 0, PI, 12); }
    G.box("opPlain", -6.8, 6.8, 22.6, 22.9, -0.4, 0.45, white); const cs = Array.from({ length: 10 }, (_, i) => -4.05 + i * 0.9); pierce(G, -6.7, 6.7, 22.9, 26.4, 0.2, cs.map((c) => ({ c, w: 0.62, f: 23.5, s: 25.3, back: shade })), { depth: 0.4, n: 8 }); for (let i = 0; i <= 10; i++) col(G, -4.5 + i * 0.9, 0.24, 23.5, 25.25, 0.1, white, 6);
    G.box("opPlain", -6.8, 6.8, 26.4, 27.3, -0.4, 0.2, shade); brackets(G, -6.8, 6.8, 26.4, 27.3, 0.2, 0.7, 0.8);
    for (const s of SIDES) { G.box("opStone", s * 5.9 - 1.6, s * 5.9 + 1.6, 0, 12.6, -0.5, 1, ashlar); ornament(G, s * 5.9 - 1.5, s * 5.9 + 1.5, 13.1, 1.0, carved); G.box("opPlain", s * 5.9 - 1.6, s * 5.9 + 1.6, 12.6, 13.6, -0.5, 1, white); G.box("opPlain", s * 5.9 - 1.75, s * 5.9 + 1.75, 13.6, 13.9, -0.5, 1.15, white); G.quad("opPlain", [s * 5.9 - 1.6, 13.9, 1], [s * 5.9 + 1.6, 13.9, 1], [s * 5.9 + 1.6, 15.4, 0.2], [s * 5.9 - 1.6, 15.4, 0.2], [0, 0.5, 0.85], white); }
    // the shaft: recessed panel with three slots, between battered corner piers
    const H = at(TQ + nx * 5.75, TP + nz * 5.75, nx, nz); pierce(H, -2.5, 2.5, 28, 60.4, -0.35, [-1.45, 0, 1.45].map((c) => ({ c, w: 0.72, f: 34, s: 58.4, back: dark })), { depth: 0.6, ring: 0.16, n: 10 });
    for (const c of [-2.15, -0.72, 0.72, 2.15]) col(H, c, -0.2, 34, 58.3, 0.24, white, 10); H.box("opPlain", -2.5, 2.5, 32.6, 34, -0.35, 0.05, white); H.quad("opPlain", [-2.5, 30.2, 0.9], [2.5, 30.2, 0.9], [2.5, 32.6, 0.05], [-2.5, 32.6, 0.05], [0, 0.35, 0.94], white);
    for (const y of [38.6, 42.4, 46.4, 50.2, 54.2]) for (const c of [-1.45, 0, 1.45]) { H.box("opPlain", c - 0.38, c + 0.38, y, y + 0.4, -0.85, -0.5, white); if (y !== 42.4 && y !== 50.2) { H.box("opPlain", c - 0.36, c + 0.36, y + 1.25, y + 1.35, -0.8, -0.6, white); for (const d of [-0.24, 0, 0.24]) H.box("opPlain", c + d - 0.035, c + d + 0.035, y + 0.4, y + 1.25, -0.74, -0.66, white); } }
    H.box("opPlain", -2.6, 2.6, 60.4, 61, -0.8, 0.3, white); pierce(H, -5.7, 5.7, 61, 67.6, 0, [{ c: 0, w: 3.7, f: 61.2, s: 64.2, back: dark, d: 1.4 }], { ring: 0.55, out: 0.22, n: 20 }); for (const s of SIDES) { H.box("opPlain", s * 3.9 - 1.95, s * 3.9 + 1.95, 63.9, 64.3, 0, 0.3, white); figure(H, "opPlain", s * 5, 64.4, 0.4, 1.25, s * 0.4, soft).robed([[-0.2, 1.1, 0.2], [0.2, 1.2, 0.2]]); }
    H.box("opPlain", -5.8, 5.8, 67.6, 68.4, -0.4, 0.05, shade); brackets(H, -5.8, 5.8, 67.6, 68.4, 0, 0.5, 0.75); H.box("opPlain", -6.4, 6.4, 68.4, 69.2, -1, 0.7, white);
  }
  for (const i of SIDES) for (const j of SIDES) { taper(F, TQ + i * 4.35, TP + j * 4.35, [[2.05, 2.05, 28], [2.05, 2.05, 30.5], [1.72, 1.72, 63.2]]); F.box("opPlain", TQ + i * 4.3 - 1.75, TQ + i * 4.3 + 1.75, 63, 63.4, TP + j * 4.3 - 1.75, TP + j * 4.3 + 1.75, white, true); F.ball("opPlain", TQ + i * 5.3, 70.2, TP + j * 5.3, 0.8, 1.1, 0.8, soft, 8, 6); }
  taper(F, TQ, TP, [[7.7, 7.7, 27.3], [7.7, 7.7, 28.1], [6.4, 6.4, 30.4]], { key: "opPlain", t: white }); taper(F, TQ, TP, [[6.4, 6.4, 69.2], [5.6, 5.6, 71.4]], { key: "opPlain", t: white });
  around(TQ, TP, 5.4, 16, 0, (G, w, i, wide) => { pierce(G, -w, w, 71.3, 75.4, 0, [-0.5, 0.5].map((c) => ({ c, w: 0.66, f: 72.6, s: 74.4, back: dark })), { depth: 0.7, n: 8 }); for (const c of [-w, 0]) col(G, c, 0.06, 72.6, 74.35, 0.12, white, 6); slab(G, wide, 75.4, 75.7, -0.6, 0.3); slab(G, wide, 75.7, 76.1, -0.8, 0.45); });
  scaled(TQ, TP, [[5.3, 76], [5.15, 78], [4.6, 80.4], [3.7, 82.6], [2.7, 84.2], [2.1, 85]], 11, 48, 40, 2); F.lathe("opPlain", TQ, TP, [[2.2, 84.9], [2.2, 85.5], [0, 85.5]], white, 20, { hard: true }); lantern(TQ, TP, 1.5, 85.5, 87.6, 10, 0.14); F.lathe("opPlain", TQ, TP, [[1.72, 87.6], [1.72, 88], [1.95, 88.1], [1.95, 88.4], [1.7, 88.5]], white, 20, { hard: true }); scaled(TQ, TP, [[1.72, 88.4], [1.5, 89.3], [1, 90.2], [0.25, 90.9]], 5, 16, 20, 2, 0.04); cross(TQ, TP, 90.9, 92.4, 0.8);

  // ---- what stops the car: the mapped outline, the portico and its steps ----
  const seg = (a, b) => W.colliders.addSeg(a[0], a[1], b[0], b[1], "b"), out = parts.map((p) => p.ring).sort((a, b) => b.length - a.length)[0];
  for (let i = 0; i < out.length; i++) seg(out[i], out[(i + 1) % out.length]);
  const box = [[-11, 31], [-11, 40.4], [-8.7, 43.8], [8.7, 43.8], [11, 40.4], [11, 31]].map((v) => sacreWorld(...v)); for (let i = 0; i + 1 < box.length; i++) seg(box[i], box[i + 1]);
}
