// Comédie-Française, Salle Richelieu. Sizes, sources and doubts: references/palais-royal.md, section 1.
import { pierce } from "./sacre-coeur.js";
import { urn } from "./trinite.js";
import { fence } from "./ce-kit.js";
import { P, PI, SIDES, ST, STP, stone, pale, carved, shade, inside, slate, slateL, black, glass, gilt, dim, facing, side, inset, slopes, flat, panel, doric, pilaster, garland, spray, cornice, ironRail, stoneRail, dormer, sign, frameW } from "./pr-kit.js";

const BASE = 33.88, RING = [[1938.1, 1410.5], [1930.7, 1408.2], [1927.8, 1416.5], [1893, 1404.5], [1896, 1396.8], [1889.3, 1394.9], [1903.2, 1355.4], [1928.7, 1364.3], [1951.5, 1371.8]];
export const comedieBlock = (r) => r.length > 5 && Math.hypot(r[0][0] - 1938.1, r[0][1] - 1410.5) < 0.4 && Math.abs(r[2][0] - 1927.8) < 1;
const COL = 5.45, BALC = 6.65, ORD = 12.4, COR = 13.45, TOPW = 15.7, EDGE = 16.25, RAIL = 17.0, DEEP = 3.9;

function lantern(F, x, z) { F.box(P, x - 0.012, x + 0.012, 4.55, COL, z - 0.012, z + 0.012, black, true); for (const s of SIDES) F.tube(P, [[x, 4.75, z, 0.012], [x + s * 0.16, 4.05, z, 0.012]], black, 3, 0, false); F.lathe(P, x, z, [[0.03, 4.55], [0.12, 4.42], [0.2, 4.1], [0.21, 4.02]], black, 10); F.lathe("pgGlow", x, z, [[0.18, 4.02], [0.17, 3.75], [0.1, 3.52], [0.02, 3.46]], [0.5, 0.31, 0.11], 10); F.ball(P, x, 3.43, z, 0.04, 0.05, 0.04, black, 6, 4); }

// kind: "south" (Place Colette: fluted pilasters, carved panels, urns), "west" (Rue de Richelieu: plain strips, taller windows), "link" (short sides without balcony), "arches" (short sides with two arches), "plain"
function front(F, h, n, kind, { l = 0, r = 0, dorm = true, blinds = null } = {}) {
  const w = (2 * h) / n, X = (k) => -h + w * k, C = Array.from({ length: n }, (_, k) => X(k + 0.5)), S = kind === "south", O = S || kind === "west", open = kind !== "arches" && kind !== "plain", fine = S || kind === "link" || kind === "arches";
  if (open) { // the walk behind the columns
    for (let k = 0; k <= n; k++) { if (k && k < n) doric(F, X(k), -0.45, 0, COL, 0.37); else { const s = k ? -1 : 1, x = X(k); F.box("opStone", s > 0 ? x : x - 1.0, s > 0 ? x + 1.0 : x, -0.6, COL, -0.95, 0, ST, true); F.box(P, s > 0 ? x : x - 1.06, s > 0 ? x + 1.06 : x, COL - 0.35, COL - 0.05, -0.98, 0.06, pale); F.box(P, s > 0 ? x : x - 1.06, s > 0 ? x + 1.06 : x, -0.6, 0.5, -0.98, 0.06, pale); } }
    const a = -h + l, b = h - r, z = -DEEP; pierce(F, a, b, -0.2, COL, z, C.filter((c) => c - 0.95 > a && c + 0.95 < b).map((c, k) => ({ c, w: 1.75, f: k % 4 === 3 ? 0.05 : 0.95, s: 3.55 })), { t: STP, depth: 0.35, back: glass, ring: 0.16, out: 0.06, rt: pale, bars: true, inner: carved, edge: carved, n: 10 });
    for (let k = 1; k < n; k++) if (X(k) > a + 0.3 && X(k) < b - 0.3) { F.box(P, X(k) - 0.3, X(k) + 0.3, 0, COL, z, z + 0.24, stone); F.box(P, X(k) - 0.36, X(k) + 0.36, COL - 0.3, COL, z, z + 0.32, pale); }
    F.quad(P, [-h, COL, -0.02], [h, COL, -0.02], [h, COL, z], [-h, COL, z], [0, -1, 0], inside); F.quad("opStone", [-h, 0.03, z], [-h, 0.03, 0.2], [h, 0.03, 0.2], [h, 0.03, z], [0, 1, 0], [0.42, 0.41, 0.39], [0, h / 2, 0, 1]); F.box(P, -h, h, -0.6, 0.03, 0.05, 0.2, [0.33, 0.32, 0.3]);
    for (const c of C) lantern(F, c, -0.75);
  } else if (kind === "arches") { pierce(F, -h, h, -0.6, COL, 0, C.map((c) => ({ c, w: 1.9, f: 0.1, s: 3.5 })), { t: ST, depth: 0.5, ring: 0.2, out: 0.08, rt: pale, bars: true, inner: carved, n: 12 }); for (const c of C) { F.quad("pgGlow", [c - 0.8, 0.9, -0.44], [c + 0.8, 0.9, -0.44], [c + 0.8, 2.6, -0.44], [c - 0.8, 2.6, -0.44], [0, 0, 1], [0.075, 0.048, 0.02]); } }
  else panel(F, -h, h, -0.6, COL, 0, C.filter((_, k) => k % 2).map((x) => ({ x, w: 1.2, y0: 1.2, y1: 4 })));
  // entablature and balcony
  F.box("opStone", -h, h, COL, 5.85, -0.9, 0.02, STP, true); if (O) { F.box(P, -h, h, 5.85, 6.0, -0.2, 0.12, pale); const m = n * 4; for (let i = 0; i <= m; i++) { const x = -h + 0.18 + ((2 * h - 0.36) * i) / m; F.box(P, x - 0.13, x + 0.13, 6.0, 6.32, 0, 0.88, pale); F.box(P, x - 0.13, x + 0.13, 5.88, 6.02, 0, 0.5, carved); }
    F.quad(P, [-h, 6.32, 0], [h, 6.32, 0], [h, 6.32, 1.02], [-h, 6.32, 1.02], [0, -1, 0], shade); F.box(P, -h - 0.55, h + 0.55, 6.33, 6.48, -0.2, 1.02, pale); F.box(P, -h - 0.62, h + 0.62, 6.48, BALC, -0.2, 1.12, pale); ironRail(F, -h - 0.5, h + 0.5, BALC, 1.05, 1.0, n); for (const s of SIDES) { const x = s * (h + 0.5); F.box(P, x - 0.03, x + 0.03, BALC + 0.98, BALC + 1.05, 0, 1, black, true); for (let i = 0; i < 6; i++) F.box(P, x - 0.015, x + 0.015, BALC, BALC + 1, 0.08 + i * 0.16, 0.11 + i * 0.16, black, true); } }
  else { cornice(F, -h, h, 5.95, BALC, 0.4); for (const c of C) stoneRail(F, c - 0.75, c + 0.75, BALC, 0.75, 0.05); }
  // two storeys under the great order
  const y0 = O ? BALC + 0.05 : BALC + 0.75, ops = [], tall = kind === "west"; C.forEach((x, k) => { ops.push({ x, w: tall ? 1.2 : 1.26, y0, y1: tall ? 9.95 : 9.55, rows: tall ? 5 : 4, blind: blinds ? blinds[k] : 0 }); if (kind !== "arches") ops.push({ x, w: tall ? 1.12 : 1.05, y0: tall ? 11.05 : 10.9, y1: 12.15, rows: 2, rail: tall ? 0.4 : 0.75 }); }); panel(F, -h, h, BALC, ORD, 0, ops);
  for (const x of C) { if (kind === "arches") { F.box(P, x - 0.95, x + 0.95, 10.9, 12.0, 0, 0.05, pale); F.box(P, x - 0.82, x + 0.82, 11.02, 11.88, 0.05, 0.055, carved); F.ball(P, x, 11.45, 0.06, 0.3, 0.32, 0.12, pale, 10, 6); for (const s of SIDES) garland(F, x + s * 0.55, 11.6, 0.05, 0.42, stone); }
    if (fine) { spray(F, x, 9.68, 0.02, 1.05, 0.5); F.box(P, x - 0.85, x + 0.85, 10.28, 10.42, 0, 0.2, pale); for (const s of SIDES) F.box(P, x + s * 0.72 - 0.07, x + s * 0.72 + 0.07, 10.02, 10.28, 0, 0.14, carved); if (kind !== "arches") garland(F, x, 10.78, 0.02, 0.86); }
    else if (tall) { F.box(P, x - 0.82, x + 0.82, 10.3, 10.42, 0, 0.12, pale); F.box(P, x - 0.72, x + 0.72, 10.9, 11.03, 0, 0.16, pale); } }
  if (kind !== "plain") for (let k = 0; k <= n; k++) { const e = !k || k === n, x = !k ? -h + 0.42 : k === n ? h - 0.42 : X(k); pilaster(F, x, BALC, ORD, e ? 0.78 : 0.56, 0, { flutes: fine ? 5 : 0, d: fine ? 0.17 : 0.11, cap: 0.85 }); }
  F.box("opStone", -h, h, ORD, 12.78, -0.1, 0.16, STP); cornice(F, -h, h, 12.78, COR, 0.62, { teeth: O ? 0.3 : 0.32, ret: O ? 0.3 : 0 });
  // top storey, balustrade
  panel(F, -h, h, COR, TOPW, 0, C.map((x) => ({ x, w: 1.02, y0: 13.98, y1: 15.35, rows: 2, rail: S ? 0.75 : 0.3 })), { trim: 0.12 });
  for (let k = 0; k <= n; k++) { const x = !k ? -h + 0.36 : k === n ? h - 0.36 : X(k); if (fine) pilaster(F, x, COR, TOPW - 0.05, 0.5, 0, { flutes: 4, d: 0.12, cap: 0.42 }); else F.box(P, x - 0.28, x + 0.28, COR + 0.1, TOPW, 0, 0.05, pale); } if (tall) for (const x of C) stoneRail(F, x - 0.5, x + 0.5, COR + 0.03, 0.42, 0.02, { step: 0.2, posts: false });
  cornice(F, -h, h, TOPW, EDGE, 0.42, { teeth: 0.22, ret: O ? 0.2 : 0 }); for (let k = 0; k < n; k++) stoneRail(F, X(k) + 0.34, X(k + 1) - 0.34, EDGE, RAIL - EDGE, 0.06, { step: 0.27, posts: false }); for (let k = 0; k <= n; k++) { const x = !k ? -h + 0.2 : k === n ? h - 0.2 : X(k); F.box(P, x - 0.36, x + 0.36, EDGE, RAIL + 0.03, -0.18, 0.3, pale, true); if (S) urn(F, x, RAIL + 0.03, 0.06, 1.0, stone, pale); }
  if (dorm) for (const x of C) dormer(F, x, 17.05, -0.62, 0.98, 1.95, { d: 2.2 });
}

export function buildComedie(geo, W) {
  const E = (i, n, kind, o) => { const K = side(geo, RING, i, BASE); front(K.F, K.h, n, kind, o); return K; }, B = [0.35, 0.5, 0.9, 0.3, 1, 0, 0.35, 0.4, 0.35, 0, 1, 0.3, 0];
  E(0, 3, "arches"); E(1, 3, "link", { l: 0, r: DEEP }); const S = E(2, 13, "south", { l: DEEP, r: 0, blinds: B }), L = E(3, 3, "link", { l: 0, r: DEEP }); E(4, 2, "arches"); const R = E(5, 15, "west", { l: 0, r: 0 }); E(6, 9, "plain", {});
  for (const K of [S, R]) sign(K.F, "name", -2.7, 2.7, BALC + 0.12, BALC + 0.96, 1.07); // gilt lettering on the ironwork (photos k1, c5)
  const roof = RING.map((_, i) => (i > 6 ? 0 : 1)), top = slopes(geo, RING, roof, [[0.3, BASE + EDGE], [0.75, BASE + 18.4], [1.5, BASE + 20.1], [2.5, BASE + 21.0], [6.2, BASE + 22.0]], [slate, slate, slate, slateL]); flat(geo, top, BASE + 22, slateL);
  // the block over the auditorium: wall from 21 to 26 m, curved roof, cap (laser)
  { const w = (q, p) => [1903.2 + 0.9432 * q - 0.3322 * p, 1355.4 + 0.3322 * q + 0.9432 * p], Q = [w(2.8, 2.8), w(44, 2.8), w(44, 27.2), w(2.8, 27.2)], one = [1, 1, 1, 1]; for (let i = 0; i < 4; i++) { const { F, h } = side(geo, Q, i, BASE); if (i % 2) { const n = 4; panel(F, -h, h, 20.6, 25.6, 0, [-2.2, 0, 2.2].map((x) => ({ x, w: 1.5, y0: 22.4, y1: 24.6, rows: 3 })), { trim: 0.18 }); for (const s of SIDES) for (let k = 0; k < n; k++) { const x = s * (4.6 + k * 1.95); if (Math.abs(x) > h - 1) continue; F.disc("opGlass", x, 23.6, 0.03, 0.42, glass, 14); F.band(P, x, 23.6, 0.42, 0.6, 0, 0.08, pale, 0, PI * 2, 16); } } else panel(F, -h, h, 20.6, 25.6, 0, []); cornice(F, -h, h, 25.6, 26.3, 0.4, { ret: 0.4 }); F.box(P, -h, h, 21.9, 22.05, 0, 0.12, pale); }
    const t = slopes(geo, Q, one, [[0, BASE + 26.3], [1.2, BASE + 27.3], [3.6, BASE + 28.7], [6.4, BASE + 30.1], [9.4, BASE + 30.9]], [slateL, slateL, slateL, slateL]); flat(geo, t, BASE + 30.9, slateL); const { F } = facing(geo, w(14.5, 16), BASE, 0.94, 0.33); F.box(P, -2.4, 2.4, 30.6, 33.6, -2, 2, slate, true); F.box(P, -2.7, 2.7, 33.6, 33.85, -2.3, 2.3, slateL, true); }
  // three red banners at the corner, as in photo c5 (2015)
  { const w = (2 * S.h) / 13; ["banA", "banB", "banC"].forEach((id, k) => { const x = -S.h + w * (k + 1); sign(S.F, id, x - 0.62, x + 0.62, 7.6, 13.2, 0.78); S.F.box(P, x - 0.66, x + 0.66, 13.2, 13.26, 0.74, 0.8, black, true); }); }
  fence(W, RING);
}
