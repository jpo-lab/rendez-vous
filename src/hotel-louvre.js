// Hôtel du Louvre (1855, rebuilt 1887), the block between Rue de Rivoli, Rue de Rohan, Place André-Malraux and Place du Palais-Royal.
// Sources and doubts: references/listed-buildings.md.
import { starts, floorsOf, arcade, shops, mansard, letter, tricolore, middles, ST, STP, P, SIDES, carved, gilt, side, cornice, stoneRail, ironRail, chimney, facing, dim, pale, black, glassQuad, dark, fence, pierce, plain } from "./block-kit.js";
import { pilaster } from "./pr-kit.js";

const B = 33.75, R = [[1866.1, 1472.8], [1874.2, 1450], [1888.3, 1443.6], [1930.8, 1460.6], [1916.7, 1497.7]]; // sides: Rohan, corner, Saint-Honoré, Palais-Royal, Rivoli
export const hotelBlock = (o) => starts(o, 1900.9, 1448.7, 5) || starts(o, 1887.4, 1483.3, 6) || starts(o, 1920.8, 1498.2, 4) || starts(o, 1936.7, 1466.2, 4); // the last two are 23 m towers on the pavement in the map; the laser survey shows nothing there
const attic = (F, h, n) => { cornice(F, -h, h, 21.4, 22.1, 0.75, { teeth: 0.4 }); ironRail(F, -h, h, 22.1, 0.85, 0.62, n); };
export function buildHotelLouvre(geo, W) {
  const K = R.map((_, i) => side(geo, R, i, B)), N = [6, 5, 13, 10, 14];
  const upper = (F, h, n, w = 1.4) => { floorsOf(F, h, n, [[7.2, 12.4, { iron: 1, y0: 0.1, y1: 1.4, head: "flat" }], [12.4, 17.6, { rail: 1, y0: 0.7, y1: 1.3, head: "key" }], [17.6, 21.5, { iron: 1, y0: 0.1, y1: 1.2 }]], { w }); attic(F, h, n); };
  for (const i of [3, 4]) { const { F, h } = K[i]; arcade(F, h, N[i], 6.95, { w: 2.95, depth: 1.6 }); cornice(F, -h, h, 6.75, 7.2, 0.5, { teeth: 0.4 }); upper(F, h, N[i]); }
  { const { F, h } = K[0]; shops(F, h, N[0], 6.95, { mezz: 4.6 }); upper(F, h, N[0]); } // Rue de Rohan: shops and a low glazed floor (photo w1)
  { const { F, h } = K[2]; shops(F, h, N[2], 6.95, { mezz: 4.6 }); upper(F, h, N[2]); }
  { // the corner with the main door (photos h1, h2)
    const { F, h } = K[1], X = middles(h, 5), w = (2 * h) / 5; F.box("opGlass", -h, h, 0.2, 5.6, -1.4, -1.35, [0.1, 0.078, 0.048]); F.box(P, -h, h, -1.5, 0.12, -1.4, 0, pale, true); F.quad(P, [-h, 5.6, 0], [h, 5.6, 0], [h, 5.6, -1.4], [-h, 5.6, -1.4], [0, -1, 0], dim(pale, 0.5));
    for (let i = 0; i <= 5; i++) { const x = Math.max(-h + 0.42, Math.min(h - 0.42, -h + w * i)); F.box("opStone", x - 0.42, x + 0.42, -1, 5.6, -1.4, -0.55, STP, true); F.lathe(P, x, -0.1, [[0.46, 0], [0.46, 0.35], [0.36, 0.5], [0.33, 4.6], [0.3, 4.95]], dim(pale, 0.8), 16); F.box(P, x - 0.46, x + 0.46, 5.35, 5.6, -0.55, 0.36, gilt); for (const s of SIDES) F.ball(P, x + s * 0.4, 5.15, 0.05, 0.2, 0.22, 0.24, gilt, 10, 6); }
    for (const x of X) { F.box(P, x - 0.03, x + 0.03, 0.2, 5.6, -1.35, -1.28, black); F.box(P, x - w / 2, x + w / 2, 3.1, 3.2, -1.35, -1.28, black); } F.box("opStone", -h, h, 5.6, 6.8, -1.4, 0.1, STP, true); letter(F, "HOTEL DU LOUVRE", 0, 5.78, 0.14, 0.95); cornice(F, -h, h, 6.75, 7.2, 0.5, { teeth: 0.4 });
    F.quad("opGlass", [-4.6, 3.65, 2.2], [4.6, 3.65, 2.2], [4.6, 3.95, 0], [-4.6, 3.95, 0], [0, 1, 0.1], [0.12, 0.13, 0.13]); F.quad("opGlass", [-4.6, 3.94, 0], [4.6, 3.94, 0], [4.6, 3.64, 2.2], [-4.6, 3.64, 2.2], [0, -1, 0], [0.1, 0.1, 0.09]); F.box(P, -4.65, 4.65, 3.55, 3.72, 2.16, 2.22, black, true); for (const x of [-4.6, 4.6]) F.box(P, x - 0.03, x + 0.03, 3.6, 3.95, 0, 2.2, black, true);
    floorsOf(F, h, 5, [[7.2, 12.4, { stone: 1, y0: 0.85, y1: 1.35, head: "tri", w: 1.45 }], [12.4, 17.6, { rail: 1, y0: 0.7, y1: 1.3, w: 1.4 }], [17.6, 21.5, { iron: 1, y0: 0.1, y1: 1.2, w: 1.3 }]]); for (let i = 0; i <= 5; i++) { const x = Math.max(-h + 0.36, Math.min(h - 0.36, -h + w * i)); for (const [a, b] of [[7.2, 12.2], [12.5, 17.2]]) pilaster(F, x, a, b, 0.6, 0, { flutes: 5, d: 0.16, cap: 0.7 }); }
    cornice(F, -h, h, 21.4, 22.1, 0.75, { teeth: 0.4 }); stoneRail(F, -h, h, 22.1, 0.9, 0.5, { step: 0.28 }); letter(F, "HOTEL DU LOUVRE", 0, 17.65, 0.98, 1.05, [1.1, 1.02, 0.8], 1.6); for (const x of [-1.2, 1.2]) tricolore(F, x, 3.9, 1.6); }
  letter(K[3].F, "HOTEL DU LOUVRE", 0, 12.55, 0.2, 0.9, [0.95, 0.9, 0.75], 1.8);
  mansard(geo, R, B, [[0.6, 22.1], [1.5, 24.2], [2.9, 25.7], [6.5, 26.6]], [1, 1, 1, 1, 1], { rows: [[22.2, 0.75, 0.95, 1.75], [24.45, 1.7, 0.8, 1.3, { tri: false }]], count: N });
  for (const [i, xs] of [[0, [-6]], [1, [-3, 3.4]], [2, [-15, -6, 4, 13]], [3, [-11, 0, 11]], [4, [-19, -9, 1, 11, 20]]]) for (const x of xs) chimney(K[i].F, x, -4.6, 2.6, 0.8, 25.5, 28.4);
  fence(W, R); }
