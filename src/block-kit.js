// Shared parts of the named stone blocks of the 9th and 1st arrondissements: floors of windows, arcades, shop fronts, two rows of dormers, lettering.
import * as THREE from "three";
import { pierce } from "./sacre-coeur.js";
import { ST, STP, carved, shade, slate, slateL, frameW, gilt, side, slopes, flat, panel, cornice, stoneRail, ironRail, chimney, spray, facing, P, SIDES, dim, pale, black, glass } from "./pr-kit.js";
import { bars, plain, glassQuad, dark, awning } from "./champs-kit.js";
import { fence } from "./ce-kit.js";

export const starts = (o, x, z, n = 0) => Math.hypot(o[0][0] - x, o[0][1] - z) < 0.4 && (!n || o.length === n);
export const middles = (h, n) => Array.from({ length: n }, (_, i) => -h + ((2 * h) / n) * (i + 0.5));

// Floors of windows. floors: [bottom, top, { w, y0, y1, rail, iron, stone, head, key }] with y0, y1 the window inside the floor
export function floorsOf(F, h, n, floors, { t = ST, w = 1.25, trim = 0.15, skip = null } = {}) {
  const X = Array.isArray(n) ? n : middles(h, n);
  for (const [a, b, o = {}] of floors) { const ww = o.w ?? w, y0 = a + (o.y0 ?? 0.35), y1 = b - (o.y1 ?? 0.75), C = skip ? X.filter((x) => !skip(x, a)) : X;
    panel(F, -h, h, a, b, 0, C.map((x) => ({ x, w: ww, y0, y1, rows: o.rows ?? 3, ...(o.pane || {}) })), { t: o.t ?? t, trim });
    for (const x of C) { if (o.rail) bars(F, x - ww / 2, x + ww / 2, y0, y0 + 0.8, 0.1); if (o.head === "flat" || o.head === "tri") { F.box(P, x - ww / 2 - 0.35, x + ww / 2 + 0.35, y1 + 0.24, y1 + 0.42, 0, 0.32, pale); for (const s of SIDES) F.box(P, x + s * (ww / 2 + 0.2) - 0.09, x + s * (ww / 2 + 0.2) + 0.09, y1 - 0.35, y1 + 0.24, 0, 0.24, carved); } if (o.head === "tri") for (const s of SIDES) F.beam(P, x + s * (ww / 2 + 0.33), y1 + 0.44, x, y1 + 0.44 + ww * 0.3, 0.15, 0, 0.32, pale); if (o.head === "key") F.box(P, x - 0.14, x + 0.14, y1, y1 + 0.42, 0, 0.16, carved); if (o.head === "spray") spray(F, x, y1 + 0.2, 0.02, ww * 0.8, 0.35); }
    if (o.iron) { F.box(P, -h - 0.02, h + 0.02, a - 0.28, a, 0, 0.8, pale); for (let i = 0; i < X.length; i++) for (const s of SIDES) F.box(P, X[i] + s * ww * 0.75 - 0.12, X[i] + s * ww * 0.75 + 0.12, a - 0.75, a - 0.28, 0, 0.55, carved); ironRail(F, -h, h, a, 0.95, 0.72, X.length); }
    if (o.stone) { F.box(P, -h, h, a - 0.28, a, 0, 0.7, pale); stoneRail(F, -h, h, a, 0.85, 0.55, { step: 0.3 }); }
    if (o.line !== false && !o.iron && !o.stone) F.box(P, -h, h, a - 0.09, a + 0.09, 0, 0.14, pale); }
}
export function arcade(F, h, n, top, { w = 3, depth = 0.9, bottom = -1.5, lamps = true, foot = 0.1, back = [0.05, 0.045, 0.036], rise = 0 } = {}) { // round arches on square pillars
  const X = middles(h, n), r = w / 2, s = top - 0.75 - r - rise;
  pierce(F, -h, h, bottom, top, 0, X.map((c) => ({ c, w, f: foot, s })), { t: STP, depth, back, ring: 0.24, out: 0.07, rt: pale, inner: dim(pale, 0.7), n: 14 });
  for (let i = 0; i <= n; i++) { const x = Math.max(-h + 0.35, Math.min(h - 0.35, -h + ((2 * h) / n) * i)); F.box(P, x - ((2 * h) / n - w) / 2 - 0.02, x + ((2 * h) / n - w) / 2 + 0.02, s - 0.12, s + 0.1, 0, 0.1, pale); F.box(P, x - ((2 * h) / n - w) / 2 - 0.02, x + ((2 * h) / n - w) / 2 + 0.02, bottom, 0.55, 0, 0.08, pale); }
  for (const x of X) { F.box(P, x - 0.16, x + 0.16, top - 0.85, top - 0.25, 0, 0.2, carved); if (lamps) { F.tube(P, [[x, top - 0.75, -0.35, 0.015], [x, top - 1.6, -0.35, 0.015]], black, 4); F.lathe("opGlass", x, -0.35, [[0.1, top - 2.1], [0.19, top - 1.7]], [0.35, 0.27, 0.13], 6); F.lathe(P, x, -0.35, [[0.22, top - 1.7], [0.05, top - 1.55]], black, 6); } }
}
export function shops(F, h, n, top, { mezz = 0, color = dark, sill = 0.5, pier = 0.45, glow = [0.11, 0.085, 0.05] } = {}) { // glazed ground floor, with a low upper floor when mezz is its bottom
  const w = (2 * h) / n, y1 = mezz ? mezz - 0.75 : top - 0.8; glassQuad(F, -h, h, sill, y1, -0.35, glow); F.box(P, -h, h, -1.5, sill, -0.35, -0.02, color); F.box(P, -h, h, y1, y1 + 0.75, -0.35, 0.02, color); if (mezz) { glassQuad(F, -h, h, mezz, top - 0.3, -0.3); for (let i = 0; i < n * 4; i++) { const x = -h + (w / 4) * i; F.box(P, x - 0.03, x + 0.03, mezz, top - 0.3, -0.3, -0.2, black); } } F.box(P, -h, h, top - 0.35, top, -0.35, 0.06, pale);
  for (let i = 0; i <= n; i++) { const x = -h + w * i, a = Math.max(-h, x - pier), b = Math.min(h, x + pier); F.box("opStone", a, b, -1.5, top, -0.35, 0.04, STP); } for (let i = 0; i < n; i++) F.box(P, -h + w * (i + 0.5) - 0.035, -h + w * (i + 0.5) + 0.035, sill, y1, -0.35, -0.27, black);
}
export function roofWindow(F, x, y, z, w, hh, { t = pale, d = 1.5, tri = true } = {}) { // small dormer with a straight or triangular head
  F.box(P, x - w / 2 - 0.12, x + w / 2 + 0.12, y, y + hh, z - d, z, t, true); F.quad("opGlass", [x - w / 2, y + 0.12, z + 0.02], [x + w / 2, y + 0.12, z + 0.02], [x + w / 2, y + hh - 0.12, z + 0.02], [x - w / 2, y + hh - 0.12, z + 0.02], [0, 0, 1], glass); F.box(P, x - 0.03, x + 0.03, y + 0.1, y + hh - 0.1, z, z + 0.05, frameW); F.box(P, x - w / 2 - 0.25, x + w / 2 + 0.25, y + hh, y + hh + 0.12, z - d, z + 0.14, t, true); if (tri) for (const s of SIDES) F.beam(P, x + s * (w / 2 + 0.22), y + hh + 0.12, x, y + hh + 0.38, 0.1, z - d, z + 0.1, t);
}
// Slate roof with one or two rows of dormers. sides: which sides lean in; rows: [height, depth from the wall, width, height of the window]
export function mansard(geo, R, base, levels, sides, { rows = [], count, tone = [slate, slateL, slateL], hole = null, dormerT = pale } = {}) {
  const D = R.map((_, i) => (sides[i] ? 1 : 0)), top = slopes(geo, R, D, levels.map(([d, y]) => [d, base + y]), tone.length === levels.length - 1 ? tone : slate); flat(geo, top, base + levels[levels.length - 1][1], slateL, hole);
  R.forEach((_, i) => { if (!sides[i]) return; const { F, h } = side(geo, R, i, base); for (const [y, z, w, hh, o] of rows) for (const x of Array.isArray(count[i]) ? count[i] : middles(h, count[i] || 1)) if (Math.abs(x) < h - z * 0.6 - 0.2) roofWindow(F, x, y, -z, w, hh, { t: dormerT, d: 2, ...o }); }); return top;
}

// The outline with one drawn front; the other sides stay plain walls (hidden from the timed route).
export function block(geo, W, R, i, base, top, tone, draw, { roof = slateL, lid = true } = {}) {
  R.forEach((_, j) => { const { F, h } = side(geo, R, j, base); if (h < 0.05) return; if (j === i) return draw(F, h); F.quad("opStone", [-h, -2.5, 0], [h, -2.5, 0], [h, top, 0], [-h, top, 0], [0, 0, 1], tone, [0, h / 2, 0, top / 4]); });
  if (lid) flat(geo, R, base + top - 0.05, roof); fence(W, R);
}
export const joints = (F, x0, x1, y0, y1, step, t = carved, z = 0.004) => { for (let y = y0; y < y1; y += step) F.quad(P, [x0, y, z], [x1, y, z], [x1, y + 0.03, z], [x0, y + 0.03, z], [0, 0, 1], t); };

// ---------- lettering: one row of the picture for each name ----------
const names = ["HOTEL DU LOUVRE", "BNP PARIBAS", "CAFÉ DE LA PAIX", "INTERCONTINENTAL", "PATHÉ PALACE", "SOCIÉTÉ GÉNÉRALE", "GALERIES LAFAYETTE", "PRINTEMPS", "CASINO DE PARIS", "THÉÂTRE DE PARIS", "BUS PALLADIUM", "THÉÂTRE DE DIX HEURES", "LES TROIS BAUDETS", "THÉÂTRE DES 2 ÂNES", "WEPLER", "TERRASS'' HOTEL", "LE GRAND HOTEL", "CINÉMA", "SAINTE RITA", "DEUX ÂNES", "AU PRINTEMPS", "RESTAURANT CAFÉ de la PAIX", "Le Pavillon Dauphine", "D·O·M·SVB·INVOC·S·M·MAGDALENAE", "BRASSERIE DES CHAMPS", "Quick", "CAFE GEORGE V", "HUTCHINSON"], rowH = 64;
const ink = { "WEPLER": "#f3efe6", "BUS PALLADIUM": "#f1efe8", "PATHÉ PALACE": "#f1efe8", "LES TROIS BAUDETS": "#f1e9d2", "THÉÂTRE DE DIX HEURES": "#f1e9d2", "THÉÂTRE DES 2 ÂNES": "#f1e9d2", "CINÉMA": "#f1efe8", "SAINTE RITA": "#1b1a18", "DEUX ÂNES": "#f0c04a", "D·O·M·SVB·INVOC·S·M·MAGDALENAE": "#3a342a", "Le Pavillon Dauphine": "#2a241c", "RESTAURANT CAFÉ de la PAIX": "#e8e2cf", "BRASSERIE DES CHAMPS": "#f3ead0", "Quick": "#ffffff", "CAFE GEORGE V": "#f3ead0", "HUTCHINSON": "#2a2621" };
export function blockMaterials(M) {
  if (M.bkSign) return; const src = M.prSign, m = src.clone(); m.map = null;
  if (typeof document !== "undefined") { const c = document.createElement("canvas"); c.width = 1024; c.height = 2048; const g = c.getContext("2d"); g.textAlign = "center"; g.textBaseline = "middle"; names.forEach((s, i) => { g.fillStyle = ink[s] || "#e0b04a"; g.font = "600 50px " + (ink[s] ? "Arial, sans-serif" : "Georgia, 'Times New Roman', serif"); g.fillText(s, 512, rowH * i + 34, 1010); }); m.map = new THREE.CanvasTexture(c); m.map.colorSpace = THREE.SRGBColorSpace; m.map.anisotropy = 8; }
  m.userData = { ...src.userData }; m.onBeforeCompile = src.onBeforeCompile; m.customProgramCacheKey = src.customProgramCacheKey; M.bkSign = m;
}
export const tricolore = (F, x, y, z) => { F.tube(P, [[x, y, z, 0.035], [x, y + 2.6, z + 1.8, 0.025]], [0.5, 0.5, 0.48], 5); const V = (k) => [x + 0.03, y + 2.6 * k, z + 1.8 * k]; F.flag("fr", V(0.5), V(0.97), { long: 2, lift: 0.3 }); };
const wide = {}; // share of the row each name really fills, so that letters keep their shape
export const letter = (F, name, x, y, z, height, t = [0.85, 0.85, 0.85], stretch = 1) => { const i = names.indexOf(name), k = (wide[name] ??= Math.min(0.99, name.length * 0.036)), hw = (height * (1024 * k)) / rowH / 2 * stretch; F.quad("bkSign", [x - hw, y, z], [x + hw, y, z], [x + hw, y + height, z], [x - hw, y + height, z], [0, 0, 1], t, [0.5 - k / 2, 0.5 + k / 2, 1 - (i + 1) * (rowH / 2048), 1 - i * (rowH / 2048)]); };
// Part of a name (shares a to b of its length) on any four corners; along an arch; and downwards on a sign that stands out from the wall (s = side it faces)
export const letterSlice = (F, name, a, b, p, q, r, o, n, t = [0.85, 0.85, 0.85]) => { const i = names.indexOf(name), k = Math.min(0.99, name.length * 0.036), u = (v) => 0.5 - k / 2 + k * v; F.quad("bkSign", p, q, r, o, n, t, [u(a), u(b), 1 - (i + 1) * (rowH / 2048), 1 - i * (rowH / 2048)]); };
export const letterArc = (F, name, cx, cy, r0, r1, z, t, share = 0.9, n = 30) => { for (let i = 0; i < n; i++) { const A = (v) => Math.PI / 2 + share * (Math.PI / 2) * (1 - 2 * v), at = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a), z], a = A(i / n), b = A((i + 1) / n); letterSlice(F, name, i / n, (i + 1) / n, at(r0, a), at(r0, b), at(r1, b), at(r1, a), [0, 0, 1], t); } };
export const letterDown = (F, name, x, s, top, bottom, z, w, t = [0.85, 0.85, 0.85]) => { const L = s > 0 ? z + w / 2 : z - w / 2, R = s > 0 ? z - w / 2 : z + w / 2; letterSlice(F, name, 0, 1, [x, top, L], [x, bottom, L], [x, bottom, R], [x, top, R], [s, 0, 0], t); };
export { ST, STP, P, SIDES, carved, shade, slate, slateL, frameW, gilt, side, slopes, flat, panel, cornice, stoneRail, ironRail, chimney, spray, facing, dim, pale, black, glass, bars, plain, glassQuad, dark, awning, fence, pierce };
