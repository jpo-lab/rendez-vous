// Théâtre Marigny and Théâtre du Rond-Point. Sizes, sources and doubts: references/champs-elysees-gardens.md, sections 4 and 5.
import { figure, capital } from "./garnier.js";
import { PI, SIDES, P, dim, facing, sides, lift, fence, pavilion, gable, white, zinc, copper, glassT, frameT, lead } from "./ce-kit.js";

const DRUM = [[283.6, 821.3], [275.6, 826.3], [268, 826.7], [260, 822.9], [255, 815.7], [254.3, 806.8], [258.1, 798.9], [265.4, 793.9], [274.3, 793.3], [282.2, 797.2], [287.2, 804.6], [287.6, 813.5]];
const LOW = [[268.2, 832.2], [257.6, 827], [250.8, 817.4], [250, 805.6], [255, 795.1], [264.6, 788.5], [276.5, 787.5], [287.1, 792.7], [293.9, 802.6], [294.2, 805.3], [293.1, 807.9], [281.8, 826.5], [280.2, 829.8], [278.2, 831.4]], ANNEX = [[281.8, 826.5], [287.4, 814.5], [293.1, 807.9], [300.9, 811.7], [301.3, 812.9], [292.6, 830.8], [291.5, 831.2]];
const stucco = [0.68, 0.66, 0.6], stuccoD = [0.52, 0.5, 0.45], doors = [0.022, 0.026, 0.036];

function mask(F, x, y, z, s) { // theatrical head with a crest, ribbons to the sides, drapery below
  const b = (a, h, d, u, v, w, t = stucco) => F.ball(P, x + a * s, y + h * s, z + d * s, u * s, v * s, w * s, t, 9, 6);
  b(0, 0, 0.14, 0.27, 0.4, 0.24); b(0, 0.34, 0.08, 0.36, 0.22, 0.2); b(0, 0.55, 0.05, 0.27, 0.2, 0.14); b(0, 0.02, 0.37, 0.045, 0.1, 0.06); for (const e of SIDES) { b(e * 0.1, 0.09, 0.32, 0.055, 0.03, 0.03, stuccoD); b(e * 0.42, 0.1, 0.04, 0.17, 0.13, 0.12); b(e * 0.62, 0.2, 0.02, 0.12, 0.08, 0.08); F.tube(P, [[x + e * 0.3 * s, y - 0.05 * s, z + 0.08 * s, 0.09 * s], [x + e * 0.42 * s, y - 0.4 * s, z + 0.06 * s, 0.11 * s], [x + e * 0.38 * s, y - 0.78 * s, z + 0.04 * s, 0.05 * s]], stucco, 6); }
  b(0, -0.2, 0.33, 0.09, 0.05, 0.05, stuccoD); b(0, -0.58, 0.08, 0.32, 0.26, 0.16); b(0, -0.86, 0.05, 0.14, 0.14, 0.1);
}
function marigny(geo, W) {
  const base = 32.35;
  sides(geo, DRUM, base, (F, h) => {
    F.quad(P, [-h, 7.4, 0], [h, 7.4, 0], [h, 16, 0], [-h, 16, 0], [0, 0, 1], stucco); F.box(P, -h, h, 8.4, 8.75, 0, 0.14, stucco);
    F.box(P, -h, h, 13.0, 13.25, 0, 0.1, stucco); F.box(P, -h, h, 14.0, 14.25, 0, 0.2, stucco); F.box(P, -h - 0.1, h + 0.1, 14.25, 14.55, 0, 0.45, stucco); F.box(P, -h - 0.15, h + 0.15, 14.55, 14.8, 0, 0.62, stucco); F.box(P, -h, h, 15.75, 16, -0.25, 0.1, stucco);
    const a = h - 1.45; for (const [x0, x1, y0, y1] of [[-a, a, 12.1, 12.28], [-a, a, 9.6, 9.78], [-a, -a + 0.18, 9.78, 12.1], [a - 0.18, a, 9.78, 12.1]]) F.box(P, x0, x1, y0, y1, 0, 0.09, stucco); F.quad(P, [-a + 0.18, 9.78, 0.02], [a - 0.18, 9.78, 0.02], [a - 0.18, 12.1, 0.02], [-a + 0.18, 12.1, 0.02], [0, 0, 1], [0.58, 0.54, 0.44]);
    mask(F, 0, 12.75, 0.05, 1.32);
    for (const s of SIDES) { const x = (u) => s * (h - u), bx = (u0, u1, y0, y1, z1, t = stucco) => F.box(P, Math.min(x(u0), x(u1)), Math.max(x(u0), x(u1)), y0, y1, 0, z1, t);
      bx(-0.03, 0.95, 7.6, 14.1, 0.22); bx(0.02, 0.62, 12.9, 13.9, 0.62); bx(0.06, 0.56, 11.3, 12.9, 0.5); bx(0.02, 0.62, 11.05, 11.3, 0.58); bx(0.14, 0.46, 10.65, 11.05, 0.42); for (const u of [0.14, 0.3, 0.46]) bx(u, u + 0.05, 11.4, 12.8, 0.55, stuccoD); // fluted console
      bx(-0.1, 1.0, 14.25, 14.8, 0.95); bx(-0.04, 0.85, 14.8, 16.6, 0.42); bx(-0.1, 0.95, 16.6, 16.85, 0.55); }
  });
  { const C = [270.95, 810.05], rows = [16, 20.3]; sides(geo, DRUM, base, (F, h, i, [p, q]) => { // roof: twelve slopes, then the lantern
    const { F: G, local } = facing(geo, C, base, (p[0] + q[0]) / 2 - C[0], (p[1] + q[1]) / 2 - C[1]), [a, b] = [local(p), local(q)].sort((u, v) => u[0] - v[0]), k = 4.1 / 17, s = [0.17, 0.18, 0.19];
    G.quad(P, [a[0], rows[0] - 0.4, a[1] - 0.3], [b[0], rows[0] - 0.4, b[1] - 0.3], [b[0] * k, rows[1], b[1] * k], [a[0] * k, rows[1], a[1] * k], [0, 0.95, 0.3], s);
    const w = 4 * Math.sin(PI / 12), d = 4 * Math.cos(PI / 12), O = (r) => [w * r, d * r]; const ring = (r0, y0, r1, y1, t, key = P, n = [0, 0, 1], uv) => { const [x0, z0] = O(r0), [x1, z1] = O(r1); G.quad(key, [-x0, y0, z0], [x0, y0, z0], [x1, y1, z1], [-x1, y1, z1], n, t, uv); };
    ring(1.08, 20.1, 1.08, 20.9, lead); ring(1.08, 20.9, 0.92, 21.05, lead, P, [0, 1, 0.2]); ring(0.9, 21, 0.9, 23.2, lead); { const [x] = O(0.9), z = O(0.9)[1] + 0.03; G.quad("opSign", [-x + 0.2, 21.3, z], [x - 0.2, 21.3, z], [x - 0.2, 22.9, z], [-x + 0.2, 22.9, z], [0, 0, 1], [0.75, 0.75, 0.75], [841 / 1024, 935 / 1024, 1 - 95 / 512, 1 - 1 / 512]); for (const e of SIDES) G.box(P, e * x - 0.14, e * x + 0.14, 21, 23.2, z - 0.1, z + 0.12, lead); }
    ring(0.95, 23.2, 1.22, 23.5, lead, P, [0, -0.6, 0.8]); ring(1.22, 23.5, 1.22, 23.85, lead); ring(1.22, 23.85, 0.12, 25.3, dim(lead, 0.8), P, [0, 0.95, 0.3]); if (!i) { G.lathe(P, 0, 0, [[0.5, 25.1], [0.28, 25.35], [0.2, 25.6], [0.42, 25.9], [0.44, 26.2], [0.25, 26.7], [0.02, 26.95]], lead, 12); } }); }
  sides(geo, LOW, base, (F, h, i, [p, q]) => { const inner = [p, q].map((v) => [v[0] - 270.95, v[1] - 810.05]), full = h > 5, top = 7.6;
    if (i >= 8 && i !== 12 && i !== 13) return; // the annex stands here
    const c = full ? [-3.72, 0, 3.72] : [], holes = c.flatMap((x) => [[x - 1.05, x + 1.05, 0.05, 3.75], [x - 1.05, x + 1.05, 5.25, 6.62]]); F.wall(P, -h, h, -0.6, top, 0, holes, stucco, 0.3);
    for (const x of c) { F.quad(P, [x - 1.05, 0.05, -0.2], [x + 1.05, 0.05, -0.2], [x + 1.05, 3.75, -0.2], [x - 1.05, 3.75, -0.2], [0, 0, 1], doors); F.band(P, x, 2.75, 0.72, 0.8, -0.2, -0.13, [0.07, 0.075, 0.09], 0, PI, 12); for (const d of [-0.76, 0, 0.76]) F.box(P, x + d - 0.03, x + d + 0.03, 0.1, 2.75, -0.2, -0.13, [0.07, 0.075, 0.09]);
      F.band(P, x, 4.98, 1.62, 2.1, -0.06, 0.012, stucco, PI * 0.28, PI * 0.72, 8); for (const s of SIDES) F.box(P, x + s * 1.42 - 0.2, x + s * 1.42 + 0.2, 0, 4.0, 0, 0.13, stucco), F.box(P, x + s * 1.42 - 0.25, x + s * 1.42 + 0.25, 3.8, 4.0, 0, 0.2, stucco); } // low arches over the upper windows
    if (full) { F.box(P, -5, 5, 4.72, 4.86, 0, 0.3, stucco); F.box(P, -5.1, 5.1, 4.86, 5.05, 0, 0.55, stucco); } for (const s of SIDES) F.box(P, Math.min(s * (h - 0.8), s * h), Math.max(s * (h - 0.8), s * h), -0.6, 6.95, 0, 0.1, stucco);
    F.box(P, -h - 0.1, h + 0.1, 6.95, 7.1, 0, 0.2, stucco); F.box(P, -h - 0.12, h + 0.12, 7.3, 7.6, 0, 0.35, stucco);
    { const { F: G, local } = facing(geo, [270.95, 810.05], base, inner[0][0] + inner[1][0], inner[0][1] + inner[1][1]), [a, b] = [local(p), local(q)].sort((u, v) => u[0] - v[0]), m = (v) => { const r = Math.hypot(...v); return [v[0] * 16.6 / r, 8.35, v[1] * 16.6 / r]; }; G.quad(P, [a[0], 7.6, a[1]], [b[0], 7.6, b[1]], m(b), m(a), [0, 0.97, 0.2], zinc); }
    if (i === 0 || i === 1 || i === 13) { const D = 4.6, x0 = -h, x1 = h; // glazed restaurant terrace with its striped awning
      const y0 = 0.35, y1 = 3.3; F.box(P, x0, x1, -0.4, y0, 0.2, D + 0.25, [0.4, 0.37, 0.3], true); F.quad(P, [x0, 3.75, 0.2], [x1, 3.75, 0.2], [x1, y1 + 0.1, D], [x0, y1 + 0.1, D], [0, 0.98, 0.15], [0.12, 0.125, 0.13]);
      F.quad("opGlass", [x0, y0, D - 0.05], [x1, y0, D - 0.05], [x1, y1, D - 0.05], [x0, y1, D - 0.05], [0, 0, 1], glassT); F.box(P, x0, x1, y0, y0 + 0.5, D - 0.04, D, frameT); F.box(P, x0, x1, y1 - 0.2, y1 + 0.1, D - 0.1, D + 0.02, frameT); for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 10) F.box(P, x - 0.05, x + 0.05, y0, y1, D - 0.05, D + 0.05, frameT); F.quad(P, [x0, y0 + 0.5, D - 0.02], [x1, y0 + 0.5, D - 0.02], [x1, y0 + 1.15, D - 0.02], [x0, y0 + 1.15, D - 0.02], [0, 0, 1], [0.42, 0.42, 0.38]);
      const V = [0.02, 0.98 * ((x1 - x0) / 12), 1 - 199 / 512, 1 - 101 / 512]; F.quad("opSign", [x0, 2.65, D + 1.15], [x1, 2.65, D + 1.15], [x1, 3.42, D - 0.05], [x0, 3.42, D - 0.05], [0, 0.8, 0.6], [0.75, 0.75, 0.75], V); F.quad("opSign", [x0, 2.4, D + 1.15], [x1, 2.4, D + 1.15], [x1, 2.66, D + 1.15], [x0, 2.66, D + 1.15], [0, 0, 1], [0.7, 0.7, 0.7], V); }
  });
  pavilion(geo, W, ANNEX, base, 16, { t: stucco, trim: stucco, cornice: 0.25 }); fence(W, LOW);
  for (const [a, b] of [[[253.7, 830.6], [266, 836.6]], [[266, 836.6], [279, 836]]]) W.colliders.addSeg(...a, ...b, "b");
}

// ---------- Théâtre du Rond-Point ----------
const C = [70.4, 921.6], PORT = [0.908, 0.418]; // centre and the direction of the portico
const ivory = [0.6, 0.545, 0.43], ivoryL = [0.68, 0.63, 0.52], ivoryD = [0.45, 0.4, 0.3];
function rondPoint(geo, W) {
  const base = 32.6, { F, at, w } = facing(geo, C, base, ...PORT), R = 20.2, T = 13;
  const N = 40, bay = (a) => at(R * Math.sin(a), R * Math.cos(a), Math.sin(a), Math.cos(a)); // a: angle from the portico, viewer's right positive
  for (let i = 0; i < N; i++) { const a = ((i + 0.5) / N) * 2 * PI, h = R * Math.tan(PI / N), G = bay(a), m = i % 4; // nine degrees each
    G.quad("opStone", [-h, -0.7, 0], [h, -0.7, 0], [h, 7, 0], [-h, 7, 0], [0, 0, 1], lift(ivory), [0, h / 2, 0, 1.9]); for (let y = 1.3; y < 6.9; y += 0.56) G.box(P, -h, h, y, y + 0.035, 0, 0.012, ivoryD); G.box(P, -h, h, 0.9, 1.15, 0, 0.12, ivoryL); // banded stone
    G.box(P, -h, h, 7, 7.3, 0, 0.16, ivoryL); G.box(P, -h, h, 7.9, 8.2, 0, 0.2, ivoryL); G.box(P, -h, h, 8.2, 8.4, 0, 0.32, ivoryL); G.quad(P, [-h, 7.3, 0], [h, 7.3, 0], [h, 12.2, 0], [-h, 12.2, 0], [0, 0, 1], ivoryL);
    const x0 = -h + 0.42, x1 = h - 0.42; G.quad(P, [x0, 8.9, 0.02], [x1, 8.9, 0.02], [x1, 11.4, 0.02], [x0, 11.4, 0.02], [0, 0, 1], [0.6, 0.5, 0.33]); for (const [a0, a1, b0, b1] of [[x0, x1, 11.32, 11.42], [x0, x1, 8.88, 8.98], [x0, x0 + 0.1, 8.9, 11.4], [x1 - 0.1, x1, 8.9, 11.4]]) G.box(P, a0, a1, b0, b1, 0, 0.07, ivory);
    G.box(P, -h, h, 11.9, 12.2, 0, 0.12, ivoryL); G.box(P, -h - 0.02, h + 0.02, 12.2, 12.55, -0.2, 0.42, ivoryL); G.box(P, -h - 0.03, h + 0.03, 12.55, 12.8, -0.2, 0.72, ivoryL); G.box(P, -h - 0.03, h + 0.03, 12.8, T, -0.5, 0.85, zinc);
    // at the left end of each panel: a pier with a crouching beast every fourth, a slim pilaster between
    const Q = bay((i / N) * 2 * PI), pier = m === 2; if (pier) { Q.box(P, -0.55, 0.55, -0.7, 12.2, -0.1, 0.42, ivoryL); Q.box(P, -0.7, 0.7, 7.9, 8.4, 0, 0.6, ivoryL); Q.box(P, -0.62, 0.62, 12.2, 13.35, -0.2, 0.95, ivoryL); Q.ball(P, 0, 13.45, 1.1, 0.28, 0.3, 0.42, ivoryD, 8, 5); Q.ball(P, 0, 13.55, 1.5, 0.2, 0.22, 0.24, ivoryD, 7, 5); Q.box(P, -0.3, 0.3, 13.1, 13.35, 0.9, 1.6, ivoryL); }
    else { Q.box(P, -0.3, 0.3, 8.4, 11.5, 0, 0.16, ivoryL); Q.box(P, -0.38, 0.38, 11.5, 11.9, 0, 0.26, ivory); }
    if (m === 0 && Math.abs(Math.sin(((i / N) * 2 * PI) / 2)) > 0.1 && !westwards((i / N) * 2 * PI)) { Q.box(P, -0.62, 0.62, 1.5, 4.0, 0, 0.1, [0.13, 0.125, 0.12]); for (let y = 1.6; y < 3.95; y += 0.16) Q.box(P, -0.6, 0.6, y, y + 0.05, 0.1, 0.13, [0.2, 0.195, 0.185]); for (const s of SIDES) Q.box(P, s * 0.78 - 0.16, s * 0.78 + 0.16, 1.35, 4.1, 0, 0.2, ivoryL); Q.box(P, -1.05, 1.05, 1.1, 1.38, 0, 0.36, ivoryL); Q.box(P, -1, 1, 4.1, 4.5, 0, 0.22, ivoryL); gable(Q, -1, 1, 4.62, 0.45, 0, 0.3, ivoryL, ivoryL); } }
  // roof: gutter, copper skirt, ring of skylights, copper cone, lantern
  F.lathe(P, 0, 0, [[R + 0.6, T], [16.9, 15.4]], copper, 60); F.lathe("opGlass", 0, 0, [[16.9, 15.42], [14.9, 16.6]], [0.09, 0.105, 0.11], 60); F.lathe(P, 0, 0, [[14.9, 16.62], [2.6, 21.3]], copper, 60);
  for (let i = 0; i < 48; i++) { const a = (i / 48) * 2 * PI, c = Math.cos(a), s = Math.sin(a); F.tube(P, [[c * 16.9, 15.46, s * 16.9, 0.06], [c * 14.9, 16.66, s * 14.9, 0.06]], lead, 4, 0, false); F.tube(P, [[c * 14.8, 16.7, s * 14.8, 0.045], [c * 2.7, 21.3, s * 2.7, 0.03]], dim(copper, 0.82), 4, 0, false); }
  F.lathe(P, 0, 0, [[2.5, 21], [2.5, 21.5], [2.1, 21.6], [2.1, 23.2], [2.6, 23.4], [2.6, 23.6], [0.3, 24.6], [0.05, 25.4]], lead, 16, { hard: true }); for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI; F.tube(P, [[Math.cos(a) * 2.14, 21.6, Math.sin(a) * 2.14, 0.1], [Math.cos(a) * 2.14, 23.2, Math.sin(a) * 2.14, 0.1]], dim(lead, 1.3), 5, 0, false); } F.tube(P, [[0, 25.3, 0, 0.05], [0, 28.5, 0, 0.025]], lead, 5);
  // portico
  const Z = 25.6, X = [-3.95, -1.3, 1.3, 3.95], E = 6.45; F.box(P, -4.8, 4.8, -0.4, 0.15, 18, Z + 0.9, [0.33, 0.3, 0.25]);
  for (const x of X) { F.lathe(P, x, Z, [[0.56, 0.15], [0.56, 0.32], [0.48, 0.38], [0.52, 0.5], [0.42, 0.6]], ivoryL, 16, { hard: true }); F.shaft(P, x, Z, 0.6, 5.55, 0.4, 0.34, ivoryL, 16); capital(F, P, x, Z, 5.55, E, 0.35, ivoryL); } for (const s of SIDES) { F.box(P, s * 3.95 - 0.42, s * 3.95 + 0.42, 0.15, E, 19.4, 20.45, ivoryL); }
  F.box(P, -4.45, 4.45, E, E + 0.42, Z - 0.42, Z + 0.4, ivoryL, true); F.box(P, -4.5, 4.5, E + 0.42, E + 1.35, Z - 0.42, Z + 0.36, ivory, true); for (const s of SIDES) { F.box(P, Math.min(s * 3.65, s * 4.45), Math.max(s * 3.65, s * 4.45), E, E + 1.35, 19.6, Z, ivoryL, true); }
  F.sign("panorama", -1.55, 1.55, E + 0.5, E + 1.24, Z + 0.45); F.box(P, -1.65, 1.65, E + 0.42, E + 1.32, Z + 0.3, Z + 0.43, ivoryL); for (const s of SIDES) for (let i = 0; i < 3; i++) { const x = s * (1.95 + i * 0.95); F.tube(P, [[x, E + 1.15, Z + 0.4, 0.06], [x + s * 0.24, E + 0.82, Z + 0.46, 0.12], [x + s * 0.5, E + 0.76, Z + 0.46, 0.13], [x + s * 0.75, E + 0.86, Z + 0.46, 0.12], [x + s * 0.92, E + 1.15, Z + 0.4, 0.06]], ivoryL, 6); }
  F.box(P, -4.75, 4.75, E + 1.35, E + 1.6, 19.6, Z + 0.62, ivoryL, true); gable(F, -4.8, 4.8, E + 1.72, 2.05, 18.5, Z + 0.55, ivoryL, lead); // tympanum: two children holding a crowned shield, scrolls
  { const z = Z + 0.5, y = E + 1.8; F.ball(P, 0, y + 0.6, z, 0.3, 0.42, 0.12, ivoryD, 10, 6); F.box(P, -0.2, 0.2, y + 1.02, y + 1.22, z - 0.05, z + 0.12, ivoryL); for (const s of SIDES) { figure(F, P, s * 0.62, y - 0.02, z + 0.04, 0.72, s * -0.6, ivoryL).bare([[-0.15, 1.2, 0.15], [0.15, 1.2, 0.15]], [[[-0.1, 0.46, 0.05], [-0.1, 0.05, 0]], [[0.12, 0.48, 0.02], [0.16, 0.05, -0.05]]]); for (let i = 0; i < 4; i++) { const x = s * (1.25 + i * 0.6), k = 0.26 - i * 0.045; F.band(P, x, y + k + 0.06, k * 0.55, k, z - 0.05, z + 0.07, ivoryL, 0, 2 * PI, 10); } } }
  { const z = 20.35; F.box(P, -3.6, 3.6, 0, E, z - 1.6, z, ivory); F.quad(P, [-3.7, E + 0.4, 19.6], [3.7, E + 0.4, 19.6], [3.7, E + 0.4, Z], [-3.7, E + 0.4, Z], [0, -1, 0], ivoryD); F.box(P, -0.95, 0.95, 0.15, 3.5, z, z + 0.05, [0.03, 0.035, 0.045]); for (const s of SIDES) { F.box(P, s * 1.1 - 0.15, s * 1.1 + 0.15, 0.15, 3.7, z, z + 0.16, ivoryL); F.box(P, s * 2.5 - 0.4, s * 2.5 + 0.4, 1.7, 2.9, z, z + 0.04, glassT); F.box(P, s * 2.5 - 0.6, s * 2.5 + 0.6, 2.95, 3.2, z, z + 0.16, ivoryL); } F.box(P, -1.3, 1.3, 3.7, 4.0, z, z + 0.24, ivoryL); for (const x of [-2.4, 0, 2.4]) { F.band(P, x, 5.1, 0.38, 0.5, z, z + 0.09, ivoryL, 0, 2 * PI, 14); F.disc(P, x, 5.1, z + 0.03, 0.4, [0.5, 0.42, 0.3]); } }
  for (let i = 0; i < 3; i++) for (let x = X[i] + 0.45; x < X[i + 1] - 0.4; x += 0.14) F.box(P, x - 0.012, x + 0.012, 0.15, 2.05, Z - 0.9, Z - 0.876, frameT); F.box(P, X[0], X[3], 1.9, 1.94, Z - 0.92, Z - 0.86, frameT);
  { const p = [-4.9, 4.9].map((x) => [w(x, 19), w(x, Z + 0.7)]); for (const [a, b] of [...p, [p[0][1], p[1][1]]]) W.colliders.addSeg(...a, ...b, "b"); fence(W, Array.from({ length: 24 }, (_, i) => w(R * Math.cos((i / 24) * 2 * PI), R * Math.sin((i / 24) * 2 * PI)))); }
  // the west wing, two storeys, with its gable; behind it the drum
  const WING = [[34.4, 923.5], [39.9, 912], [43.7, 904], [49.8, 891.6], [59, 896.1], [66.8, 901.4], [56.3, 906.8], [50.2, 920], [52.7, 931.1]];
  pavilion(geo, W, WING, base, 7.6, { step: 3.1, rows: [[0.7, 3.0, 1.25], [4.5, 6.4, 1.25]], t: [0.62, 0.55, 0.39], trim: white, bare: [4, 5, 6, 7], top: lead });
  { const { F: G } = facing(geo, [54.4, 893.85], base, 4.5, -9.2); gable(G, -4.4, 4.4, 7.6, 2.1, -9, 0.12, white, lead); G.disc(P, 0, 8.45, 0.1, 0.42, glassT, 16); G.band(P, 0, 8.45, 0.42, 0.58, 0, 0.14, white, 0, 2 * PI, 16); const { F: H } = facing(geo, [41.8, 908], base, -9, -4.3); H.quad("opSign", [-2.1, 4.1, 0.5], [2.1, 4.1, 0.5], [2.1, 6.1, 0.5], [-2.1, 6.1, 0.5], [0, 0, 1], [0.8, 0.8, 0.8], [1 / 1024, 419 / 1024, 1 - 479 / 512, 1 - 281 / 512]); }
}
const westwards = (a) => { const l = Math.atan2(Math.sin(a), Math.cos(a)) * 57.3; return l > 138 || l < -138; }; // the wing hides these windows

export function buildCeTheatres(geo, W) { marigny(geo, W); rondPoint(geo, W); }
