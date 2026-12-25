// Small things between the Opéra and Place Pigalle that the map gets wrong or cannot draw:
// - 6 Rue Jean-Baptiste Pigalle: two low stone lodges with an iron gate between them. The map gives the lodges the height (18 m) of the house behind.
// - the glazed terrace of the café-bakery at Place de l'Opéra / Rue du 4 Septembre: the map gives it the height of the house (23 m).
// Evidence: street photos of 25 June, 17 July 2024 and 21 June 2025 (Panoramax) and the IGN laser survey (lodges 4.1 to 4.7 m).
import { terrain, unflat } from "./data.js";
import { PARTS, partKey } from "./low-blocks.js";
import { RECORDS } from "./fronts/index.js";
import { rotundaColliders } from "./opera-rotundas.js";
import { trimLafayette, buildLafayette } from "./opera-lafayette.js";
import { side, flat, panel, cornice, facing, pale, carved, STP, P, SIDES, dim, black, slateL } from "./pr-kit.js";
import { bars, glassQuad, awning } from "./champs-kit.js";
import { fence } from "./ce-kit.js";

const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3, HOUSE = [1667.8, -236.7], NEXT = [1651.2, -262.4];
const RIGHT = [[1635.4, -238.7], [1638, -242.5], [1645.8, -242.2], [1645.7, -241.1], [1651.9, -240.9], [1651.9, -237.8]], LEFT = [[1640.6, -246.3], [1643.8, -251.2], [1652.2, -250.7], [1652.2, -248.2], [1646.1, -248.5], [1646, -247.4]];
const TERRACE = [[1687, 630.5], [1681.6, 628.9], [1682, 627.5], [1687.4, 629.1]];
// Fronts of walls that only exist once the outlines are put right below; same form as src/fronts/*.json.
const no8 = { wall: "render", color: "#e6dcc6", ground: 3.9, up: 6, panes: 1, frame: "dark", guards: false, cornice: "none" };
Object.assign(RECORDS, {
  "16522,-2442": { wall: "brick", color: "#cdbb94", trim: "#ddd3bd", ground: 4.6, up: 4, bays: 4, win: [1.5, 2.2], panes: 3, frame: "white", balcony: { "*": "none", 2: "each", 3: "each", 4: "each" }, heads: { "*": "flat" }, ledges: "all", shops: [{ x: [5.5, 7.5], k: "door", c: "#3a2a20" }] }, // 6 Rue Jean-Baptiste Pigalle, behind the gate: pale brick and stone, white casements, iron guards; its ground floor is out of view
  "15806,6271": { wall: "stone", tone: 1.05, warm: 0.6, ground: 7, shopTop: 5.4, mezz: 4, up: 4, bays: 4, win: [1.2, 2.4], panes: 3, frame: "white", balcony: { 1: "run", 2: "each", 4: "run" }, rail: "scroll", ledges: "all", cornice: "big", shops: [{ x: [0.2, 10.4], k: "cafe", n: "Five Guys", c: "#a8322a", awn: "#c23a2f", h: 4.6 }], sure: 0.5 }, // Boulevard des Capucines, behind a block 2.7 m deep that the map puts on the pavement and no photo shows
  "16499,-2525": { ...no8, x: [1.95], win: [2.8, 1.35], shops: [] },
  "16498,-2615": { ...no8, x: [1.6], win: [1.1, 1.35], shops: [{ x: [0, 3.2], k: "garage", c: "#5c5a55", w: 2.4 }] } });
const pack = (r) => { let x = 0, z = 0; const o = []; for (const [a, b] of r) { const X = Math.round(a * 100), Z = Math.round(b * 100); o.push(X - x, Z - z); x = X; z = Z; } return o; };

// Before the houses are raised: the tall house keeps only its own ground, and shows a front to the little court.
// Houses the map draws too low: first corner, eaves in metres after the laser survey and the street photos. The top of the roof stays where it was.
const TALLER = [[1603.03, -244.61, 14], [1627.98, 187.04, 17.5], [1608.2, 178.0, 17.5], [1683.98, -192.49, 13.2], [1713.47, -134.73, 14.8], [1934.74, -416.03, 17]];
export function trimOpera(D) {
  trimLafayette(D);
  for (const b of D.bld) { const r = unflat(b.r[0]);
    const up = TALLER.find((e) => near(r[0], e)); if (up) { PARTS.set(partKey(r[0]), up[2]); b.rt = Math.max(0, b.rt + b.h - up[2] * 10); }
    if (near(r[0], TERRACE[3]) && r.length === 4) PARTS.set(partKey(r[0]), 0); // drawn below
    if (near(r[0], [1574.1, 625.9]) && r.length === 4) PARTS.set(partKey(r[0]), 0); // no such block on the pavement (photos, laser survey)
    if (near(r[0], [1588.1, 648.8]) && b.f[0][10] === "x") b.f[0] = b.f[0].slice(0, 10) + "s" + b.f[0].slice(11); // its own front stands behind
    if (near(r[0], HOUSE) && r.length === 14) { b.r = [pack([HOUSE, [1652, -237.7], [1652.3, -250.7], r[12], r[13]])]; b.f = ["xsxcc"]; delete b.ph; }
    if (near(r[0], NEXT) && r.length === 7) b.f = ["sxcxsss"]; // the side of number 8 that looks over the lodge
    // The two banks on Place de l'Opéra: their stone front ends at 20 m and the steep roof storey starts there (photos of 25 June 2024). One-metre
    // steps of the map beside each curve are left out, and the west house loses a light well that no one sees and that kept its roof flat.
    const bnp = near(r[0], [1669.98, 660.44]), bred = near(r[0], [1612.89, 684.53]); if (!bnp && !bred) continue;
    PARTS.set(partKey(r[0]), 20.2); b.rt += b.h - 202; const R = [], f = []; r.forEach((p, i) => { if (near(p, [1670.7, 656.8]) || (bred && i > 13 && !near(p, [1634, 698.1]) && !near(p, [1630.6, 696]))) return; const q = r[(i + 1) % r.length], l = Math.hypot(p[0] - q[0], p[1] - q[1]); R.push(p); f.push(bred && i > 12 ? "x" : l < 1.4 ? "x" : b.f[0][i]); }); b.r[0] = pack(R); b.f[0] = f.join(""); }
}

export const operaEdge = (x, z) => x > 1633 && x < 1656 && z > -264 && z < -236; // no garden wall in the middle of the pavement here: the lodges stand on that line
const old = STP.map((v, i) => v * [0.74, 0.77, 0.82][i]); // the lodges are of older, greyer stone than the clean fronts

function lodge(geo, W, R, base, H, window) { // one storey of dressed stone, flat roof behind a moulded cornice
  R.forEach((_, i) => { const { F, h } = side(geo, R, i, base), shown = i === 0 || i === (window.court ?? 1); if (h < 0.1) return;
    if (i) F.quad("opStone", [-h, -1.5, 0], [h, -1.5, 0], [h, H, 0], [-h, H, 0], [0, 0, 1], old, [0, h / 2, 0, H / 4]);
    else { const { w, y0, y1 } = window; F.quad("opStone", [-h, -1.5, 0], [h, -1.5, 0], [h, 0, 0], [-h, 0, 0], [0, 0, 1], old); panel(F, -h, h, 0, H, 0, [{ x: 0, w, y0, y1, rows: 3 }], { t: old, trim: 0.14, depth: 0.22 });
      bars(F, -w / 2 - 0.08, w / 2 + 0.08, y0 - 0.1, y1 + 0.05, 0.13, 0.14); for (const k of [-1, 0, 1]) F.box(P, k * w * 0.36 - 0.17, k * w * 0.36 + 0.17, y1 + 0.02, y1 + (k ? 0.5 : 0.62), 0, k ? 0.07 : 0.12, pale); }
    if (shown) { F.box(P, -h, h, -1.5, 0.7, 0, 0.07, pale); cornice(F, -h, h, H - 0.42, H, 0.38); for (const s of SIDES) F.box("opStone", s * (h - 0.3) - 0.3, s * (h - 0.3) + 0.3, 0.7, H - 0.42, 0, 0.06, old); }
    if (window.spikes && shown) bars(F, -h, h, H, H + 0.85, -0.2, 0.16); });
  flat(geo, R, base + H - 0.03, dim(slateL, 1.3)); fence(W, R);
}
function gate(geo, W, a, b, base) { // two leaves of wrought iron between square piers with moulded caps
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], w = Math.hypot(a[0] - b[0], a[1] - b[1]) / 2, { F } = facing(geo, m, base, -(b[1] - a[1]), b[0] - a[0]).F.L(0, 0, 1)[0] < m[0] ? facing(geo, m, base, -(b[1] - a[1]), b[0] - a[0]) : facing(geo, m, base, b[1] - a[1], a[0] - b[0]);
  for (const s of SIDES) { const c = s * (w - 0.42); F.box("opStone", c - 0.42, c + 0.42, -1.5, 3.5, -0.75, 0.05, old, true); F.box(P, c - 0.46, c + 0.46, -1.5, 0.6, -0.79, 0.1, pale, true); F.box(P, c - 0.52, c + 0.52, 3.5, 3.66, -0.85, 0.16, pale, true); F.box(P, c - 0.6, c + 0.6, 3.66, 3.86, -0.93, 0.24, pale, true); F.box(P, c - 0.46, c + 0.46, 3.86, 4.02, -0.79, 0.1, carved, true); }
  const g = w - 0.84, z = -0.35; for (const s of SIDES) { const [x0, x1] = s < 0 ? [-g, -0.04] : [0.04, g];
    bars(F, x0, x1, 0.12, 1.15, z, 0.085); bars(F, x0, x1, 1.2, 2.75, z, 0.17); for (const x of [x0, x1]) F.box(P, x - 0.035, x + 0.035, 0.05, 3, z - 0.035, z + 0.035, black, true);
    for (let i = 0; i < 4; i++) { const c = x0 + ((x1 - x0) * (i + 0.5)) / 4; F.band(P, c, 1.95, 0.1, 0.13, z - 0.02, z + 0.02, black, 0, 2 * Math.PI, 10); F.band(P, c, 2.98, 0.13, 0.17, z - 0.02, z + 0.02, black, 0, Math.PI, 8); }
    F.tube(P, [[s * g, 2.95, z, 0.035], [s * g * 0.75, 3.05, z, 0.035], [s * g * 0.4, 3.35, z, 0.035], [0, 3.5, z, 0.035]], black, 5); }
  F.tube(P, [[0, 2.8, z, 0.03], [0, 3.95, z, 0.012]], black, 5); W.colliders.addSeg(a[0], a[1], b[0], b[1], "b");
}
function terrace(geo, W) { // glass on a low cream wall, dark frames, red awning (photo of 21 June 2025)
  const base = terrain(1684, 630.5) + 0.12, cream = [0.42, 0.37, 0.3], red = [0.42, 0.018, 0.022], dark = [0.02, 0.02, 0.022];
  TERRACE.slice(0, 3).forEach((_, i) => { const { F, h } = side(geo, TERRACE, i, base), n = Math.max(1, Math.round((h * 2) / 1.35)); F.box(P, -h, h, -0.6, 0.45, -0.1, 0, cream); glassQuad(F, -h, h, 0.45, 2.75, -0.04, [0.12, 0.09, 0.06]);
    for (let k = 0; k <= n; k++) { const x = -h + (2 * h * k) / n; F.box(P, x - 0.035, x + 0.035, 0.45, 2.75, -0.06, 0.02, dark); } for (const y of [0.45, 0.95, 2.7]) F.box(P, -h, h, y, y + 0.06, -0.06, 0.02, dark);
    if (!i) awning(F, -h - 0.1, h + 0.1, 3.5, -1.5, 1.85, 0.65, red); });
  flat(geo, TERRACE, base + 2.78, dim(cream, 0.6)); W.colliders.addSeg(...TERRACE[3], ...TERRACE[0], "b"); W.colliders.addSeg(...TERRACE[0], ...TERRACE[1], "b"); W.colliders.addSeg(...TERRACE[1], ...TERRACE[2], "b");
}
export function buildOpera(geo, W) {
  const base = terrain(1638, -245) + 0.1; lodge(geo, W, RIGHT, base, 4.75, { w: 1.9, y0: 1.15, y1: 3.35 }); lodge(geo, W, LEFT, base, 4.4, { w: 1.05, y0: 1.2, y1: 3.1, court: 5, spikes: true }); gate(geo, W, RIGHT[1], LEFT[0], base); terrace(geo, W); rotundaColliders(W.colliders); buildLafayette(geo, W);
}
