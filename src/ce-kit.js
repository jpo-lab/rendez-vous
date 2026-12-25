// Shared parts for the gardens of the Champs-Élysées: lettering, materials, frames that face a map direction, simple pavilion walls.
import * as THREE from "three";
import { frame } from "./garnier.js";
import { poolMaterial } from "./water.js";

export const PI = Math.PI, SIDES = [-1, 1], P = "opPlain", dim = (t, k) => t.map((v) => v * k);
export const white = [0.62, 0.6, 0.55], whiteD = [0.46, 0.44, 0.4], cream = [0.62, 0.54, 0.4], pale = [0.5, 0.45, 0.36], zinc = [0.2, 0.215, 0.23], copper = [0.27, 0.36, 0.31], bronze = [0.05, 0.058, 0.05], glassT = [0.05, 0.06, 0.07], frameT = [0.03, 0.035, 0.04], verdigris = [0.17, 0.27, 0.23], lead = [0.27, 0.3, 0.31], yellow = [0.62, 0.45, 0.13];
export const uvs = {}; const area = (id, x, y, w, h) => (uvs[id] = [(x + 1) / 1024, (x + w - 1) / 1024, 1 - (y + h - 1) / 512, 1 - (y + 1) / 512]);
area("panorama", 0, 0, 512, 96); area("awning", 0, 100, 1024, 100); area("pacte", 520, 0, 300, 96); area("ledoyen", 0, 210, 512, 60); area("laurent", 520, 210, 300, 60); area("rond", 0, 280, 420, 200); area("lattice", 840, 0, 96, 96); area("concorde", 430, 280, 420, 60);
function atlas(g) {
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#2c5d86"; g.fillRect(0, 0, 512, 96); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 1400; i++) { g.fillStyle = `hsl(${198 + r() * 22} ${35 + r() * 25}% ${22 + r() * 26}%)`; g.fillRect(r() * 512, r() * 96, 7, 7); }
  g.fillStyle = "#e2bd66"; g.font = "700 62px Georgia, serif"; g.fillText("PANORAMA", 256, 51, 380); for (const x of [36, 476]) { g.beginPath(); g.arc(x, 48, 13, 0, 7); g.fill(); }
  for (let i = 0; i < 32; i++) { g.fillStyle = i % 2 ? "#17181b" : "#e8e5dc"; g.fillRect(i * 32, 100, 32, 100); }
  g.fillStyle = "#33302e"; g.fillRect(520, 0, 300, 96); g.fillStyle = "#8a837b"; g.font = "700 13px Arial"; ["IL Y A UN PACTE", "VINGT FOIS SÉCULAIRE", "ENTRE LA GRANDEUR", "DE LA FRANCE", "ET LA LIBERTÉ", "DU MONDE"].forEach((t, i) => g.fillText(t, 650 + [0, 20, 22, 0, -12, 26][i], 10 + i * 15));
  g.fillStyle = "#3f7391"; g.fillRect(0, 210, 512, 60); g.fillStyle = "#d9b354"; g.font = "700 40px Georgia, serif"; g.fillText("LEDOYEN", 256, 242); g.fillStyle = "#d9c49c"; g.fillRect(520, 210, 300, 60); g.fillStyle = "#77602f"; g.font = "600 44px Georgia, serif"; g.fillText("LAURENT", 670, 242);
  g.fillStyle = "#efeeea"; g.fillRect(0, 280, 420, 200); g.fillStyle = "#c8302a"; g.fillRect(0, 440, 420, 40); g.fillStyle = "#fff"; g.font = "600 28px Georgia, serif"; g.fillText("Théâtre du Rond-Point", 210, 461);
  g.fillStyle = "#1a2023"; g.fillRect(840, 0, 96, 96); g.strokeStyle = "#a7b0b0"; g.lineWidth = 6; for (let i = -96; i <= 96; i += 24) { g.beginPath(); g.moveTo(840 + i, 0); g.lineTo(936 + i, 96); g.moveTo(936 - i, 0); g.lineTo(840 - i, 96); g.stroke(); } g.clearRect(936, 0, 88, 97); g.clearRect(820, 0, 20, 97);
}
export function materials(M) {
  if (M.ceSign) return; const share = (m, id) => { m.userData = { ...M[id].userData }; m.onBeforeCompile = M[id].onBeforeCompile; m.customProgramCacheKey = M[id].customProgramCacheKey; return m; };
  let map = null; if (typeof document !== "undefined") { const c = document.createElement("canvas"); c.width = 1024; c.height = 512; atlas(c.getContext("2d")); map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; }
  M.ceSign = share(new THREE.MeshStandardMaterial({ vertexColors: true, color: new THREE.Color(1.25, 1.25, 1.25), map, roughness: 0.75, metalness: 0, side: THREE.DoubleSide }), "scSign");
  M.ceCrystal = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x8f989c, roughness: 0.15, metalness: 0.2, emissive: new THREE.Color(1, 0.94, 0.84), emissiveIntensity: 0.85 });
  M.cePool = poolMaterial(); M.cePool.polygonOffset = false;
}
// The stone texture is darker than plain paint: tints for "opStone" are lifted by this.
export const lift = (t, k = 1.65) => t.map((v) => v * k);
export const KEYS = { opPlain: "mrPlain", opStone: "teStone", opGlass: "scGlass", opSign: "ceSign" };
// Front towards the map direction (fx, fz): x runs to the viewer's right, z outwards, y up from `base`.
export function facing(geo, o, base, fx, fz) {
  const l = Math.hypot(fx, fz); fx /= l; fz /= l; const site = { O: o, EX: [fz, -fx], EZ: [fx, fz], keys: KEYS };
  return { F: frame(geo, base, uvs, 0, 0, 0, 1, site), at: (x, z, nx, nz) => frame(geo, base, uvs, x, z, nx, nz, site), local: (p) => [(p[0] - o[0]) * fz - (p[1] - o[1]) * fx, (p[0] - o[0]) * fx + (p[1] - o[1]) * fz], w: (x, z) => [o[0] + fz * x + fx * z, o[1] - fx * x + fz * z] };
}
const areaOf = (r) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
// Every side of an outline as its own front: cb(F, half length, index, ends)
export function sides(geo, ring, base, cb) { const s = areaOf(ring) > 0 ? 1 : -1; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...d); if (l < 0.05) return; cb(facing(geo, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], base, s * d[1], -s * d[0]).F, l / 2, i, [p, q]); }); }
export function lid(geo, ring, y, t, key = P) { // flat top; y in metres above sea level
  const o = ring[0], F = facing(geo, o, 0, 0, 1).F, L = ring.map((p) => [p[0] - o[0], p[1] - o[1]]); for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(L.map((p) => new THREE.Vector2(...p)), [])) { const A = [L[a][0], y, L[a][1]], B = [L[b][0], y, L[b][1]], C = [L[c][0], y, L[c][1]], up = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]) > 0; if (up) F.quad(key, A, B, C, C, [0, 1, 0], t); else F.quad(key, A, C, B, B, [0, 1, 0], t); }
}
export const fence = (W, ring) => ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; W.colliders.addSeg(p[0], p[1], q[0], q[1], "b"); });
// A plain pavilion: walls with rows of windows, a cornice, a flat top. rows: [[y0, y1, width], ...]; skip: sides left bare
export function pavilion(geo, W, ring, base, h, { step = 3, rows = [], t = white, trim = white, bare = [], solid = true, top = zinc, y0 = -0.6, cornice = 0.35, key = P } = {}) {
  sides(geo, ring, base, (F, hw, i) => { const n = Math.max(0, Math.floor((hw * 2 - 0.6) / step)), holes = [];
    if (!bare.includes(i)) for (let k = 0; k < n; k++) for (const [a, b, w] of rows) { const c = (k - (n - 1) / 2) * step; holes.push([c - w / 2, c + w / 2, a, b]); }
    F.wall(key, -hw, hw, y0, h, 0, holes, t, 0.22); for (const [a, b, c, d] of holes) { F.box(P, a - 0.14, b + 0.14, d, d + 0.16, 0, 0.09, trim); F.box(P, a - 0.14, b + 0.14, c - 0.12, c, 0, 0.12, trim); for (const x of [a - 0.07, b + 0.07]) F.box(P, x - 0.07, x + 0.07, c, d, 0, 0.06, trim); }
    if (cornice) { F.box(P, -hw - cornice, hw + cornice, h - 0.3, h, -0.1, cornice, trim, true); F.box(P, -hw, hw, h - 0.62, h - 0.3, 0, 0.1, trim); } });
  lid(geo, ring, base + h + 0.01, top); if (solid) fence(W, ring);
}
export function gable(F, x0, x1, y, rise, z0, z1, t = white, roof = zinc) { // pediment on the front, pitched roof behind it
  const m = (x0 + x1) / 2; F.quad(P, [x0, y, z1 - 0.12], [x1, y, z1 - 0.12], [m, y + rise, z1 - 0.12], [m, y + rise, z1 - 0.12], [0, 0, 1], dim(t, 0.86));
  F.beam(P, x0 - 0.25, y, m, y + rise + 0.1, 0.26, z1 - 0.2, z1 + 0.25, t); F.beam(P, m, y + rise + 0.1, x1 + 0.25, y, 0.26, z1 - 0.2, z1 + 0.25, t); F.box(P, x0 - 0.3, x1 + 0.3, y - 0.22, y, z1 - 0.3, z1 + 0.28, t);
  const l = Math.hypot(m - x0, rise); for (const s of SIDES) { const e = s < 0 ? x0 - 0.25 : x1 + 0.25; F.quad(P, [e, y + 0.24, z1 + 0.2], [m, y + rise + 0.36, z1 + 0.2], [m, y + rise + 0.36, z0], [e, y + 0.24, z0], [(s * rise) / l, (m - x0) / l, 0], roof); }
}
