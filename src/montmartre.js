// Saint-Pierre de Montmartre and the houses of Place du Tertre. Evidence for every front: references/sacre-coeur.md.
import * as THREE from "three";
import { terrain } from "./data.js";
import { frame } from "./garnier.js";
import { pierce, col, brackets, taper, saddle } from "./sacre-coeur.js";

const PI = Math.PI, SIDES = [-1, 1];
const stone = [1, 0.97, 0.9], trim = [0.5, 0.45, 0.36], plain = [0.47, 0.42, 0.33], sooty = [0.2, 0.185, 0.16], tileT = [0.95, 0.95, 0.95], dark = [0.02, 0.02, 0.022], iron = [0.03, 0.032, 0.03], bronze = [0.09, 0.085, 0.07], glass = [0.03, 0.032, 0.036], leadT = [0.3, 0.32, 0.34];

// ---------- lettering ----------
const SIGNS = [ // id, text, letters, ground, font, height of the letters in the 96 px strip
  ["cadetW", "AU CADET DE GASCOGNE", "#a3231d", "#e9e6de", "700 62px Futura, 'Gill Sans', sans-serif"], ["cadetV", "Au Cadet de Gascogne", "#f3ead6", "#9c1c1a", "italic 600 54px Georgia, serif"],
  ["mereW", "La Mère Catherine", "#efe3c8", "#7d1a1c", "italic 600 58px 'Snell Roundhand', Georgia, serif"], ["mereV", "La Mère Catherine", "#f3ead6", "#8a1a1a", "italic 600 58px 'Snell Roundhand', Georgia, serif"],
  ["boheme", "La Bohème", "#e2b95c", "#96181a", "italic 700 66px 'Snell Roundhand', Georgia, serif"], ["eugeneW", "RESTAURANT  CHEZ EUGÈNE", "#a8241f", "#e9e6de", "700 60px Futura, 'Gill Sans', sans-serif"],
  ["eugeneV", "CHEZ EUGÈNE     CRÊPES   GLACES", "#f4efe4", "#b3201c", "600 50px 'Gill Sans', sans-serif"], ["comptoir", "AU PETIT COMPTOIR", "#eceae2", "#16202a", "600 60px Georgia, serif"],
  ["crem", "LA CRÉMAILLÈRE 1900", "#e8d9a0", "#123c2c", "600 58px Georgia, serif"], ["clairon", "AU CLAIRON DES CHASSEURS", "#efe6cc", "#16305c", "600 54px 'Gill Sans', sans-serif"],
  ["carette", "CARETTE", "#e9dcc0", "#2b3a34", "600 60px Georgia, serif"], ["galerie", "GALERIE MONTMARTRE", "#e9e6dc", "#26292c", "600 54px 'Gill Sans', sans-serif"],
  ["sabot", "LE SABOT ROUGE", "#f3ead6", "#8f1d1b", "600 58px Georgia, serif"], ["tertre", "PLACE DU TERTRE", "#f2f4f2", "#12453a", "600 58px 'Gill Sans', sans-serif"], ["norvins", "RUE NORVINS", "#f2f4f2", "#12453a", "600 62px 'Gill Sans', sans-serif"],
];
const uvs = {}; SIGNS.forEach(([id], i) => { const x = i % 2, y = i >> 1; uvs[id] = [(x * 1024 + 2) / 2048, (x * 1024 + 1022) / 2048, 1 - ((y + 1) * 96 - 2) / 1024, 1 - (y * 96 + 2) / 1024]; });
function canvas(w, h, draw) { if (typeof document === "undefined") return null; const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function materials(M) {
  if (M.mtTile) return; const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, color: new THREE.Color(1.25, 1.25, 1.25), metalness: 0, ...o });
  const share = (m, id) => { m.userData = { ...M[id].userData }; m.onBeforeCompile = M[id].onBeforeCompile; m.customProgramCacheKey = M[id].customProgramCacheKey; return m; };
  const tiles = canvas(256, 256, (g) => { g.fillStyle = "#6a5142"; g.fillRect(0, 0, 256, 256); for (let r = 0; r < 8; r++) for (let c = -1; c < 9; c++) { const x = c * 32 + (r % 2) * 16, y = r * 32, h = (r * 37 + ((c + 8) % 8) * 53 + r * c * 11) % 23; g.fillStyle = `rgb(${92 + h * 2},${68 + h * 1.4},${52 + h})`; g.fillRect(x + 1, y + 1, 30, 30); g.fillStyle = "rgba(20,12,8,.55)"; g.fillRect(x, y + 27, 32, 5); g.fillRect(x, y, 1.5, 32); } });
  if (tiles) tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping;
  const render = canvas(512, 512, (g) => { g.fillStyle = "#efede8"; g.fillRect(0, 0, 512, 512); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 260; i++) { const x = r() * 512, y = r() * 512, w = 20 + r() * 90, d = r() < 0.6; for (const a of [-512, 0, 512]) for (const b of [-512, 0, 512]) { const q = g.createRadialGradient(x + a, y + b, 0, x + a, y + b, w); q.addColorStop(0, d ? "rgba(150,140,120,.05)" : "rgba(255,255,255,.07)"); q.addColorStop(1, "rgba(200,195,185,0)"); g.fillStyle = q; g.fillRect(x + a - w, y + b - w, 2 * w, 2 * w); } } for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? "rgba(120,112,96,.07)" : "rgba(255,255,255,.09)"; g.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2); } });
  if (render) render.wrapS = render.wrapT = THREE.RepeatWrapping; M.mtRender = share(std({ map: render, roughness: 0.93 }), "scStone");
  M.mtTile = share(std({ map: tiles, roughness: 0.9, side: THREE.DoubleSide }), "scTile"); M.mtSign = share(std({ map: canvas(2048, 1024, (g) => SIGNS.forEach(([, text, ink, bg, font], i) => { const x = (i % 2) * 1024, y = (i >> 1) * 96; g.fillStyle = bg; g.fillRect(x, y, 1024, 96); g.font = font; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = ink; g.fillText(text, x + 512, y + 51, 980); })), roughness: 0.75 }), "scSign");
  M.mtStone = share(M.stone.clone(), "scStone"); M.mtStone.color.setRGB(2.55, 2.75, 2.7); // honey-coloured limestone
}

// ---------- Saint-Pierre ----------
const E = [0.9977, 0.0672], PO = [2326.15, -1189.7];
export function buildSaintPierre(geo, W, parts) {
  materials(W.mats); const base = 129.0, site = { O: PO, EX: E, EZ: [-E[1], E[0]], keys: { opStone: "mtStone", opPlain: "scPlain", opGlass: "scGlass", opSign: "mtSign" } };
  const at = (u, v, nx = 0, nz = 1) => frame(geo, base, uvs, u, v, nx, nz, site), F = at(0, 0), opt = { t: stone, rt: trim, inner: plain };
  const tiled = (Q, a, b, c, d, n, w, h) => Q.quad("mtTile", a, b, c, d, n, tileT, [0, w / 1.6, 0, h / 1.6]);
  const roof = (Q, hw, ye, yr, z0, z1, x = 0) => { const l = Math.hypot(hw, yr - ye); for (const s of SIDES) tiled(Q, [x + s * (hw + 0.3), ye - (0.3 * (yr - ye)) / hw, z1], [x + s * (hw + 0.3), ye - (0.3 * (yr - ye)) / hw, z0], [x, yr, z0], [x, yr, z1], [(s * (yr - ye)) / l, hw / l, 0], z1 - z0, l); };
  // nave, aisles, crossing arms
  const N = at(0, 0, -1, 0); // facing the square; x runs to the south, z towards the square
  roof(N, 5.4, 14.2, 18, -38.7, -0.15);
  for (const s of SIDES) { const G = at(19.4, s * 5.4, 0, s); G.box("opStone", -19.4, 19.4, 9, 13.8, -0.5, 0, stone); G.box("opPlain", -19.4, 19.4, 13.8, 14.2, -0.5, 0.25, trim);
    const A = at(16, s * 9.6, 0, s); A.box("opStone", -16, 16, -3, 7.4, -0.5, 0, stone); A.box("opPlain", -16, 16, 7.4, 7.7, -0.5, 0.2, trim); tiled(A, [-16, 7.6, 0.3], [16, 7.6, 0.3], [16, 10.4, -4.3], [-16, 10.4, -4.3], [0, 0.85, 0.5], 32, 5.2);
    const T = at(35.8, s * 11.6, 0, s); pierce(T, -4, 4, -3, 10.2, 0, [{ c: 0, w: 1.3, f: 3.6, s: 7 }], { ...opt, ring: 0.3, bars: true }); T.quad("opStone", [-4, 10.2, 0], [4, 10.2, 0], [0, 13.2, 0], [0, 13.2, 0], [0, 0, 1], stone); roof(T, 4.05, 10.2, 13.3, -6.4, 0.2); for (const d of SIDES) { T.box("opStone", d * 4 - 0.02, d * 4 + 0.02, -3, 10.2, -6.4, 0, stone); T.box("opStone", d * 3.5 - 0.5, d * 3.5 + 0.5, -3, 8.6, 0, 0.7, stone); T.quad("opPlain", [d * 3.5 - 0.5, 8.6, 0.7], [d * 3.5 + 0.5, 8.6, 0.7], [d * 3.5 + 0.5, 9.4, 0], [d * 3.5 - 0.5, 9.4, 0], [0, 0.6, 0.8], trim); } }
  { const G = at(38.75, 0, 1, 0); G.box("opStone", -5.4, 5.4, 8, 14.2, -0.4, 0, stone); G.quad("opStone", [-5.4, 14.2, 0], [5.4, 14.2, 0], [0, 18, 0], [0, 18, 0], [0, 0, 1], stone, [-1.35, 1.35, 3.5, 4.5]); for (const s of SIDES) { G.beam("opPlain", s * 5.7, 14, 0, 18, 0.25, -0.5, 0.2, trim); G.box("opPlain", s * 0.85 - 0.11, s * 0.85 + 0.11, 14.9, 15.8, 0, 0.02, dark); } }
  // west front of 1775
  const ledge = (x0, x1, y0, y1, out, z = 0) => { N.box("opPlain", x0, x1, y0, y0 + (y1 - y0) * 0.45, z - 0.3, z + out * 0.45, trim); N.box("opPlain", x0, x1, y0 + (y1 - y0) * 0.45, y1, z - 0.3, z + out, trim); };
  N.wall("opStone", -5.4, 5.4, -1, 12.9, 0, [[-1, 1, 0.3, 4.6], [-1, 1, 7.9, 12]], stone, 0.6); N.box("opStone", -5.35, 5.35, -1, 13.6, -1.3, -1, plain, true); // solid behind, so no daylight leaks through
  N.box("opPlain", -1, 1, 0.3, 4.6, -0.62, -0.5, [0.08, 0.055, 0.04]); for (const x of [-0.5, 0.5]) for (const [a, b] of [[0.6, 2.2], [2.5, 4.3]]) N.box("opPlain", x - 0.36, x + 0.36, a, b, -0.5, -0.46, [0.1, 0.07, 0.05]);
  for (let i = 1; i < 6; i++) N.box("opPlain", -1 + i * 0.333 - 0.015, -1 + i * 0.333 + 0.015, 7.9, 12, -0.56, -0.52, iron); for (let i = 1; i < 15; i++) N.box("opPlain", -1, 1, 7.9 + i * 0.267 - 0.015, 7.9 + i * 0.267 + 0.015, -0.56, -0.52, iron);
  for (const [x0, x1, y0, y1] of [[-1.32, -1.03, 7.5, 12.55], [1.03, 1.32, 7.5, 12.55], [-1.03, 1.03, 12.1, 12.55], [-1.42, 1.42, 7.45, 7.75], [-1.3, -1.05, 0.2, 4.95], [1.05, 1.3, 0.2, 4.95], [-1.05, 1.05, 4.68, 4.95]]) N.box("opPlain", x0, x1, y0, y1, 0, 0.14, trim);
  for (const s of SIDES) { for (const [y0, y1] of [[1.2, 6], [8, 12.2]]) { N.box("opStone", s * 3.0 - 0.72, s * 3.0 + 0.72, y0, y1, 0, 0.07, stone); } N.tube("opPlain", [[s * 1.55, 5.35, 0.42, 0.2], [s * 1.55, 4.9, 0.3, 0.16], [s * 1.55, 4.3, 0.14, 0.12], [s * 1.55, 4.05, 0.1, 0.07]], trim, 8); }
  N.box("opPlain", -2.2, 2.2, 5.45, 6.2, 0, 0.62, trim); N.box("opPlain", -2.35, 2.35, 6.2, 6.36, 0, 0.75, trim); N.box("opPlain", -0.95, 0.95, 5.66, 6, 0.62, 0.68, plain); for (const s of SIDES) N.box("opPlain", s * 1.55 - 0.17, s * 1.55 + 0.17, 5.66, 6, 0.62, 0.68, plain);
  ledge(-4, 4, 6.65, 7.35, 0.42); ledge(-5.5, 5.5, 12.9, 13.75, 0.6);
  N.quad("opPlain", [-5.4, 13.75, 0.05], [5.4, 13.75, 0.05], [0, 16, 0.05], [0, 16, 0.05], [0, 0, 1], plain); for (const s of SIDES) N.beam("opPlain", s * 6, 13.55, 0, 16.15, 0.42, -0.4, 0.65, trim);
  N.disc("opPlain", 0, 14.72, 0.1, 0.46, [0.16, 0.22, 0.22], 24); N.band("opPlain", 0, 14.72, 0.46, 0.74, 0.02, 0.2, trim, 0, 2 * PI, 28); for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; N.box("opPlain", 0.37 * Math.cos(a) - 0.02, 0.37 * Math.cos(a) + 0.02, 14.72 + 0.37 * Math.sin(a) - 0.035, 14.72 + 0.37 * Math.sin(a) + 0.035, 0.1, 0.115, [0.55, 0.45, 0.22]); } N.tube("opPlain", [[0, 14.72, 0.13, 0.018], [0.2, 14.84, 0.13, 0.012]], [0.55, 0.45, 0.22], 4); N.tube("opPlain", [[0, 14.72, 0.13, 0.014], [0.27, 14.98, 0.13, 0.008]], [0.55, 0.45, 0.22], 4);
  N.quad("opPlain", [-5.9, 13.7, -0.3], [5.9, 13.7, -0.3], [0, 18.6, -0.3], [0, 18.6, -0.3], [0, 0, 1], [0.44, 0.4, 0.32]); for (const s of SIDES) N.beam("opPlain", s * 6, 13.6, 0, 18.6, 0.14, -0.6, -0.2, [0.3, 0.26, 0.2]); N.box("opPlain", -0.03, 0.03, 18.6, 20, -0.35, -0.29, iron, true); N.box("opPlain", -0.45, 0.45, 19.45, 19.51, -0.35, -0.29, iron, true);
  for (const s of SIDES) { taper(N, s * 4.5, 0.35, [[0.62, 0.95, -1], [0.62, 0.95, 1.1], [0.5, 0.8, 1.3], [0.46, 0.55, 12]], { t: stone }); N.box("opPlain", s * 4.5 - 0.62, s * 4.5 + 0.62, 12, 12.5, -0.3, 1.05, trim);
    const a = s * 5, b = s * 9.7, c = s * 6.95, lo = Math.min(a, b), hi = Math.max(a, b); N.wall("opStone", lo, hi, -1, 7.4, -0.1, [[c - 0.72, c + 0.72, 0.2, 3.6], [c - 0.72, c + 0.72, 4.5, 5.6]], stone, 0.45);
    N.box("opPlain", c - 0.72, c + 0.72, 0.2, 3.6, -0.6, -0.42, s > 0 ? bronze : [0.03, 0.026, 0.022]); if (s > 0) for (const x of [-0.36, 0.36]) for (let k = 0; k < 4; k++) { N.box("opPlain", c + x - 0.31, c + x + 0.31, 0.34 + k * 0.8, 1.04 + k * 0.8, -0.42, -0.39, [0.12, 0.11, 0.09]); N.ball("opPlain", c + x - 0.1, 0.66 + k * 0.8, -0.38, 0.1, 0.24, 0.05, bronze, 6, 4); N.ball("opPlain", c + x + 0.12, 0.62 + k * 0.8, -0.38, 0.08, 0.2, 0.05, bronze, 6, 4); }
    for (const [x0, x1, y0, y1] of [[c - 0.98, c - 0.74, 0.1, 3.85], [c + 0.74, c + 0.98, 0.1, 3.85], [c - 0.74, c + 0.74, 3.62, 3.85], [c - 0.98, c + 0.98, 4.2, 4.45], [c - 0.98, c - 0.74, 4.45, 5.9], [c + 0.74, c + 0.98, 4.45, 5.9], [c - 0.74, c + 0.74, 5.65, 5.9]]) N.box("opPlain", x0, x1, y0, y1, -0.1, 0.02, trim);
    ledge(lo, hi, 6.75, 7.4, 0.35, -0.1); N.quad("opStone", [a, 7.4, -0.1], [b, 7.4, -0.1], [b, 7.7, -0.1], [a, 10.2, -0.1], [0, 0, 1], stone, [a / 4, b / 4, 1.85, 2.4]); N.beam("opPlain", s * 9.9, 7.65, a, 10.25, 0.22, -0.5, 0.2, leadT);
    taper(N, s * 9.65, 0.2, [[0.62, 0.75, -1], [0.62, 0.75, 0.9], [0.52, 0.6, 1.1], [0.5, 0.45, 6.9]], { t: stone }); N.box("opPlain", s * 9.65 - 0.68, s * 9.65 + 0.68, 6.9, 7.5, -0.4, 0.85, trim); }
  for (let k = 0; k < 2; k++) N.box("opPlain", -2.4 - k * 0.2, 2.4 + k * 0.2, -1, 0.3 - k * 0.15, 0, 0.9 + k * 0.4, plain);
  // choir and its rounded end, on lower ground
  for (const s of SIDES) { const G = at(42.4, s * 5.4, 0, s); G.box("opStone", -3.7, 3.7, -5, 9.9, -0.5, 0, stone); G.box("opPlain", -3.7, 3.7, 10.2, 10.45, -0.5, 0.45, trim); G.box("opStone", -3.7, 3.7, 9.9, 10.2, -0.5, 0, stone); for (let i = 0; i < 7; i++) G.box("opPlain", -3.3 + i * 1.1 - 0.13, -3.3 + i * 1.1 + 0.13, 9.85, 10.2, 0, 0.36, trim); }
  { const G = at(46, 0, 1, 0); roof(G, 5.45, 10.4, 14, -7.4, 0); }
  for (let i = 0; i < 5; i++) { const a = (i - 2) * (PI / 5), w = 5.4 * Math.tan(PI / 10), G = at(46 + 5.4 * Math.cos(a), 5.4 * Math.sin(a), Math.cos(a), Math.sin(a)), win = i !== 0 && i !== 4;
    pierce(G, -w, w, -5, 10.2, 0, win ? [{ c: 0, w: 1.45, f: 2.2, s: 6.9 }] : [], { ...opt, depth: 0.7, ring: 0.34, out: 0.12, bars: true, n: 16 }); if (win) { G.band("opPlain", 0, 6.9, 1.2, 1.38, 0, 0.16, trim, 0, PI, 18); for (const s of SIDES) col(G, s * 0.96, 0.05, 2.4, 6.9, 0.1, trim, 8); G.quad("opPlain", [-0.73, 1.9, 0.06], [0.73, 1.9, 0.06], [0.73, 2.2, 0], [-0.73, 2.2, 0], [0, 0.4, 0.9], trim); }
    G.box("opPlain", -w, w, 10.2, 10.45, -0.6, 0.5, trim); for (const x of [-w * 0.8, -w * 0.27, w * 0.27, w * 0.8]) G.box("opPlain", x - 0.14, x + 0.14, 9.82, 10.2, 0, 0.38, trim); // carved brackets
    const h = Math.hypot(5.9, 3.6), wo = 5.95 * Math.tan(PI / 10); tiled(G, [-wo, 10.35, 0.55], [wo, 10.35, 0.55], [0, 14, -5.4], [0, 14, -5.4], [0, 0.85, 0.52], wo * 2, h); }
  for (let i = 0; i < 4; i++) { const a = (i - 1.5) * (PI / 5), r = 5.55, G = at(46 + r * Math.cos(a), r * Math.sin(a), Math.cos(a), Math.sin(a)); for (let k = 0; k < 6; k++) G.box("opPlain", -0.5, 0.5, -5 + (k ? 3.4 + k * 1.5 : 0), -0.2 + k * 1.6, -0.6, 1.75 - k * 0.27, k % 3 === 1 ? sooty : k % 2 ? [0.36, 0.33, 0.27] : plain); }
  F.lathe("opPlain", 46, 0, [[0.55, 13.75], [0.2, 14.1], [0.1, 14.7], [0, 14.7]], leadT, 12);
  // low chapels either side
  { const G = at(41.6, 7.4, 0, 1); G.box("opStone", -3, 3.1, -5, 6.9, -2.2, 2, stone); tiled(G, [-3, 6.9, 2.2], [3.1, 6.9, 2.2], [3.1, 8.2, -2.2], [-3, 8.2, -2.2], [0, 0.95, 0.3], 6, 4.4); }
  for (const [u, v, r, h] of [[44.7, 7.6, 2.3, 6.6], [45.4, -7, 2.3, 6]]) { F.lathe("opStone", u, v, [[r, -5], [r, h - 0.3]], stone, 20); F.lathe("opPlain", u, v, [[r, h - 0.3], [r + 0.3, h - 0.2], [r + 0.3, h]], trim, 20, { hard: true }); F.lathe("opPlain", u, v, [[r + 0.3, h], [0.1, h + 1.1]], leadT, 20); for (let i = 0; i < 9; i++) { const a = (i / 9) * PI - PI / 2, c = Math.cos(a), q = Math.sin(a); F.box("opPlain", u + (r + 0.12) * c - 0.1, u + (r + 0.12) * c + 0.1, h - 0.55, h - 0.25, v + (r + 0.12) * q - 0.1, v + (r + 0.12) * q + 0.1, trim); } }
  { const G = at(28.3, -15.2); G.box("opStone", -4.7, 4.7, -2, 4, -5.2, 5.2, stone, true); for (const [nx, nz, a, b] of [[1, 0, 4.7, 5.2], [-1, 0, 4.7, 5.2], [0, 1, 5.2, 4.7], [0, -1, 5.2, 4.7]]) { const Q = at(28.3 + nx * a, -15.2 + nz * a, nx, nz); tiled(Q, [-b - 0.3, 3.9, 0.3], [b + 0.3, 3.9, 0.3], [0, 7.8, -a], [0, 7.8, -a], [0, a, 3.9].map((t) => t / Math.hypot(a, 3.9)), b * 2, Math.hypot(a, 3.9)); } }
  // bell tower
  const tu = 41.25, tv = -6.75, h = 2.8;
  for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const G = at(tu + nx * h, tv + nz * h, nx, nz);
    pierce(G, -h - 0.15, h + 0.15, -5, 14.6, 0.15, [-0.8, 0.8].map((c) => ({ c, w: 0.75, f: 11.6, s: 12.9, back: dark })), { ...opt, ring: 0.18, n: 10 }); G.box("opPlain", -h - 0.25, h + 0.25, 14.6, 14.85, -0.3, 0.3, trim); G.quad("opPlain", [-h - 0.25, 14.85, 0.3], [h + 0.25, 14.85, 0.3], [h, 15.3, 0], [-h, 15.3, 0], [0, 0.6, 0.8], trim);
    pierce(G, -h, h, 14.85, 22.2, 0, [-1.05, 1.05].map((c) => ({ c, w: 0.95, f: 15.6, s: 19.6, back: null })), { ...opt, depth: 0.75, ring: 0.3, out: 0.1, n: 14 }); for (const c of [-1.05, 1.05]) { G.band("opPlain", c, 19.6, 0.94, 1.05, 0, 0.17, trim, 0, PI, 16); for (const s of SIDES) col(G, c + s * 0.72, 0.04, 15.5, 19.6, 0.1, trim, 8); }
    G.box("opPlain", -h - 0.06, h + 0.06, 19.55, 19.75, -0.1, 0.1, trim); G.box("opPlain", -h, h, 15.2, 15.5, -0.75, 0.08, trim); for (let i = 0; i < 7; i++) { const x = -2.4 + i * 0.8; G.box("opPlain", x - 0.13, x + 0.13, 21.75, 22.2, 0, 0.42, trim); } col(G, h - 0.02, -0.02, 15.4, 21.7, 0.13, trim, 8);
    const e = h + 0.62, m = h - 0.35; tiled(G, [-e, 22.2, e - h], [e, 22.2, e - h], [m, 23.4, m - h], [-m, 23.4, m - h], [0, 0.8, 0.6], e * 2, 1.6); tiled(G, [-m, 23.4, m - h], [m, 23.4, m - h], [0, 26.6, -h], [0, 26.6, -h], [0, 0.6, 0.8], m * 2, 4); G.quad("opPlain", [-e, 22.2, e - h], [e, 22.2, e - h], [h, 22.2, -0.5], [-h, 22.2, -0.5], [0, -1, 0], plain); G.tube("opPlain", [[m, 23.4, m - h, 0.05], [0, 26.6, -h, 0.05]], leadT, 5, 0, false); }
  F.box("opPlain", tu - 2, tu + 2, 15, 15.2, tv - 2, tv + 2, plain); F.box("opPlain", tu - 2.2, tu + 2.2, 21.9, 22.1, tv - 2.2, tv + 2.2, dark, true); F.ball("opPlain", tu, 26.75, tv, 0.2, 0.3, 0.2, leadT, 8, 5); F.box("opPlain", tu - 0.03, tu + 0.03, 26.8, 28.6, tv - 0.03, tv + 0.03, iron, true); F.box("opPlain", tu - 0.02, tu + 0.02, 27.9, 27.96, tv - 0.45, tv + 0.45, iron, true);
  for (const p of parts) for (let i = 0; i < p.ring.length; i++) { const a = p.ring[i], b = p.ring[(i + 1) % p.ring.length]; W.colliders.addSeg(a[0], a[1], b[0], b[1], "b"); }
}

// ---------- Place du Tertre ----------
// Each front: the mapped wall a -> b, eaves and ridge above the pavement, depth of the roof slope, floors, windows per floor.
const cream = [0.62, 0.6, 0.545], white = [0.66, 0.65, 0.61], beige = [0.47, 0.43, 0.35], grey = [0.4, 0.375, 0.33], brick = [0.33, 0.13, 0.08], red = [0.36, 0.035, 0.03], green = [0.03, 0.13, 0.09], blue = [0.03, 0.075, 0.2], night = [0.02, 0.03, 0.045], shut = [0.62, 0.62, 0.59], slate = [0.09, 0.1, 0.12];
const FRONTS = [
  { w: [2252.6, -1196.3, 2246, -1200], e: 12.9, r: 13.9, d: 3, fl: 3, n: 3, t: white, rail: 1, shop: { t: night, sign: "comptoir" } },
  { w: [2246, -1200, 2242.2, -1202.9], e: 12.6, r: 13.5, d: 3, fl: 3, n: 2, t: white, rail: 1, shop: { t: white, arch: 1 } },
  { w: [2259.3, -1194.33, 2252.6, -1196.3], e: 7.7, r: 9.4, d: 3.4, fl: 1, n: 3, t: white, shut, gable: 1, wall: "mereW", shop: { t: red, aw: red, sign: "mereV" } },
  { w: [2265.2, -1192.6, 2259.3, -1194.33], e: 7.6, r: 9.6, d: 3.4, fl: 1, n: 2, t: white, shut, dorm: 1, shop: { t: red, aw: red } },
  { w: [2275.8, -1189.7, 2265.2, -1192.6], e: 8.2, r: 10, d: 3.4, fl: 1, n: 3, t: cream, dorm: 2, wall: "cadetW", shop: { t: red, aw: red, sign: "cadetV" } },
  { w: [2282.4, -1187.7, 2275.8, -1189.7], e: 12.7, r: 15.3, d: 1.1, fl: 3, n: 2, t: white, brick: 1, mans: 1, rail: 1, shop: { t: red, aw: red, sign: "boheme" }, plate: "norvins" },
  { w: [2285.1, -1189.2, 2282.4, -1187.7], e: 12.7, r: 15.3, d: 1.1, fl: 3, n: 1, t: white, bay: 1, mans: 1, rail: 1, shop: { t: red, aw: red } },
  { w: [2287.4, -1195.6, 2285.1, -1189.2], e: 12.7, r: 15.3, d: 1.1, fl: 3, n: 2, t: white, brick: 1, mans: 1, rail: 1, shop: { t: red, aw: red } },
  { w: [2271.9, -1147, 2280.1, -1176.3], e: 10.6, r: 12.6, d: 4.6, fl: 2, n: 9, t: beige, shut, chim: 3, band: 1, shop: { t: blue, len: 9, awn: 1, sign: "clairon" }, plate: "tertre" },
  { w: [2280.1, -1176.3, 2284.8, -1174.7], e: 9.9, r: 11.7, d: 2.4, fl: 2, n: 2, t: beige, shut, band: 1, shop: { t: blue, bulbs: 1 } },
  { w: [2286.4, -1178.7, 2298.1, -1173.6], e: 8, r: 11.4, d: 5, fl: 1, n: 4, t: beige, shut, shop: { t: blue, bulbs: 1 } },
  { w: [2298.4, -1173.2, 2292.8, -1148.2], e: 10.8, r: 12.2, d: 3.4, fl: 2, n: 8, t: cream, chim: 2 },
  { w: [2261.5, -1147.8, 2271.9, -1145.7], e: 11.9, r: 16, d: 5.6, fl: 3, n: 4, t: white, shut, dorm: 3, chim: 2, shop: { t: green, sign: "carette" } },
  { w: [2241.4, -1152, 2261.5, -1147.8], e: 9.9, r: 12.4, d: 4.5, fl: 2, n: 7, t: white, shut, dorm: 3, chim: 3, shop: { t: night, len: 7, sign: "galerie" } },
  { w: [2239.2, -1144.4, 2241.4, -1152], e: 10.8, r: 12.4, d: 4, fl: 2, n: 2, t: white, shut },
  { w: [2240.4, -1136.4, 2242.5, -1143.6], e: 9.7, r: 10.4, d: 4, fl: 2, n: 2, t: white },
  { w: [2237.7, -1158.3, 2234.3, -1145], e: 5.2, r: 8.6, d: 4.6, fl: 0, n: 0, t: cream, dorm: 3, shop: { t: [0.34, 0.33, 0.3] } },
  { w: [2239.8, -1168.3, 2237.7, -1158.3], e: 12.6, r: 15.2, d: 1.2, fl: 3, n: 4, t: grey, mans: 2, rail: 1, shop: { t: red, aw: red, sign: "sabot" } },
  { w: [2241.3, -1174.6, 2239.8, -1168.3], e: 8.4, r: 9.6, d: 3.4, fl: 2, n: 2, low: 1, t: cream, shut: 1, wall: "crem", shop: { t: green, aw: green, sign: "crem" } },
  { w: [2243.5, -1184.8, 2241.3, -1174.6], e: 8.7, r: 10, d: 3.6, fl: 2, n: 4, low: 1, flowers: 1, t: white, wall: "eugeneW", chim: 1, shop: { t: red, aw: red, sign: "eugeneV" } },
  { w: [2245.7, -1190.5, 2243.5, -1184.8], e: 7.6, r: 8.9, d: 2.8, fl: 1, n: 2, t: white, shut, chim: 1, shop: { t: green }, plate: "tertre" },
  { w: [2240.5, -1192.8, 2245.7, -1190.5], e: 8, r: 8.9, d: 2.8, fl: 1, n: 1, t: white, plate: "norvins" },
];
const near = (p, x, z) => Math.hypot(p[0] - x, p[1] - z) < 0.35, C0 = [2262, -1172];
const edgeOf = (a, b) => FRONTS.filter(({ w }) => { // fronts lying on the mapped wall a -> b
  const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, d = (x, z) => [((x - a[0]) * dx + (z - a[1]) * dz) / l, ((x - a[0]) * dz - (z - a[1]) * dx) / l];
  return [[w[0], w[1]], [w[2], w[3]]].every(([x, z]) => { const [s, t] = d(x, z); return s > -0.4 && s < l + 0.4 && Math.abs(t) < 0.35; }) && l < 32; });
// The mapped houses that this file draws. Called for every building of the city, so far ones leave at once.
export function tertreBlock(outer) { return Math.hypot(outer[0][0] - C0[0], outer[0][1] - C0[1]) < 60 && outer.some((a, i) => edgeOf(a, outer[(i + 1) % outer.length]).length > 0); }
export const pierreHouse = (o) => o.some((q) => near(q, 2309.6, -1182)) && o.some((q) => near(q, 2308.1, -1157.8)); // white house right of Saint-Pierre
function annexe(F, h, e, north, south) { // the side on Rue du Mont-Cenis: a foot of rough stone and five arched windows with small panes (b0094137, dd5702d0)
  const st = [0.78, 0.7, 0.56], lead = [0.16, 0.16, 0.15], sill = [0.62, 0.6, 0.56], K = 8, r = 0.55; F.quad("scStone", [-h, north - 0.5, 0.04], [h, south - 0.5, 0.04], [h, south + 2.1, 0.04], [-h, north + 1.5, 0.04], [0, 0, 1], st, [0, h / 2, 0, 0.6]);
  for (const c of [-8.8, -4.4, 0, 4.4, 8.8]) { const y0 = e - 3.3, y1 = e - 1.65, P = (k, q) => [c + q * Math.cos((k / K) * Math.PI), y1 + q * Math.sin((k / K) * Math.PI)]; F.box("opPlain", c - r - 0.2, c + r + 0.2, y0 - 0.12, y0, 0, 0.14, sill);
    for (const [q, z, t, key] of [[r + 0.1, 0.012, sill, "opPlain"], [r, 0.02, glass, "opGlass"]]) { F.quad(key, [c - q, y0, z], [c + q, y0, z], [c + q, y1, z], [c - q, y1, z], [0, 0, 1], t); for (let k = 0; k < K; k += 2) { const a = P(k, q), b = P(k + 1, q), d = P(k + 2, q); F.quad(key, [c, y1, z], [...a, z], [...b, z], [...d, z], [0, 0, 1], t); } }
    for (const x of [-0.28, 0, 0.28]) F.box("opPlain", c + x - 0.012, c + x + 0.012, y0, y1 + Math.sqrt(r * r - x * x), 0.02, 0.035, lead); for (let y = y0 + 0.33; y < y1 + 0.3; y += 0.33) F.box("opPlain", c - r, c + r, y - 0.012, y + 0.012, 0.02, 0.035, lead); }
}
export const pierreRailing = (x, z) => x > 2300 && x < 2327 && z > -1206 && z < -1182; // low iron railing before the church, photo t2
export const tertreSquare = (x, z) => x > 2236 && x < 2290 && z > -1195 && z < -1145;

export function buildTertre(geo, W) {
  if (!W.tertre?.length) return; materials(W.mats);
  const site = { O: C0, EX: [1, 0], EZ: [0, 1], keys: { opStone: "mtRender", opPlain: "scPlain", opGlass: "scGlass", opSign: "mtSign" } }, plasterT = (t) => t.map((v) => v * 1.08);
  for (const { ring, H, base } of W.tertre) { // body: plain rendered walls where no street front is drawn, and a flat top under the roofs
    const n = ring.length, F = frame(geo, 0, uvs, 0, 0, 0, 1, site), own = FRONTS.filter((f) => ring.some((a, i) => edgeOf(a, ring[(i + 1) % n]).includes(f)));
    const g = (f) => terrain((f.w[0] + f.w[2]) / 2, (f.w[1] + f.w[3]) / 2), eave = Math.min(base + H, ...own.map((f) => g(f) + f.e)), t = plasterT(own[0].t);
    ring.forEach((a, i) => { const b = ring[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < 0.05) return; W.colliders.addSeg(a[0], a[1], b[0], b[1], "b"); if (edgeOf(a, b).length) return;
      F.quad("opStone", [a[0] - C0[0], base - 1.5, a[1] - C0[1]], [b[0] - C0[0], base - 1.5, b[1] - C0[1]], [b[0] - C0[0], eave, b[1] - C0[1]], [a[0] - C0[0], eave, a[1] - C0[1]], [dz / l, 0, -dx / l], t, [0, l / 4, 0, (eave - base) / 4]); });
    try { const G = geo(C0[0], C0[1], "mtTile"), ids = ring.map((q) => G.v(q[0], eave, q[1], 0, 1, 0, q[0] / 1.6, q[1] / 1.6, 0.9, 0.9, 0.9)); for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(ring.map((q) => new THREE.Vector2(q[0], q[1])), [])) { const A = ring[i], B = ring[j], C = ring[k], up = (B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]) >= 0; G.tri(ids[i], ids[up ? j : k], ids[up ? k : j]); } } catch { /* odd outline */ }
  }
  if (W.pierreHouse) { // white rendered walls, grey cornice and corner mouldings seen in photo t2; roof slopes from the laser heights
    const F = frame(geo, 0, uvs, 0, 0, 0, 1, site), c = [[2309.6, -1182], [2318.4, -1181.4], [2317.4, -1157.4], [2308.1, -1157.8]], t = plasterT([0.7, 0.7, 0.68]), g = Math.min(...c.map((q) => terrain(...q))) - 0.5, e = terrain(2314, -1182) + 7.6, r = e + 2.8;
    const top = [[2311.8, -1179], [2314.6, -1178.8], [2314, -1159.6], [2310.6, -1159.8]];
    c.forEach((a, i) => { const j = (i + 1) % 4, b = c[j], A = top[i], B = top[j], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), G = frame(geo, 0, uvs, (a[0] + b[0]) / 2 - C0[0], (a[1] + b[1]) / 2 - C0[1], dz / l, -dx / l, site);
      G.box("opStone", -l / 2, l / 2, g, e, -0.3, 0, t); G.box("opPlain", -l / 2 - 0.25, l / 2 + 0.25, e - 0.05, e + 0.22, -0.3, 0.28, [0.3, 0.31, 0.32]); if (i === 3) annexe(G, l / 2, e, terrain(...b), terrain(...a)); for (const s of SIDES) for (const y of [e - 0.75, e - 3.6]) G.box("opPlain", s * (l / 2 - 0.4) - 0.45, s * (l / 2 - 0.4) + 0.45, y, y + 0.16, 0, 0.12, white);
      const P = ([x, z], y) => [x - C0[0], y, z - C0[1]], run = Math.hypot(2.8, 3); F.quad("mtTile", P(a, e + 0.2), P(b, e + 0.2), P(B, r), P(A, r), [(dz / l) * 0.68, 0.73, (-dx / l) * 0.68], tileT, [0, l / 1.6, 0, run / 1.6]); });
    F.quad("mtTile", ...top.map(([x, z]) => [x - C0[0], r, z - C0[1]]), [0, 1, 0], tileT, [0, 2, 0, 12]);
    const o = W.pierreHouse; o.forEach((a, i) => { const b = o[(i + 1) % o.length]; W.colliders.addSeg(a[0], a[1], b[0], b[1], "b"); });
  }
  for (const f of FRONTS) { const [ax, az, bx, bz] = f.w, dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), hw = L / 2, mx = (ax + bx) / 2, mz = (az + bz) / 2, y = terrain(mx, mz);
    const F = frame(geo, y, uvs, mx - C0[0], mz - C0[1], dz / L, -dx / L, site), drop = Math.min(terrain(ax, az), terrain(bx, bz)) - y - 0.4, t = plasterT(f.t), seed = Math.abs(Math.round(mx * 7 + mz * 13));
    F.window = (a, b, c, d, z) => { const lit = (Math.round(a * 31 + c * 17) + seed) % 11 === 0; F.quad(lit ? "opPlain" : "opGlass", [a, c, z], [b, c, z], [b, d, z], [a, d, z], [0, 0, 1], lit ? [0.62, 0.42, 0.2] : glass); const m = (a + b) / 2, j = [0.6, 0.59, 0.55]; for (const [x, w] of [[a + 0.04, 0.045], [m, 0.05], [b - 0.04, 0.045]]) F.box("opPlain", x - w, x + w, c, d, z, z + 0.06, j); for (const q of [c + 0.04, c + (d - c) * 0.36, c + (d - c) * 0.7, d - 0.04]) F.box("opPlain", a, b, q - 0.03, q + 0.03, z, z + 0.05, j); };
    const SH = f.shop ? 3.7 : 3.4, fh = f.fl ? (f.e - SH) / f.fl : 0, cs = Array.from({ length: f.n }, (_, i) => -hw + (L * (i + 0.5)) / f.n), ww = Math.min(1.05, L / Math.max(1, f.n) - 0.75), holes = [];
    for (let k = 0; k < f.fl; k++) for (const c of cs) { const y0 = SH + fh * k + (f.low && !k ? 0.12 : f.rail ? 0.35 : f.low ? 0.6 : 0.75), hgt = Math.min(fh - 1.0, f.rail ? 2.05 : 1.6); holes.push([c - ww / 2, c + ww / 2, y0, y0 + hgt]); }
    if (!f.shop) for (const c of cs) holes.push([c - ww / 2, c + ww / 2, 0.9, 2.6]);
    const bay = f.bay ? 0.55 : 0; F.wall("opStone", -hw, hw, f.shop ? SH : drop, f.e, bay, holes, t, 0.22);
    if (bay) { for (const s of SIDES) F.box("opStone", Math.min(s * hw, s * (hw - 0.03)), Math.max(s * hw, s * (hw - 0.03)), SH, f.e, 0, bay, t); F.quad("opStone", [-hw, SH, bay], [hw, SH, bay], [hw * 0.8, SH - 0.7, 0], [-hw * 0.8, SH - 0.7, 0], [0, -0.7, 0.7], t); }
    for (const [a, b, c, d] of holes) { F.box("opPlain", a - 0.1, b + 0.1, c - 0.1, c, bay, bay + 0.12, white);
      if (f.shut) for (const s of SIDES) { const x = s < 0 ? a - 0.02 : b + 0.02, x0 = Math.min(x, x + s * ww * 0.5), x1 = Math.max(x, x + s * ww * 0.5); F.box("opPlain", x0, x1, c - 0.02, d + 0.02, bay, bay + 0.05, shut); for (let q = c + 0.12; q < d - 0.05; q += 0.16) F.box("opPlain", x0 + 0.05, x1 - 0.05, q, q + 0.05, bay + 0.05, bay + 0.065, [0.46, 0.46, 0.44]); }
      if (f.flowers) { F.box("opPlain", a - 0.05, b + 0.05, c - 0.02, c + 0.14, bay + 0.02, bay + 0.26, [0.05, 0.11, 0.04]); for (let q = 0; q < 7; q++) F.ball("opPlain", a + ((b - a) * (q + 0.5)) / 7, c + 0.17 + (q % 2) * 0.05, bay + 0.16 + (q % 3) * 0.04, 0.09, 0.08, 0.09, [0.45, 0.03, 0.04], 6, 4); }
      if (f.rail) { for (const q of [c + 0.1, c + 0.85]) F.box("opPlain", a, b, q, q + 0.04, bay + 0.1, bay + 0.13, iron); for (let x = a + 0.06; x < b; x += 0.12) F.box("opPlain", x - 0.01, x + 0.01, c + 0.1, c + 0.87, bay + 0.1, bay + 0.125, iron); } }
    if (f.brick) for (const x of f.n > 1 ? cs.slice(1).map((c, i) => (c + cs[i]) / 2) : []) for (let k = 0; k < f.fl; k++) for (let j = 0; j < 5; j++) { const q = 0.42 + (j % 2) * 0.14, y0 = SH + fh * k + 0.35 + j * 0.42; F.box("opPlain", x - q, x + q, y0, y0 + 0.42, 0, 0.03, brick); } // toothed brick panels between the windows
    if (f.band || f.brick || f.bay || f.mans) for (let k = 0; k <= f.fl; k++) if (k || f.band) F.box("opPlain", -hw, hw, SH + fh * k - 0.12, SH + fh * k + 0.08, bay, bay + 0.14, f.band ? [0.42, 0.39, 0.32] : [0.52, 0.5, 0.45]);
    if (f.wall) { const w = Math.min(hw - 0.3, f.wall === "mereW" ? 2.4 : 4.4), yb = f.wall === "mereW" ? 4.0 : f.low ? SH + 1.9 : f.e - 0.95, hh = f.low ? 0.62 : w * 0.19, ww2 = f.low ? Math.min(w, 3.3) : w; F.sign(f.wall, -ww2, ww2, yb, yb + hh, 0.03); }
    if (f.plate) { const s = f.plate === "tertre" ? -1 : 1, x = s * (hw - 0.75); F.box("opPlain", x - 0.42, x + 0.42, SH + 0.15, SH + 0.55, 0, 0.03, green); F.sign(f.plate, x - 0.39, x + 0.39, SH + 0.24, SH + 0.44, 0.035); }
    // roof: eaves board, front slope, back slope, gable ends
    const R = f.r - f.e, D = f.d, l = Math.hypot(D, R), roofKey = f.mans ? "opPlain" : "mtTile", rt = f.mans === 2 ? [0.2, 0.3, 0.25] : f.mans ? slate : tileT, o = f.mans ? 0.05 : 0.32;
    F.box("opPlain", -hw, hw, f.e - 0.12, f.e + 0.02, 0, f.mans ? 0.4 : 0.26, f.mans ? white : [0.2, 0.17, 0.14]);
    if (!f.gable) F.quad(roofKey, [-hw, f.e - o * (R / D), o + bay], [hw, f.e - o * (R / D), o + bay], [hw, f.r, -D], [-hw, f.r, -D], [0, D / l, R / l], rt, [-hw / 1.6, hw / 1.6, 0, l / 1.6]); else { F.quad("opStone", [-hw, f.e, 0], [hw, f.e, 0], [0, f.r + 0.4, 0], [0, f.r + 0.4, 0], [0, 0, 1], t, [-hw / 4, hw / 4, 2, 2.6]); saddle(F, hw, f.e, f.r + 0.4, -D * 2, 0.2, { key: "mtTile", t: tileT, over: 0.2 }); }
    if (!f.gable) { if (f.mans) F.quad("opPlain", [-hw, f.r, -D], [hw, f.r, -D], [hw, f.r + 0.2, -D - 5], [-hw, f.r + 0.2, -D - 5], [0, 1, 0], [0.24, 0.25, 0.26]); else F.quad("mtTile", [-hw, f.r, -D], [hw, f.r, -D], [hw, f.e, -D * 2], [-hw, f.e, -D * 2], [0, D / l, -R / l], tileT, [-hw / 1.6, hw / 1.6, 0, l / 1.6]);
      const back = f.mans ? D + 5 : D; for (const s of SIDES) { F.quad("opStone", [s * hw, f.e - 0.05, 0], [s * hw, f.r, -D], [s * hw, f.r, -back], [s * hw, f.e - 0.05, f.mans ? -back : -2 * D], [s, 0, 0], t, [0, 1, 0, 0.5]); } }
    const dn = f.mans ? f.n : f.dorm || 0; for (let i = 0; i < dn; i++) { const c = -hw + (L * (i + 0.5)) / dn, w = 0.5, y0 = f.e + (f.mans ? 0.5 : 0.25), y1 = y0 + (f.mans ? 1.55 : 1.15), z = (f.mans ? 0.1 : -0.15) + bay, zb = -D * 0.95;
      F.box("opPlain", c - w - 0.12, c + w + 0.12, y0 - 0.2, y1, zb, z, f.mans ? rt : white); F.quad("opGlass", [c - w, y0, z + 0.01], [c + w, y0, z + 0.01], [c + w, y1 - 0.08, z + 0.01], [c - w, y1 - 0.08, z + 0.01], [0, 0, 1], glass); for (const x of [-w, 0, w]) F.box("opPlain", c + x - 0.04, c + x + 0.04, y0, y1 - 0.08, z, z + 0.05, white);
      if (f.wall === "cadetW" && i === 1) { F.disc("opPlain", c, y1, z + 0.02, w + 0.12, white, 20); } else for (const s of SIDES) F.beam("opPlain", c + s * (w + 0.25), y1, c, y1 + 0.42, 0.08, zb, z + 0.14, f.mans ? rt : [0.16, 0.12, 0.1]); }
    for (let i = 0; i < (f.chim || 0); i++) { const c = f.chim === 1 ? hw - 0.6 : -hw + 0.6 + ((L - 1.2) * i) / (f.chim - 1); F.box("opStone", c - 0.32, c + 0.32, f.e, f.r + 1.3, -D - 0.7, -D + 0.5, t, true); F.box("opPlain", c - 0.38, c + 0.38, f.r + 1.3, f.r + 1.42, -D - 0.76, -D + 0.56, [0.4, 0.38, 0.34], true); for (const z of [-0.4, 0.1]) F.lathe("opPlain", c, -D + z, [[0.13, f.r + 1.42], [0.1, f.r + 1.95]], [0.34, 0.14, 0.09], 8); }
    // ground floor
    if (f.shop) { const s = f.shop, len = s.len ? Math.min(hw, s.len / 2) : hw, x0 = s.len ? (f.shop.sign === "clairon" ? -hw : hw - s.len) : -hw, x1 = s.len ? x0 + s.len : hw;
      if (s.len) { const a = x0 > -hw + 0.1 ? -hw : x1, b = x0 > -hw + 0.1 ? x0 : hw, k = Math.max(1, Math.round((b - a) / 3)); F.wall("opStone", a, b, drop, SH, 0, Array.from({ length: k }, (_, i) => { const c = a + ((b - a) * (i + 0.5)) / k; return i % 2 ? [c - 0.5, c + 0.5, 0.05, 2.5] : [c - 0.52, c + 0.52, 0.95, 2.5]; }), t, 0.25); }
      if (s.arch) pierce(F, x0, x1, drop, SH, 0, [-0.27, 0.27].map((k) => ({ c: k * L, w: 1.5, f: 0.1, s: 2.1 })), { t, depth: 0.35, ring: 0.2, rt: white, inner: white, bars: true });
      else { const n = Math.max(2, Math.round((x1 - x0) / 1.7)), bw = (x1 - x0) / n; F.box("opPlain", x0, x1, drop, 0.55, -0.3, 0.06, s.t); F.box("opPlain", x0, x1, 2.65, SH, -0.3, 0.1, s.t); F.box("opPlain", x0, x1, SH - 0.1, SH + 0.05, -0.3, 0.28, s.t); F.quad("opGlass", [x0, 0.5, -0.12], [x1, 0.5, -0.12], [x1, 2.7, -0.12], [x0, 2.7, -0.12], [0, 0, 1], glass);
        for (let i = 0; i <= n; i++) F.box("opPlain", Math.max(x0, x0 + i * bw - 0.09), Math.min(x1, x0 + i * bw + 0.09), 0.4, 2.7, -0.12, 0.08, s.t); for (let i = 0; i < n; i++) { const c = x0 + (i + 0.5) * bw; F.box("opPlain", c - 0.025, c + 0.025, 0.55, 2.65, -0.12, -0.04, s.t); F.box("opPlain", c - bw / 2, c + bw / 2, 2.05, 2.12, -0.12, -0.04, s.t); if (i === n >> 1) F.box("opPlain", c - bw / 2 + 0.09, c + bw / 2 - 0.09, drop, 0.75, -0.1, 0.0, [0.04, 0.03, 0.03]); }
        const sw = Math.min((x1 - x0) / 2 - 0.2, 2.6), c = (x0 + x1) / 2; if (s.sign && !s.aw) F.sign(s.sign, c - sw, c + sw, 2.85, 2.85 + Math.min(0.6, sw * 0.19), 0.11);
        if (s.aw) { F.quad("opPlain", [x0 + 0.1, 3.35, 0.12], [x1 - 0.1, 3.35, 0.12], [x1 - 0.1, 2.72, 1.75], [x0 + 0.1, 2.72, 1.75], [0, 0.93, 0.36], s.aw); F.box("opPlain", x0 + 0.1, x1 - 0.1, 2.4, 2.72, 1.73, 1.75, s.aw, true); if (s.sign) F.sign(s.sign, c - Math.min(sw, 1.5), c + Math.min(sw, 1.5), 2.42, 2.7, 1.76); for (const q of SIDES) F.quad("opPlain", [q < 0 ? x0 + 0.1 : x1 - 0.1, 3.35, 0.12], [q < 0 ? x0 + 0.1 : x1 - 0.1, 2.72, 1.75], [q < 0 ? x0 + 0.1 : x1 - 0.1, 2.45, 1.75], [q < 0 ? x0 + 0.1 : x1 - 0.1, 2.72, 0.12], [q, 0, 0], s.aw); }
        if (s.awn) for (let i = 0; i < 18; i++) { const a = x0 + 0.1 + ((x1 - x0 - 0.2) * i) / 18, b = a + (x1 - x0 - 0.2) / 18; F.quad("opPlain", [a, 3.45, 0.12], [b, 3.45, 0.12], [b, 2.9, 1.3], [a, 2.9, 1.3], [0, 0.93, 0.36], i % 2 ? [0.55, 0.56, 0.56] : blue); F.box("opPlain", a, b, 2.66, 2.9, 1.28, 1.3, i % 2 ? [0.55, 0.56, 0.56] : blue, true); } // striped awning, photo t2
        if (s.bulbs) for (let x = x0 + 0.2; x < x1; x += 0.32) geo(mx, mz, "lantern") && F.ball("lantern", x, 2.72, 0.2, 0.045, 0.06, 0.045, [1, 1, 1], 6, 4); } }
  }
}
