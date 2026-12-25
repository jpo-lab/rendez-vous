// Shared parts of the places in Rue Saint-Roch and Rue de la Sourdière: materials, the sheet with their signs, lit rooms one looks into.
import * as THREE from "three";
import { frame } from "./garnier.js";

const hex = new Map();
export const rgb = (h) => { let c = hex.get(h); if (!c) hex.set(h, (c = new THREE.Color(h).toArray())); return c; };
export const dim = (t, k) => t.map((v) => v * k), P = "opPlain", SIDES = [-1, 1], PI = Math.PI;

// ---------- one sheet, 1024 x 1024: letters and labels (alpha), and a white corner for plain colour ----------
const S = 1024, UV = {}; const area = (id, x, y, w, h) => (UV[id] = [(x + 1) / S, (x + w - 1) / S, 1 - (y + h - 1) / S, 1 - (y + 1) / S]);
area("white", 1010, 1010, 14, 14); area("logo", 0, 0, 400, 250); area("n19", 410, 0, 120, 90); area("n6", 540, 0, 90, 90); area("n20", 640, 0, 90, 90); area("tora", 0, 260, 400, 130); area("menu", 410, 100, 200, 100); area("board", 620, 100, 150, 220); area("paper", 780, 100, 110, 160); area("sake", 0, 400, 640, 100); area("ebis", 900, 0, 120, 290); area("ebisWall", 410, 210, 200, 150); area("awning", 780, 270, 110, 50); area("floor", 0, 510, 256, 256);
area("cordo", 270, 510, 750, 80); area("lettres", 270, 600, 750, 80); area("wine", 270, 690, 640, 90); area("hatch", 270, 790, 200, 200); area("lattice", 480, 790, 200, 220); area("rosette", 690, 790, 200, 200); area("star", 0, 780, 256, 128); area("hotel", 0, 912, 48, 110); area("n8", 60, 914, 90, 90); area("grille", 900, 790, 100, 200);
function paint(g) {
  g.textAlign = "center"; g.textBaseline = "middle"; const text = (s, x, y, font, c, w) => { g.fillStyle = c; g.font = font; g.fillText(s, x, y, w); }, serif = "Georgia, 'Times New Roman', serif", sans = "'Helvetica Neue', Arial, sans-serif", ja = "'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic', sans-serif";
  g.fillStyle = "#fff"; g.fillRect(1006, 1006, 18, 18);
  for (const [x, w, s] of [[410, 120, "19"], [540, 90, "6"]]) { g.fillStyle = "#1f3a78"; g.fillRect(x, 0, w, 90); g.strokeStyle = "#e8ecec"; g.lineWidth = 5; g.strokeRect(x + 5, 5, w - 10, 80); text(s, x + w / 2, 49, "700 62px " + serif, "#f1f3ee", w - 20); }
  text("20", 685, 46, "700 74px " + serif, "#ecdcae", 86);
  g.fillStyle = "#1f3a78"; g.fillRect(60, 914, 90, 90); text("8", 105, 963, "700 66px " + serif, "#f1f3ee");
  // Stand Tora's blade sign: hand-drawn white letters, small katakana spelling "stand tora" [the small signs are only partly readable in the photos]
  g.fillStyle = "#0c0d10"; g.fillRect(0, 260, 400, 130); g.save(); g.lineJoin = "round"; g.lineWidth = 3; g.strokeStyle = "#f4f4f0"; g.font = "700 58px 'Chalkboard SE', 'Marker Felt', 'Comic Sans MS', sans-serif"; g.fillStyle = "#f4f4f0"; for (const [s, x, w] of [["Stand", 112, 160], ["TORA", 282, 160]]) { g.fillText(s, x, 304, w); g.strokeText(s, x, 304, w); } g.restore(); g.font = "700 25px " + ja; g.fillStyle = "#f4f4f0"; [..."スタンドトラ"].forEach((c, i) => g.fillText(c, [48, 96, 144, 192, 292, 344][i], 360));
  g.fillStyle = "#ddd3b4"; g.fillRect(410, 100, 200, 100); g.fillStyle = "#6b6350"; for (let c = 0; c < 4; c++) for (let i = 0; i < 9; i++) if ((c * 5 + i * 3) % 7) g.fillRect(422 + c * 46, 114 + i * 9, 18 + ((c * 7 + i * 11) % 17), 2);
  g.fillStyle = "#17181b"; g.fillRect(620, 100, 150, 220); g.fillStyle = "#c9c6bb"; for (let i = 0; i < 13; i++) g.fillRect(634, 116 + i * 15, 40 + ((i * 37) % 62), 3); g.fillStyle = "#efeee6"; g.fillRect(780, 100, 110, 160); g.fillStyle = "#77736a"; for (let i = 0; i < 12; i++) g.fillRect(790, 112 + i * 11, 40 + ((i * 29) % 48), 2);
  // ten sake labels, plain paper with one brush stroke each: no brand is copied
  for (let i = 0; i < 10; i++) { const x = i * 64, c = ["#efe9da", "#e8e2d2", "#d9b8a0", "#f2efe6", "#e4dcc4"][i % 5]; g.fillStyle = c; g.fillRect(x, 400, 64, 100); g.fillStyle = ["#20201f", "#7e2320", "#20201f", "#1d3154", "#20201f"][i % 5]; for (let k = 0; k < 3; k++) g.fillRect(x + 18 + ((i * 7 + k * 5) % 9), 416 + k * 21, 26 - ((i + k) % 3) * 6, 9); g.fillRect(x + 10, 486, 44, 3); }
  for (let i = 0; i < 10; i++) { const x = 270 + i * 64; g.fillStyle = ["#e9e2cc", "#d8cba4", "#efece2", "#23211f", "#e2d6b4"][i % 5]; g.fillRect(x, 690, 64, 90); g.fillStyle = i % 5 === 3 ? "#cdb36c" : "#4a2f24"; g.fillRect(x + 14, 708, 36, 5); g.fillRect(x + 20, 724, 24, 16); g.fillRect(x + 12, 756, 40, 3); }
  // EBIS: dark cloth banner with its name and a red lobster
  g.fillStyle = "#2c2d31"; g.fillRect(900, 0, 120, 290); g.fillStyle = "#d8d5cc"; g.fillRect(930, 28, 58, 116); g.font = "600 32px " + ja; g.fillStyle = "#26262a"; [..."えびす"].forEach((c, i) => g.fillText(c, 959, 50 + i * 36)); text("EBIS", 960, 168, "600 27px " + sans, "#e6e3da", 84); const crab = (x, y, k, c) => { g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = g.strokeStyle = c; g.beginPath(); g.ellipse(0, 0, 8, 17, 0.25, 0, 7); g.fill(); g.lineWidth = 4; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 5, -10); g.quadraticCurveTo(s * 20, -18, s * 15, -30); g.stroke(); g.beginPath(); g.ellipse(s * 14, -34, 6, 11, s * 0.4, 0, 7); g.fill(); for (let i = 0; i < 3; i++) { g.lineWidth = 2; g.beginPath(); g.moveTo(s * 6, i * 7 - 5); g.lineTo(s * 17, i * 7 - 1); g.stroke(); } } for (const a of [-7, 0, 7]) { g.beginPath(); g.ellipse(a - 4, 21, 4, 8, a * 0.05, 0, 7); g.fill(); } g.restore(); };
  crab(960, 236, 1, "#d8452a"); crab(510, 262, 1.15, "#a33322"); text("EBIS", 510, 326, "800 50px " + serif, "#3a2c26", 170); g.font = "600 34px " + ja; g.fillStyle = "#d4d2cb"; g.fillText("えびす", 835, 296);
  // number 19's floor: small white tiles set in black ones
  g.fillStyle = "#15130f"; g.fillRect(0, 510, 256, 256); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.save(); g.translate(16 + i * 32, 526 + j * 32); g.rotate(((i + j) % 2 ? 1 : -1) * 0.785); g.fillStyle = "#cfc5ac"; g.fillRect(-8, -2.6, 16, 5.2); g.restore(); }
  g.save(); g.beginPath(); g.rect(270, 510, 750, 80); g.clip(); g.shadowColor = "#2a1509"; g.shadowOffsetX = 2; g.shadowOffsetY = 3; g.textAlign = "left"; text("LA CORDONNERIE", 276, 552, "700 60px " + serif, "#ecdcae", 440); text("Chez Yvette et Claude", 736, 556, "italic 600 40px " + serif, "#ecdcae", 270); g.restore(); g.textAlign = "center"; text("Les Lettres de Saint-Roch", 645, 640, "italic 600 58px 'Snell Roundhand', 'Brush Script MT', " + serif, "#c9a45c", 700);
  // folding iron grille
  g.strokeStyle = "#6d4c44"; g.lineWidth = 7; for (let k = 0; k <= 5; k++) { const x = 273 + k * 38.8; g.beginPath(); g.moveTo(x, 790); g.lineTo(x, 990); g.stroke(); } g.lineWidth = 4; for (let k = 0; k < 5; k++) for (let j = 0; j < 3; j++) { const x = 273 + k * 38.8, y = 790 + j * 66.7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 38.8, y + 66.7); g.moveTo(x + 38.8, y); g.lineTo(x, y + 66.7); g.stroke(); }
  // fish-scale lattice behind the glass of number 8
  g.save(); g.beginPath(); g.rect(480, 790, 200, 220); g.clip(); g.fillStyle = "#1b1512"; g.fillRect(480, 790, 200, 220); g.strokeStyle = "#d9d7cf"; g.lineWidth = 6; for (let j = 0; j < 9; j++) for (let i = -1; i < 7; i++) { g.beginPath(); g.arc(480 + i * 36 + (j % 2) * 18, 790 + j * 27, 18, 0, PI); g.stroke(); } g.restore();
  // carved rosette in the panels of the carriage door
  { g.save(); g.translate(790, 890); g.fillStyle = "#3b332c"; g.fillRect(-100, -100, 200, 200); g.strokeStyle = "#a79a8a"; g.fillStyle = "#a79a8a"; g.lineWidth = 10; g.strokeRect(-92, -92, 184, 184); g.beginPath(); g.arc(0, 0, 80, 0, 7); g.stroke(); for (let i = 0; i < 8; i++) { g.save(); g.rotate((i * PI) / 4); g.beginPath(); g.ellipse(0, -46, 15, 26, 0, 0, 7); g.fill(); g.restore(); } g.beginPath(); g.arc(0, 0, 20, 0, 7); g.fill(); for (const x of [-1, 1]) for (const y of [-1, 1]) { g.beginPath(); g.arc(x * 74, y * 74, 13, 0, 7); g.fill(); } g.restore(); }
  // window guard: a star flower between two scrolls
  { g.save(); g.beginPath(); g.rect(0, 780, 256, 128); g.clip(); g.strokeStyle = g.fillStyle = "#17181a"; g.lineWidth = 7; g.fillRect(0, 780, 256, 8); g.fillRect(0, 898, 256, 8); g.fillRect(0, 796, 256, 4); for (const x of [3, 253]) { g.beginPath(); g.moveTo(x, 780); g.lineTo(x, 908); g.stroke(); } for (const c of [64, 192]) { for (let i = 0; i < 8; i++) { const a = (i * PI) / 4; g.beginPath(); g.moveTo(c, 849); g.lineTo(c + Math.cos(a) * (i % 2 ? 66 : 60), 849 + Math.sin(a) * (i % 2 ? 66 : 50)); g.lineWidth = i % 2 ? 4 : 7; g.stroke(); g.beginPath(); g.ellipse(c + Math.cos(a) * 24, 849 + Math.sin(a) * 24, 13, 5, a, 0, 7); g.fill(); } g.beginPath(); g.arc(c, 849, 9, 0, 7); g.fill(); } g.lineWidth = 6; g.beginPath(); g.ellipse(128, 849, 15, 46, 0, 0, 7); g.stroke(); g.restore(); }
  g.fillStyle = "#8e1f2a"; g.fillRect(0, 912, 48, 110); [..."HOTEL"].forEach((c, i) => text(c, 24, 924 + i * 21, "700 20px " + serif, "#f1e6d4", 40));
  g.strokeStyle = "#101113"; g.lineWidth = 9; for (let x = 905; x < 1000; x += 18) { g.beginPath(); g.moveTo(x, 790); g.lineTo(x, 990); g.stroke(); } for (const y of [794, 890, 986]) { g.beginPath(); g.moveTo(900, y); g.lineTo(1000, y); g.stroke(); }
}

export function eggMaterials(M) {
  if (M.eggSign) return; let map = null;
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d"); paint(g); map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    g.fillStyle = "#efe6cf"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = '400 62px Didot, "Bodoni 72", Georgia, serif'; g.fillText("19 Saint Roch", 200, 125, 390); UV.logoShape = 1.6; // plain lettering
  }
  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, color: new THREE.Color(1.25, 1.25, 1.25), metalness: 0, side: THREE.DoubleSide, ...o });
  M.eggPlain = std({ roughness: 0.78 }); M.eggSign = std({ map, roughness: 0.6, alphaTest: 0.4, emissive: new THREE.Color(0.16, 0.155, 0.14), emissiveMap: map });
  M.eggPaint = std({ roughness: 0.34, metalness: 0.1, envMapIntensity: 0.6 }); // car paint, steel
  M.eggGlass = std({ roughness: 0.05, metalness: 0, envMapIntensity: 1.5, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.FrontSide }); // a real pane before a modelled room
  // Rooms carry their own light, worked out once for every corner: no lamp of the game has to reach them. Squared, so that dark corners keep fine steps.
  M.eggLit = new THREE.MeshBasicMaterial({ vertexColors: true, map, alphaTest: 0.4, side: THREE.DoubleSide });
  M.eggLit.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", "diffuseColor.rgb *= vColor.rgb * vColor.rgb * 4.06;"); }; M.eggLit.customProgramCacheKey = () => "eggLit";
}
export const uvOf = (id) => UV[id];

// A drawing frame at point O: x to the viewer's right, z towards the viewer (n), y up from `base`. g: one block of the city, g(material).
export function eggFrame(g, O, n, base) {
  const F = frame((x, z, k) => g(k), base, {}, 0, 0, 0, 1, { O, EX: [n[1], -n[0]], EZ: n, keys: { opPlain: "eggPlain", opGlass: "eggGlass", opPaint: "eggPaint" } });
  F.sign = (id, x0, x1, y0, y1, z, t = [0.8, 0.8, 0.8], key = "eggSign") => F.quad(key, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1], t, UV[id]);
  F.signOn = (id, a, b, c, d, N, t = [0.8, 0.8, 0.8], key = "eggSign") => F.quad(key, a, b, c, d, N, t, UV[id]);
  const box0 = F.box, quad0 = F.quad; F.box = (key, ...a) => box0(key, ...a); void quad0;
  // plaster and dressed stone of the street fronts (src/front-materials.js): mode 3 = plaster, colour in the vertices
  F.wall = (a, b, c, d, N, t, tb = t) => { const X = [a[0], b[0], c[0], d[0]], Y = [a[1], b[1], c[1], d[1]], u = 416; F.quad("frStone", a, b, c, d, N, t, [u + Math.min(...X), u + Math.max(...X), 8 + Math.min(...Y), 8 + Math.max(...Y)], tb); };
  // a raised block between a lower and an upper line of points, with its edges
  F.block = (lo, hi, z, z0, t) => { const E = (p, q, s) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; F.quad(P, [p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z], [p[0], p[1], z], [(s * dy) / l, (-s * dx) / l, 0], dim(t, s * -dx > 0 ? 0.9 : 0.55)); };
    for (let i = 0; i + 1 < lo.length; i++) { F.wall([...lo[i], z], [...lo[i + 1], z], [...hi[i + 1], z], [...hi[i], z], [0, 0, 1], t); E(lo[i], lo[i + 1], 1); E(hi[i], hi[i + 1], -1); } E(lo[0], hi[0], -1); E(lo[lo.length - 1], hi[hi.length - 1], 1); };
  return F;
}

// A room with its own lamps. lamps: { p: [x, y, z], c: colour times strength }. Every corner is lit once, here.
export function litRoom(g, F, lamps, amb) {
  const G = g("eggLit"), W = UV.white, wu = [(W[0] + W[1]) / 2, (W[0] + W[1]) / 2, (W[2] + W[3]) / 2, (W[2] + W[3]) / 2], K = 2.5;
  const light = (p, n) => { const o = [0, 1, 2].map((i) => amb[i] * (0.75 + 0.25 * n[1])); for (const { p: q, c, r = 0.25 } of lamps) { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], s = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, k = (0.12 + 0.88 * Math.max(0, (d[0] * n[0] + d[1] * n[1] + d[2] * n[2]) / Math.sqrt(s || 1))) / (s + r); for (let i = 0; i < 3; i++) o[i] += c[i] * k; } return o; };
  const vert = (p, n, u, v, t, raw) => { const e = raw ? [1, 1, 1] : light(p, n), q = F.L(...p), s = (i) => Math.min(1.27, Math.sqrt((t[i] * e[i]) / K)); return G.v(q[0], q[1], q[2], 0, 1, 0, u, v, s(0), s(1), s(2)); };
  const R = { light };
  R.quad = (a, b, c, d, n, t, { nu = 1, nv = 1, id = null, rep = 0, raw = false } = {}) => { const U = id ? UV[id] : wu, at = (i, j) => { const u = i / nu, v = j / nv; return [0, 1, 2].map((k) => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v); };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const f = (x, y) => (rep ? [U[0] + (U[1] - U[0]) * (x - i), U[2] + (U[3] - U[2]) * (y - j)] : [U[0] + ((U[1] - U[0]) * x) / nu, U[2] + ((U[3] - U[2]) * y) / nv]), I = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([x, y]) => vert(at(x, y), n, ...f(x, y), t, raw)); G.tri(I[0], I[1], I[2]); G.tri(I[0], I[2], I[3]); } };
  R.box = (x0, x1, y0, y1, z0, z1, t, { cell = 9, raw = false } = {}) => { const c = (l) => Math.max(1, Math.ceil(l / cell)), X = c(x1 - x0), Y = c(y1 - y0), Z = c(z1 - z0), o = (nu, nv) => ({ nu, nv, raw });
    R.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], t, o(X, Y)); R.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], t, o(Z, Y)); R.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], t, o(Z, Y)); R.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], t, o(X, Z)); if (y0 > 1.2) R.quad([x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0], [0, -1, 0], t, o(X, Z)); };
  R.lathe = (x, z, prof, t, n = 7, { raw = false, id = null, label = null } = {}) => { const col = (i) => (Array.isArray(t[0]) ? t[i] : t); for (let i = 0; i + 1 < prof.length; i++) { const row = [prof[i], prof[i + 1]].map(([r, y]) => Array.from({ length: n + 1 }, (_, j) => { const a = (j / n) * 2 * PI, c = Math.cos(a), s = Math.sin(a); return vert([x + r * c, y, z + r * s], [c, 0.1, s], wu[0], wu[2], col(i), raw); })); for (let j = 0; j < n; j++) { G.tri(row[0][j], row[0][j + 1], row[1][j + 1]); G.tri(row[0][j], row[1][j + 1], row[1][j]); } } void id; void label; };
  // the inside of the box: floor, back, sides, ceiling, cut fine so that the lamps show on them
  R.shell = (x0, x1, y0, y1, z0, z1, { floor, back, left, right, ceil, cell = 0.55, tile = 0 }) => { const c = (l) => Math.max(1, Math.round(l / cell)), X = c(x1 - x0), Y = c(y1 - y0), Z = c(z1 - z0);
    if (tile) { const nu = Math.round((x1 - x0) / tile), nv = Math.round((z1 - z0) / tile); R.quad([x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0], [0, 1, 0], floor, { nu, nv, id: "floor", rep: 1 }); } else R.quad([x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0], [0, 1, 0], floor, { nu: X, nv: Z });
    R.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, 1], back, { nu: X, nv: Y }); R.quad([x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [1, 0, 0], left, { nu: Z, nv: Y }); R.quad([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [-1, 0, 0], right, { nu: Z, nv: Y }); R.quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, -1, 0], ceil, { nu: X, nv: Z }); };
  R.bulb = (x, y, z, r, c = [2.4, 1.75, 0.95]) => R.lathe(x, z, [[0.004, y - r], [r * 0.75, y - r * 0.72], [r, y - r * 0.1], [r * 0.85, y + r * 0.5], [r * 0.35, y + r]], c, 9, { raw: true });
  R.wire = (x, y0, y1, z, t = [0.02, 0.02, 0.02]) => R.box(x - 0.006, x + 0.006, y0, y1, z - 0.006, z + 0.006, t);
  R.stool = (x, z, y, h, seat, leg) => { R.lathe(x, z, [[0.17, y + h - 0.05], [0.18, y + h], [0.01, y + h + 0.01]], seat, 8); for (const a of [0.8, 2.37, 3.94, 5.5]) { const c = Math.cos(a), s = Math.sin(a); R.quad([x + c * 0.18 - 0.012, y, z + s * 0.18], [x + c * 0.18 + 0.012, y, z + s * 0.18], [x + c * 0.12 + 0.012, y + h - 0.05, z + s * 0.12], [x + c * 0.12 - 0.012, y + h - 0.05, z + s * 0.12], [0, 0, 1], leg); R.quad([x + c * 0.18, y, z + s * 0.18 - 0.012], [x + c * 0.18, y, z + s * 0.18 + 0.012], [x + c * 0.12, y + h - 0.05, z + s * 0.12 + 0.012], [x + c * 0.12, y + h - 0.05, z + s * 0.12 - 0.012], [1, 0, 0], leg); } R.box(x - 0.15, x + 0.15, y + 0.28, y + 0.3, z - 0.01, z + 0.01, leg); };
  R.bottle = (x, z, y, h, t, label = -1, r = h * 0.14, sheet = "sake") => { R.lathe(x, z, [[r, y], [r, y + h * 0.58], [r * 0.38, y + h * 0.74], [r * 0.36, y + h * 0.97], [0.005, y + h]], [t, t, t, dim(t, 0.6)], 7); if (label >= 0) { const U = UV[sheet], w = (U[1] - U[0]) / 10, id = "_" + sheet + label; UV[id] ??= [U[0] + w * label, U[0] + w * (label + 1), U[2], U[3]]; R.quad([x - r * 0.85, y + h * 0.13, z + r * 1.02], [x + r * 0.85, y + h * 0.13, z + r * 1.02], [x + r * 0.85, y + h * 0.52, z + r * 1.02], [x - r * 0.85, y + h * 0.52, z + r * 1.02], [0, 0, 1], [0.85, 0.85, 0.8], { id }); } };
  // a member of staff, no face to be seen: trousers, shirt, arms, head. yaw 0 looks at the street
  R.person = (x, z, y, { shirt = [0.75, 0.72, 0.64], legs = [0.03, 0.03, 0.035], apron = null, h = 1.72, bend = 0, yaw = 0 } = {}) => { const k = h / 1.75, c = Math.cos(yaw), s = Math.sin(yaw), at = (a, b) => [x + a * c + b * s, z - a * s + b * c]; for (const q of SIDES) { const [a, b] = at(q * 0.09, 0); R.lathe(a, b, [[0.075, y], [0.085, y + 0.45 * k], [0.1, y + 0.88 * k]], legs, 6); const [e, f] = at(q * 0.22, 0.02 + bend), [e2, f2] = at(q * 0.17, 0.3); R.lathe(e, f, [[0.05, y + 1.05 * k], [0.055, y + 1.25 * k], [0.06, y + 1.42 * k]], shirt, 6); R.box(Math.min(e, e2) - 0.035, Math.max(e, e2) + 0.035, y + 1.04 * k, y + 1.12 * k, Math.min(f, f2), Math.max(f, f2), shirt); }
    const [a, b] = at(0, bend * 0.5), [hx, hz] = at(0, bend + 0.02); R.lathe(a, b, [[0.14, y + 0.85 * k], [0.15, y + 1.1 * k], [0.19, y + 1.36 * k], [0.1, y + 1.47 * k], [0.05, y + 1.53 * k]], shirt, 9); if (apron) R.lathe(a, b + 0.01, [[0.17, y + 0.4 * k], [0.16, y + 1 * k]], apron, 9); R.lathe(hx, hz, [[0.045, y + 1.5 * k], [0.085, y + 1.58 * k], [0.095, y + 1.66 * k]], [0.42, 0.27, 0.19], 8); R.lathe(hx, hz - 0.012, [[0.098, y + 1.65 * k], [0.09, y + 1.72 * k], [0.01, y + 1.765 * k]], [0.03, 0.022, 0.016], 8); };
  return R;
}
