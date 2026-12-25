// Shared parts of the named buildings on the Champs-Élysées: places along the avenue, lettering, railings, flags.
import * as THREE from "three";
import { P, SIDES, dim, pale, black, glass, side, flat, slate } from "./pr-kit.js";
import { fence } from "./ce-kit.js";

// q = metres north of the avenue's middle line, p = metres from the Arc de Triomphe
export const at = (q, p) => [-1097.28 + 0.4344 * q + 0.9007 * p, 247.17 - 0.9007 * q + 0.4343 * p];
export const ring = (...v) => v.map(([q, p]) => at(q, p));
export const same = (o, n, q, p) => { const w = at(q, p); return o.length === n && Math.hypot(o[0][0] - w[0], o[0][1] - w[1]) < 0.4; };
export const steel = [0.3, 0.32, 0.33], dark = [0.03, 0.033, 0.037], limestone = [0.56, 0.5, 0.4], hedge = [0.028, 0.06, 0.02], shop = [0.12, 0.085, 0.045];

const uv = {}; const area = (id, x, y, w, h) => (uv[id] = [(x + 1) / 1024, (x + w - 1) / 1024, 1 - (y + h - 1) / 512, 1 - (y + 1) / 512]);
area("danemark", 0, 0, 900, 70); area("plate", 910, 0, 110, 110); area("publicis", 0, 80, 400, 70); area("drugstore", 410, 80, 480, 70); area("lido", 0, 160, 300, 110); area("fouquets", 310, 160, 420, 110); area("awning", 740, 180, 280, 60); area("lafayette", 0, 280, 330, 230); area("flora", 340, 280, 400, 60); area("copenhague", 340, 350, 300, 50); area("tag", 740, 260, 280, 60); area("qatar", 760, 340, 120, 160); area("dk", 890, 340, 120, 160);
function atlas(g) {
  const put = (s, x, y, font, color, w) => { g.font = font; g.fillStyle = color; g.fillText(s, x, y, w); }; g.textAlign = "center"; g.textBaseline = "middle"; const serif = "Georgia, 'Times New Roman', serif", sans = "Arial, Helvetica, sans-serif";
  put("MAISON  DU  DANEMARK", 450, 36, "600 64px " + serif, "#d8ac44", 890); put("MAISON", 965, 22, "500 22px " + serif, "#3b382f", 100); put("du", 965, 50, "500 20px " + serif, "#3b382f", 100); put("DANEMARK", 965, 78, "500 22px " + serif, "#3b382f", 106);
  put("PUBLICIS", 200, 116, "600 56px " + serif, "#4c5055", 380); put("publicisdrugstore", 650, 114, "600 50px " + sans, "#f1efe8", 470); put("LIDO", 150, 216, "600 104px " + serif, "#e0b04a", 290); put("Fouquet's", 520, 214, "italic 600 92px 'Snell Roundhand', 'Brush Script MT', " + serif, "#e6b650", 410); put("Fouquet's", 880, 210, "italic 600 46px 'Snell Roundhand', 'Brush Script MT', " + serif, "#e8bd62", 270);
  ["GALERIES", "LAFAYETTE", "CHAMPS", "ÉLYSÉES"].forEach((s, i) => put(s, 165, 310 + i * 56, "700 54px " + sans, "#f4f3ee", 320)); put("FLORA DANICA", 540, 312, "500 44px " + sans, "#e9e8e2", 380); put("Copenhague", 490, 376, "500 34px " + sans, "#4b4e52", 280); put("GALERIES LAFAYETTE", 880, 291, "700 26px " + sans, "#f2f0ea", 270);
  g.fillStyle = "#f2f0ea"; g.fillRect(760, 340, 120, 160); g.fillStyle = "#6d1430"; g.beginPath(); g.moveTo(880, 340); g.lineTo(792, 340); for (let i = 0; i < 9; i++) { g.lineTo(816, 340 + (i + 0.5) * (160 / 9)); g.lineTo(792, 340 + (i + 1) * (160 / 9)); } g.lineTo(880, 500); g.fill();
  g.fillStyle = "#b5162b"; g.fillRect(890, 340, 120, 160); g.fillStyle = "#f3f1ec"; g.fillRect(890, 382, 120, 22); g.fillRect(938, 340, 24, 160);
}
export function champsMaterials(M) {
  if (M.chSign) return; const src = M.prSign, m = src.clone(); m.map = null;
  if (typeof document !== "undefined") { const c = document.createElement("canvas"); c.width = 1024; c.height = 512; atlas(c.getContext("2d")); m.map = new THREE.CanvasTexture(c); m.map.colorSpace = THREE.SRGBColorSpace; m.map.anisotropy = 8; }
  m.userData = { ...src.userData }; m.onBeforeCompile = src.onBeforeCompile; m.customProgramCacheKey = src.customProgramCacheKey; M.chSign = m;
}
export const sign = (F, id, x0, x1, y0, y1, z, t = [0.85, 0.85, 0.85]) => F.quad("chSign", [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1], t, uv[id]);
export function flag(F, x, y, z, id) { // slanting pole and its flag
  F.tube(P, [[x, y, z, 0.04], [x, y + 3.4, z + 2.4, 0.03]], [0.5, 0.5, 0.48], 6); const V = (k) => [x + 0.04, y + 3.4 * k, z + 2.4 * k]; F.flag(id === "qatar" ? "qa" : id, V(0.5), V(0.97), { lift: 0.32 });
}
export const bars = (F, x0, x1, y0, y1, z, step = 0.13, t = black) => { for (const y of [y0 + 0.02, y1 - 0.05]) F.box(P, x0, x1, y, y + 0.045, z - 0.02, z + 0.025, t, true); const n = Math.max(1, Math.round((x1 - x0) / step)); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; F.quad(P, [x - 0.011, y0, z], [x + 0.011, y0, z], [x + 0.011, y1, z], [x - 0.011, y1, z], [0, 0, 1], t); } };
export const plain = (F, h, y0, y1, t = limestone) => F.quad("opStone", [-h, y0, 0], [h, y0, 0], [h, y1, 0], [-h, y1, 0], [0, 0, 1], t, [0, h / 2, y0 / 4, y1 / 4]);
// Every side of an outline: draw(i, K) for the fronts, plain wall up to `top` for the others
export function shell(geo, W, R, base, top, fronts) { R.forEach((_, i) => { const K = side(geo, R, i, base); if (K.h < 0.03) return; if (fronts[i]) fronts[i](K.F, K.h); else plain(K.F, K.h, -2, top); }); fence(W, R); }
export const seal = (geo, R, y, t = dim(slate, 1.3)) => flat(geo, R, y, t);
export const glassQuad = (F, x0, x1, y0, y1, z, t = glass, key = "opGlass") => F.quad(key, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1], t);
export const awning = (F, x0, x1, y, z, out, drop, t) => { F.quad(P, [x0, y - drop, z + out], [x1, y - drop, z + out], [x1, y, z], [x0, y, z], [0, 0.8, 0.6], t); F.quad(P, [x0, y, z], [x1, y, z], [x1, y - drop, z + out], [x0, y - drop, z + out], [0, -1, 0], dim(t, 0.45)); F.box(P, x0, x1, y - drop - 0.25, y - drop, z + out - 0.02, z + out, t, true); for (const [x, s] of [[x0, -1], [x1, 1]]) F.quad(P, ...(s < 0 ? [[x, y - drop, z], [x, y - drop, z + out], [x, y - drop, z + out], [x, y, z]] : [[x, y - drop, z + out], [x, y - drop, z], [x, y, z], [x, y - drop, z + out]]), [s, 0, 0], dim(t, 0.8)); };
export { P, SIDES, dim, pale, black, glass };
