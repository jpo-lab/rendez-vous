// Shared parts of the Comédie-Française, the Palais-Royal and Place Colette: lettering, roofs over any outline, window frames, columns, balconies.
import * as THREE from "three";
import { facing, dim, lift, P, PI, SIDES } from "./ce-kit.js";

export const stone = [0.48, 0.41, 0.3], pale = [0.51, 0.44, 0.325], carved = [0.38, 0.325, 0.235], shade = [0.24, 0.205, 0.15], inside = [0.3, 0.25, 0.18], slate = [0.075, 0.088, 0.108], slateL = [0.105, 0.118, 0.135], black = [0.016, 0.018, 0.02], glass = [0.05, 0.058, 0.068], frameW = [0.42, 0.41, 0.37], brick = [0.3, 0.17, 0.115], gilt = [0.62, 0.41, 0.1];
export const ST = lift([0.66, 0.63, 0.55]), STP = lift([0.69, 0.66, 0.575]);

// ---------- lettering ----------
const uv = {}; const area = (id, x, y, w, h) => (uv[id] = [(x + 1) / 1024, (x + w - 1) / 1024, 1 - (y + h - 1) / 512, 1 - (y + 1) / 512]);
area("name", 0, 0, 640, 100); area("conseil", 0, 110, 512, 60); area("banA", 660, 0, 90, 500); area("banB", 760, 0, 90, 500); area("banC", 860, 0, 90, 500); area("clock", 0, 180, 128, 128); area("metro", 140, 180, 360, 60); area("press", 140, 250, 360, 60);
function atlas(g) {
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#e2ab3c"; g.font = "600 84px Georgia, 'Times New Roman', serif"; g.fillText("Comédie-Française", 320, 48, 625);
  g.fillStyle = "#4b4130"; g.font = "600 42px Georgia, 'Times New Roman', serif"; g.fillText("CONSEIL  D'ÉTAT", 256, 141, 490);
  for (const [x, s] of [[660, 1], [760, -1]]) { g.save(); g.beginPath(); g.rect(x, 0, 90, 500); g.clip(); g.fillStyle = "#c81f2b"; g.fillRect(x, 0, 90, 500); g.strokeStyle = "#efece4"; g.lineWidth = 44; g.beginPath(); g.ellipse(x + (s > 0 ? 100 : -10), 255, 74, 205, 0, 0, 7); g.stroke(); g.restore(); }
  g.fillStyle = "#c81f2b"; g.fillRect(860, 0, 90, 500); g.save(); g.translate(905, 300); g.rotate(-Math.PI / 2); g.fillStyle = "#f3f0e8"; g.font = "700 40px Arial, sans-serif"; g.textAlign = "left"; g.fillText("COMÉDIE", -170, -19, 180); g.fillText("FRANÇAISE", -170, 21, 230); g.restore(); g.textAlign = "center";
  g.fillStyle = "#e7dfc6"; g.beginPath(); g.arc(64, 244, 62, 0, 7); g.fill(); g.strokeStyle = "#b98a2c"; g.lineWidth = 8; g.stroke(); g.strokeStyle = "#22201c"; g.lineWidth = 4; for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; g.beginPath(); g.moveTo(64 + Math.cos(a) * 42, 244 + Math.sin(a) * 42); g.lineTo(64 + Math.cos(a) * 52, 244 + Math.sin(a) * 52); g.stroke(); } g.lineWidth = 6; g.beginPath(); g.moveTo(64, 200); g.lineTo(64, 244); g.lineTo(80, 270); g.stroke();
  g.fillStyle = "#20304c"; g.fillRect(140, 180, 360, 60); g.fillStyle = "#f2f2ee"; g.font = "600 24px Arial, sans-serif"; g.fillText("Palais Royal", 320, 198); g.fillText("Musée du Louvre", 320, 224); g.fillStyle = "#1d211f"; g.fillRect(140, 250, 360, 60); g.fillStyle = "#cfcabd"; g.font = "600 36px Georgia, serif"; g.fillText("PRESSE", 320, 281);
}
export function materials(M) {
  if (M.prSign) return; const src = M.scSign, m = new THREE.MeshStandardMaterial({ vertexColors: true, color: new THREE.Color(1.2, 1.2, 1.2), roughness: 0.7, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.4 });
  if (typeof document !== "undefined") { const c = document.createElement("canvas"); c.width = 1024; c.height = 512; atlas(c.getContext("2d")); m.map = new THREE.CanvasTexture(c); m.map.colorSpace = THREE.SRGBColorSpace; m.map.anisotropy = 8; }
  m.userData = { ...src.userData }; m.onBeforeCompile = src.onBeforeCompile; m.customProgramCacheKey = src.customProgramCacheKey; M.prSign = m;
  M.prSteel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.85, envMapIntensity: 1.3 });
  M.prBead = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.15, envMapIntensity: 1.6 });
}
export const sign = (F, id, x0, x1, y0, y1, z, t = [0.85, 0.85, 0.85]) => F.quad("prSign", [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1], t, uv[id]);

// ---------- outlines ----------
const areaOf = (r) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
// One side of an outline as a front: x to the viewer's right, z outwards. `first` tells whether the left end is the outline's own first point.
export function side(geo, ring, i, base, out = 1) { const p = ring[i], q = ring[(i + 1) % ring.length], s = (areaOf(ring) > 0 ? 1 : -1) * out, d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...d), K = facing(geo, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], base, s * d[1], -s * d[0]); return { ...K, h: l / 2 }; }
export function inset(ring, D) { // every side moved inwards by its own distance
  const s = areaOf(ring) > 0 ? 1 : -1, n = ring.length, L = ring.map((p, i) => { const q = ring[(i + 1) % n], d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...d), u = [d[0] / l, d[1] / l], m = [-s * u[1], s * u[0]]; return { p: [p[0] + m[0] * D[i], p[1] + m[1] * D[i]], u, m }; });
  return ring.map((p, i) => { const a = L[(i + n - 1) % n], b = L[i], c = a.u[0] * b.u[1] - a.u[1] * b.u[0]; if (Math.abs(c) < 0.05) return [p[0] + b.m[0] * D[i], p[1] + b.m[1] * D[i]]; const k = ((b.p[0] - a.p[0]) * b.u[1] - (b.p[1] - a.p[1]) * b.u[0]) / c; return [a.p[0] + a.u[0] * k, a.p[1] + a.u[1] * k]; });
}
// Roof slopes over an outline: levels [[inset, height], ...]; D = how far each side takes part (0 = party wall, stays upright). Returns the top outline.
export function slopes(geo, ring, D, levels, t, out = 1) {
  const s = (areaOf(ring) > 0 ? 1 : -1) * out, O = ring[0], F = facing(geo, O, 0, 0, 1).F, R = levels.map(([k]) => inset(ring, D.map((d) => d * k * out))), n = ring.length;
  for (let j = 0; j + 1 < levels.length; j++) for (let i = 0; i < n; i++) { const a = R[j][i], b = R[j][(i + 1) % n], c = R[j + 1][(i + 1) % n], d = R[j + 1][i], y0 = levels[j][1], y1 = levels[j + 1][1], e = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...e) || 1, m = [(s * e[1]) / l, (-s * e[0]) / l], run = D[i] * (levels[j + 1][0] - levels[j][0]), up = y1 - y0, h = Math.hypot(run, up) || 1, V = (p, y) => [p[0] - O[0], y, p[1] - O[1]], N = [(m[0] * up) / h, run / h, (m[1] * up) / h], tt = Array.isArray(t[0]) ? t[j] : t;
    const pts = [V(a, y0), V(b, y0), V(c, y1), V(d, y1)], u = [1, 2].map((k) => pts[k].map((v, z) => v - pts[0][z])), x = [u[0][1] * u[1][2] - u[0][2] * u[1][1], u[0][2] * u[1][0] - u[0][0] * u[1][2], u[0][0] * u[1][1] - u[0][1] * u[1][0]]; if (x[0] * N[0] + x[1] * N[1] + x[2] * N[2] < 0) pts.reverse(); F.quad(P, ...pts, N, tt); }
  return R[R.length - 1];
}
export function flat(geo, ring, y, t, hole = null) { const O = ring[0], F = facing(geo, O, 0, 0, 1).F, v = (r) => r.map((p) => new THREE.Vector2(p[0] - O[0], p[1] - O[1])), all = hole ? [...ring, ...hole] : ring, L = all.map((p) => [p[0] - O[0], y, p[1] - O[1]]);
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v(ring), hole ? [v(hole)] : [])) { const A = L[a], B = L[b], C = L[c], up = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]) > 0; if (up) F.quad(P, A, B, C, C, [0, 1, 0], t); else F.quad(P, A, C, B, B, [0, 1, 0], t); } }

// ---------- parts of a front ----------
export function pane(F, x0, x1, y0, y1, z, { rows = 4, t = frameW, g = glass, blind = 0, rail = 0 } = {}) { // casement window, its frame, a striped blind, a low guard rail
  F.quad("opGlass", [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1], g); const m = (x0 + x1) / 2, w = 0.045; for (const x of [x0 + w, m, x1 - w]) F.box(P, x - w, x + w, y0, y1, z, z + 0.06, t); for (let i = 0; i <= rows; i++) { const y = y0 + ((y1 - y0) * i) / rows, a = i % rows ? 0.025 : 0.05; F.box(P, x0, x1, Math.max(y0, y - a), Math.min(y1, y + a), z, z + 0.05, t); }
  if (blind) { const n = 8, y = y1 - (y1 - y0) * blind; for (let i = 0; i < n; i++) F.quad(P, [x0 + ((x1 - x0) * i) / n, y, z + 0.13], [x0 + ((x1 - x0) * (i + 1)) / n, y, z + 0.13], [x0 + ((x1 - x0) * (i + 1)) / n, y1, z + 0.13], [x0 + ((x1 - x0) * i) / n, y1, z + 0.13], [0, 0, 1], i % 2 ? [0.6, 0.58, 0.52] : [0.24, 0.245, 0.25]); }
  if (rail) for (const y of [0.25, 0.5, 0.75, 1]) F.box(P, x0 - 0.05, x1 + 0.05, y0 + rail * y - 0.02, y0 + rail * y + 0.02, z + 0.2, z + 0.24, black);
}
// Wall with rectangular openings; each { x, w, y0, y1, ...pane options }
export function panel(F, x0, x1, y0, y1, z, ops, { t = ST, depth = 0.28, key = "opStone", trim = 0.16 } = {}) {
  const xs = [...new Set([x0, x1, ...ops.flatMap((o) => [o.x - o.w / 2, o.x + o.w / 2])])].sort((a, b) => a - b), ys = [...new Set([y0, y1, ...ops.flatMap((o) => [o.y0, o.y1])])].sort((a, b) => a - b);
  for (let j = 0; j + 1 < ys.length; j++) { const my = (ys[j] + ys[j + 1]) / 2; let a = null; for (let i = 0; i + 1 < xs.length; i++) { const mx = (xs[i] + xs[i + 1]) / 2, open = ops.some((o) => Math.abs(mx - o.x) < o.w / 2 && my > o.y0 && my < o.y1); if (!open && a === null) a = xs[i]; if (a !== null && (open || i + 2 === xs.length)) { const b = open ? xs[i] : xs[i + 1]; F.quad(key, [a, ys[j], z], [b, ys[j], z], [b, ys[j + 1], z], [a, ys[j + 1], z], [0, 0, 1], t, [a / 4, b / 4, ys[j] / 4, ys[j + 1] / 4]); a = null; } } }
  for (const o of ops) { const a = o.x - o.w / 2, b = o.x + o.w / 2, r = z - depth; F.quad(P, [a, o.y0, r], [a, o.y0, z], [a, o.y1, z], [a, o.y1, r], [1, 0, 0], carved); F.quad(P, [b, o.y0, z], [b, o.y0, r], [b, o.y1, r], [b, o.y1, z], [-1, 0, 0], carved); F.quad(P, [a, o.y1, z], [b, o.y1, z], [b, o.y1, r], [a, o.y1, r], [0, -1, 0], shade); F.quad(P, [a, o.y0, z], [b, o.y0, z], [b, o.y0, r], [a, o.y0, r], [0, 1, 0], pale); pane(F, a, b, o.y0, o.y1, r, o);
    if (trim) { for (const s of [a - trim / 2, b + trim / 2]) F.box(P, s - trim / 2, s + trim / 2, o.y0, o.y1, z, z + 0.05, pale); F.box(P, a - trim, b + trim, o.y1, o.y1 + trim, z, z + 0.06, pale); } }
}
export function doric(F, x, z, y0, y1, r, { plinth = 0.55, t = stone } = {}) { // drums on a square block
  F.box(P, x - r * 1.45, x + r * 1.45, y0, y0 + plinth, z - r * 1.45, z + r * 1.45, pale, true); const a = y0 + plinth, H = y1 - a; F.lathe(P, x, z, [[r * 1.32, a], [r * 1.32, a + 0.09], [r * 1.05, a + 0.16]], pale, 16, { hard: true }); F.lathe(P, x, z, [[r, a + 0.16], [r, a + H * 0.35], [r * 0.85, y1 - 0.42]], t, 18);
  for (let k = 1; k < 5; k++) { const y = a + (H * k) / 5.2, q = r * (k < 2 ? 1.003 : 1.003 - 0.05 * (k - 1.4)); F.lathe(P, x, z, [[q, y], [q, y + 0.018]], shade, 18); }
  F.lathe(P, x, z, [[r * 0.85, y1 - 0.42], [r * 0.95, y1 - 0.4], [r * 0.95, y1 - 0.36], [r * 0.85, y1 - 0.34], [r * 0.88, y1 - 0.24], [r * 1.18, y1 - 0.13]], pale, 18); F.box(P, x - r * 1.25, x + r * 1.25, y1 - 0.13, y1, z - r * 1.25, z + r * 1.25, pale, true);
}
export function leafCap(F, x, y0, y1, w, z, d = 0.16) { // Corinthian capital of a flat pilaster
  const h = y1 - y0; F.box(P, x - w / 2, x + w / 2, y0, y1 - h * 0.14, z, z + d, carved); for (const [n, lo, o] of [[3, 0, 0.05], [4, 0.32, 0.1]]) for (let i = 0; i < n; i++) { const c = x + ((i + 0.5) / n - 0.5) * w * 1.08; F.tube(P, [[c, y0 + h * lo, z + d, 0.07], [c, y0 + h * (lo + 0.24), z + d + o * 0.6, 0.085], [c, y0 + h * (lo + 0.38), z + d + o * 1.6, 0.05]], pale, 5); }
  for (const s of SIDES) F.ball(P, x + s * w * 0.52, y1 - h * 0.24, z + d + 0.06, 0.1, 0.1, 0.09, pale, 8, 5); F.box(P, x - w * 0.62, x + w * 0.62, y1 - h * 0.14, y1, z, z + d + 0.1, pale);
}
export function pilaster(F, x, y0, y1, w, z, { flutes = 5, d = 0.16, cap = 0.8 } = {}) {
  F.box(P, x - w * 0.58, x + w * 0.58, y0, y0 + 0.3, z, z + d + 0.05, pale); F.box("opStone", x - w / 2, x + w / 2, y0 + 0.3, y1 - cap, z, z + d, STP); const lo = y0 + 0.55 + (y1 - y0) * 0.22; if (flutes) for (let i = 0; i < flutes; i++) { const c = x + ((i + 0.5) / flutes - 0.5) * w * 0.86; F.quad(P, [c - w * 0.045, lo, z + d + 0.004], [c + w * 0.045, lo, z + d + 0.004], [c + w * 0.045, y1 - cap - 0.12, z + d + 0.004], [c - w * 0.045, y1 - cap - 0.12, z + d + 0.004], [0, 0, 1], shade); }
  if (cap) leafCap(F, x, y1 - cap, y1, w, z, d);
}
export const garland = (F, x, y, z, w, t = carved) => { F.tube(P, Array.from({ length: 7 }, (_, i) => { const u = i / 6 - 0.5; return [x + u * w, y - 0.17 * (1 - 4 * u * u), z + 0.05, 0.05 + 0.035 * (1 - 4 * u * u)]; }), t, 6); for (const s of SIDES) F.ball(P, x + (s * w) / 2, y + 0.02, z + 0.05, 0.08, 0.08, 0.06, t, 6, 4); };
export const spray = (F, x, y, z, w, h, t = carved) => { for (let i = 0; i < 9; i++) { const a = PI * (0.08 + (0.84 * i) / 8), c = Math.cos(a), s = Math.sin(a); F.tube(P, [[x + c * w * 0.08, y + h * 0.1, z + 0.04, 0.045], [x + c * w * 0.3, y + s * h * 0.55, z + 0.08, 0.05], [x + c * w * 0.5, y + s * h * 0.95, z + 0.05, 0.025]], t, 5); } F.ball(P, x, y + h * 0.18, z + 0.07, 0.1, 0.1, 0.08, t, 6, 4); };
export const cornice = (F, x0, x1, y0, y1, out, { teeth = 0, t = pale, ret = 0, z = 0 } = {}) => { const h = y1 - y0; F.box(P, x0 - ret * 0.4, x1 + ret * 0.4, y0, y0 + h * 0.36, z - 0.1, z + out * 0.4, t); F.box(P, x0 - ret * 0.85, x1 + ret * 0.85, y0 + h * 0.36, y0 + h * 0.74, z - 0.1, z + out * 0.85, t); F.box(P, x0 - ret, x1 + ret, y0 + h * 0.74, y1, z - 0.3, z + out, t); if (teeth) { const n = Math.round((x1 - x0) / teeth); for (let i = 0; i < n; i++) { const c = x0 + ((x1 - x0) * (i + 0.5)) / n; F.box(P, c - teeth * 0.28, c + teeth * 0.28, y0 + h * 0.1, y0 + h * 0.36, z + out * 0.4, z + out * 0.66, t); } } };
export function ironRail(F, x0, x1, y0, h, z, bays) { // black balcony: rows of narrow lyre balusters between scrolled panels
  F.box(P, x0, x1, y0, y0 + 0.05, z - 0.03, z + 0.03, black, true); F.box(P, x0, x1, y0 + h - 0.07, y0 + h, z - 0.05, z + 0.05, black, true); const w = (x1 - x0) / bays;
  for (let b = 0; b < bays; b++) { const c = x0 + w * (b + 0.5), a = c - w / 2, m = 7, sw = Math.min(0.42, w * 0.18); for (const s of SIDES) F.tube(P, Array.from({ length: 7 }, (_, i) => { const q = i * 0.95; return [a + sw / 2 + s * Math.sin(q) * sw * 0.42 * (1 - i * 0.05), y0 + 0.12 + (h - 0.25) * (i / 6), z, 0.022]; }), black, 4, 0, false); for (const x of [a, a + sw]) F.box(P, x - 0.02, x + 0.02, y0, y0 + h, z - 0.02, z + 0.02, black, true);
    for (let i = 0; i < m; i++) { const x = a + sw + ((w - sw) * (i + 0.5)) / m, g = 0.05; for (const s of SIDES) F.box(P, x + s * g - 0.014, x + s * g + 0.014, y0 + 0.17, y0 + h - 0.2, z - 0.014, z + 0.014, black, true); for (const y of [y0 + 0.13, y0 + h - 0.18]) F.box(P, x - g - 0.014, x + g + 0.014, y, y + 0.05, z - 0.014, z + 0.014, black, true); } }
}
export function stoneRail(F, x0, x1, y0, h, z, { step = 0.3, posts = true } = {}) { // balusters between two solid ends
  F.box(P, x0, x1, y0, y0 + h * 0.18, z - 0.14, z + 0.14, pale, true); F.box(P, x0, x1, y0 + h * 0.8, y0 + h, z - 0.16, z + 0.16, pale, true); const e = posts ? 0.18 : 0; if (posts) for (const x of [x0 + 0.09, x1 - 0.09]) F.box(P, x - 0.09, x + 0.09, y0, y0 + h, z - 0.13, z + 0.13, pale, true); const n = Math.max(1, Math.round((x1 - x0 - 2 * e) / step)), a = y0 + h * 0.18, k = h * 0.62; for (let i = 0; i < n; i++) F.lathe(P, x0 + e + ((x1 - x0 - 2 * e) * (i + 0.5)) / n, z, [[0.055, a], [0.1, a + k * 0.3], [0.045, a + k * 0.75], [0.075, a + k]], pale, 6);
}
export function dormer(F, x, y, z, w, h, { round = false, d = 2, t = pale } = {}) { // stone dormer: round-headed or with a low curved head
  const r = w / 2, s = round ? h - r : h - w * 0.16, R = round ? r : (r * r + (w * 0.16) ** 2) / (2 * w * 0.16), cy = round ? y + s : y + h - R, a0 = round ? 0 : Math.acos(r / R), e = 0.2; F.box(P, x - r - e, x - r, y, y + s, z - d, z, t); F.box(P, x + r, x + r + e, y, y + s, z - d, z, t); F.band(P, x, cy, R, R + e, z - d, z, t, a0, PI - a0, round ? 12 : 6); F.band(P, x, cy, R + e, R + e + 0.1, z - 0.2, z + 0.12, t, a0, PI - a0, round ? 12 : 6);
  F.quad("opGlass", [x - r, y, z - 0.22], [x + r, y, z - 0.22], [x + r, y + s, z - 0.22], [x - r, y + s, z - 0.22], [0, 0, 1], glass); if (round) F.disc("opGlass", x, cy, z - 0.22, r, glass, 14); else F.quad("opGlass", [x - r, y + s, z - 0.22], [x + r, y + s, z - 0.22], [x + r * 0.5, y + h, z - 0.22], [x - r * 0.5, y + h, z - 0.22], [0, 0, 1], glass);
  for (const q of [x - r + 0.04, x, x + r - 0.04]) F.box(P, q - 0.035, q + 0.035, y, y + (q === x ? h : s), z - 0.22, z - 0.16, frameW); for (const v of [y + 0.04, y + s * 0.5, y + s]) F.box(P, x - r, x + r, v - 0.03, v + 0.03, z - 0.22, z - 0.16, frameW); F.box(P, x - r - e - 0.06, x + r + e + 0.06, y - 0.12, y, z - 0.5, z + 0.1, t);
}
export const chimney = (F, x, z, w, d, y0, y1) => { F.box(P, x - w / 2, x + w / 2, y0, y1, z - d / 2, z + d / 2, brick, true); for (const y of [y1 - 0.45, y1]) F.box(P, x - w / 2 - 0.08, x + w / 2 + 0.08, y - 0.14, y, z - d / 2 - 0.08, z + d / 2 + 0.08, pale, true); const n = Math.max(2, Math.round(w / 0.55)); for (let i = 0; i < n; i++) F.lathe(P, x + ((i + 0.5) / n - 0.5) * w * 0.9, z, [[0.12, y1], [0.1, y1 + 0.55]], [0.4, 0.2, 0.12], 7); };
export { P, PI, SIDES, dim, lift, facing };
