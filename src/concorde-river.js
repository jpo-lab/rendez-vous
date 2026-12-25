// Pont de la Concorde (Perronet, 1791, widened 1932) and the river front of the Assemblée nationale (Palais Bourbon).
// Sizes and their evidence: references/concorde.md, sections 4 and 5.
import { frame, capital, figure } from "./garnier.js";
import { taper } from "./sacre-coeur.js";
import { uvs, siteAt } from "./concorde.js";
import { holes } from "./concorde-palaces.js";

const PI = Math.PI, SIDES = [-1, 1];
const stone = [0.44, 0.395, 0.315], pale = [0.48, 0.435, 0.35], trim = [0.38, 0.335, 0.26], old = [0.27, 0.235, 0.18], soot = [0.15, 0.13, 0.098], wet = [0.12, 0.125, 0.09], shade = [0.16, 0.14, 0.11];

// ---------- the bridge ----------
const C = [706.4, 1398.4], P = [0.8998, 0.4362], T = [0.4362, -0.8998], BED = 26.5, UP = 8.2; // middle, eastwards, northwards; riverbed level and the pavement above it
const PIERS = [43.3, 12, -21.9, -53], ARCHES = [[-79.5, -54.5], [-51.5, -23.4], [-20.4, 10.5], [13.5, 41.7], [44.7, 69.7]], S0 = -84, S1 = 74, FACES = [[1, 18.2], [-1, 19.2]];
const SPRING = UP - 4.3, CROWN = UP - 1.55, EDGE = UP - 0.95; // springing and crown of the arches, underside of the cornice
export const concordeBridge = (b) => { const p = b.p, on = (i) => { const x = p[i] / 100 - C[0], z = p[i + 1] / 100 - C[1]; return Math.abs(x * P[0] + z * P[1]) < 6 && Math.abs(x * T[0] + z * T[1]) < 90; }; return on(0) && on(p.length - 3); };

export const concordeDeck = (x, z) => { const a = x - C[0], b = z - C[1], o = Math.abs(a * P[0] + b * P[1]), s = a * T[0] + b * T[1]; return o > 16.5 && o < 23.5 && s > -79 && s < 70 ? BED + UP - 0.02 : null; }; // the surveyed pavement runs out onto the pier blocks

export function buildBridge(geo, W) {
  const site = siteAt(C, P);
  for (const [dir, face] of FACES) {
    const at = (s) => { const F = frame(geo, BED, uvs, 0, -s, dir, 0, site); return F; }, sx = (s, s0) => dir * (s - s0); // in the frame at s0, x runs to the viewer's right
    const span = (s0, a, b) => { const p = sx(a, s0), q = sx(b, s0); return [Math.min(p, q), Math.max(p, q)]; };
    for (const [a, b] of ARCHES) { // face over the arch, fanned joints, soffit
      const s0 = (a + b) / 2, F = at(s0), r = (b - a) / 2, h = CROWN - SPRING, R = (r * r + h * h) / (2 * h), cy = CROWN - R, y = (x) => cy + Math.sqrt(R * R - x * x), n = 28;
      for (let i = 0; i < n; i++) { const p = -r + (2 * r * i) / n, q = p + (2 * r) / n, u = [p / 4, q / 4], m = (p + q) / 2;
        F.quad("ccStone", [p, y(p), face], [q, y(q), face], [q, EDGE, face], [p, EDGE, face], [0, 0, 1], [0.92, 0.91, 0.88], [...u, y(p) / 4, EDGE / 4]);
        F.quad("ccStone", [p, y(p), 0], [q, y(q), 0], [q, y(q), face], [p, y(p), face], [m / R, -1, 0], [0.36, 0.34, 0.3], [...u, 0, face / 4]);
        F.quad("ccPlain", [p, y(p), face + 0.04], [q, y(q), face + 0.04], [q, y(q) + 0.09, face + 0.04], [p, y(p) + 0.09, face + 0.04], [0, 0, 1], trim); }
      for (let i = 1; i < 46; i++) { const x = -r + (2 * r * i) / 46, d = [x / R, (y(x) - cy) / R], top = Math.min(EDGE, y(x) + 1.5), l = (top - y(x)) / d[1]; F.quad("ccPlain", [x - 0.018, y(x), face + 0.006], [x + 0.018, y(x), face + 0.006], [x + d[0] * l + 0.018, top, face + 0.006], [x + d[0] * l - 0.018, top, face + 0.006], [0, 0, 1], old); }
      for (const s of SIDES) { F.quad("ccStone", [s * r, -1, 0], [s * r, -1, face], [s * r, SPRING, face], [s * r, SPRING, 0], [-s, 0, 0], [0.55, 0.53, 0.47], [0, face / 4, -0.25, SPRING / 4]); F.box("ccPlain", Math.min(s * r, s * (r - 0.22)), Math.max(s * r, s * (r - 0.22)), SPRING - 0.35, SPRING, 0, face + 0.1, trim); } }
    const solid = (a, b) => { const s0 = (a + b) / 2, F = at(s0), [p, q] = span(s0, a, b); F.quad("ccStone", [p, -1, face], [q, -1, face], [q, EDGE, face], [p, EDGE, face], [0, 0, 1], [0.85, 0.83, 0.78], [p / 4, q / 4, -0.25, EDGE / 4]); };
    solid(S0, ARCHES[0][0]); solid(ARCHES[4][1], S1); for (let i = 0; i < 4; i++) solid(ARCHES[i][1], ARCHES[i + 1][0]);
    const cuts = [S0, ...[...PIERS, -81.5, 71.8].sort((a, b) => a - b), S1];
    for (let i = 0; i + 1 < cuts.length; i++) { // cornice on brackets, and the balustrade between two blocks
      const a = cuts[i] + (i ? 2.1 : 0), b = cuts[i + 1] - (i + 2 < cuts.length ? 2.1 : 0); if (b - a < 0.4) continue; const s0 = (a + b) / 2, F = at(s0), [p, q] = span(s0, a, b), len = q - p, m = Math.round(len / 0.86);
      F.box("ccPlain", p, q, EDGE - 0.14, EDGE, face - 0.3, face + 0.08, trim); for (let k = 0; k < m; k++) { const c = p + (len * (k + 0.5)) / m; F.box("ccPlain", c - 0.17, c + 0.17, EDGE + 0.12, EDGE + 0.46, face, face + 0.62, pale); F.box("ccPlain", c - 0.17, c + 0.17, EDGE - 0.02, EDGE + 0.12, face, face + 0.34, pale); }
      F.box("ccPlain", p, q, EDGE, EDGE + 0.46, face - 0.3, face + 0.03, old); F.box("ccPlain", p, q, EDGE + 0.46, EDGE + 0.62, face - 0.3, face + 0.78, stone); F.box("ccPlain", p, q, EDGE + 0.62, UP - 0.05, face - 0.3, face + 0.95, stone);
      const zf = face, foot = UP - 0.05, n = Math.max(1, Math.round((len - 0.9) / 3.4)), step = (len - 0.9) / n; F.box("ccPlain", p, q, foot, foot + 0.24, zf - 0.26, zf + 0.26, pale, true); F.box("ccPlain", p, q, UP + 0.94, UP + 1.1, zf - 0.3, zf + 0.3, pale, true);
      for (let k = 0; k <= n; k++) { const c = p + 0.45 + step * k; F.box("ccPlain", c - 0.45, c + 0.45, foot + 0.24, UP + 0.94, zf - 0.22, zf + 0.22, pale, true); if (k < n) { const w = step - 0.9, x0 = c + 0.45, e = 7; for (let j = 0; j < e; j++) { const x = x0 + (w * (j + 0.5)) / e, y0 = foot + 0.24, h = UP + 0.94 - y0; F.lathe("ccPlain", x, zf, [[0.1, y0], [0.1, y0 + h * 0.08], [0.065, y0 + h * 0.14], [0.14, y0 + h * 0.36], [0.075, y0 + h * 0.72], [0.06, y0 + h * 0.86], [0.1, y0 + h * 0.92], [0.1, y0 + h]], pale, 8); } } } }
    for (const s of [...PIERS, -81.5, 71.8]) { const F = at(s), o = face, inRiver = PIERS.includes(s);
      if (inRiver) { F.lathe("ccStone", 0, o + 0.35, [[1.78, -1], [1.72, 1.2], [1.62, EDGE - 2.2]], [0.95, 0.92, 0.84], 24); for (let k = 0; k < 9; k++) { const y = 1 + k * 0.5; if (y < EDGE - 2.3) F.lathe("ccPlain", 0, o + 0.35, [[1.735 - 0.018 * k, y], [1.735 - 0.018 * k, y + 0.03]], old, 24); } F.lathe("ccPlain", 0, o + 0.35, [[1.8, 0.5], [1.76, 1.05]], wet, 24);
        F.lathe("ccPlain", 0, o + 0.35, [[1.62, EDGE - 2.25], [1.78, EDGE - 2.18], [1.78, EDGE - 2.05], [1.6, EDGE - 1.98], [1.6, EDGE - 1.5], [1.9, EDGE - 1.25]], stone, 24, { hard: true });
      } else F.box("ccStone", -1.6, 1.6, -1, EDGE - 1.25, o - 0.5, o + 1.5, [0.95, 0.92, 0.84]);
      F.box("ccPlain", -2.15, 2.15, EDGE - 1.25, EDGE - 0.8, o - 0.2, o + 2.35, stone); F.box("ccPlain", -1.75, 1.75, EDGE - 0.8, EDGE + 0.05, o - 0.2, o + 1.75, old); for (const x of [-1.35, -0.45, 0.45, 1.35]) { F.box("ccPlain", x - 0.2, x + 0.2, EDGE - 0.35, EDGE + 0.05, o + 1.75, o + 2.2, pale); F.box("ccPlain", x - 0.2, x + 0.2, EDGE - 0.6, EDGE - 0.35, o + 1.75, o + 1.98, pale); }
      for (const d of SIDES) for (const z of [0.55, 1.35]) F.box("ccPlain", d * 1.95 - 0.2, d * 1.95 + 0.2, EDGE - 0.45, EDGE + 0.05, o + z - 0.17, o + z + 0.17, pale);
      F.box("ccPlain", -2.3, 2.3, EDGE + 0.05, EDGE + 0.4, o - 0.2, o + 2.35, trim); F.box("ccPlain", -2.6, 2.6, EDGE + 0.4, EDGE + 0.62, o - 0.2, o + 2.6, stone); F.box("ccPlain", -2.72, 2.72, EDGE + 0.62, UP - 0.05, o - 0.2, o + 2.72, stone);
      taper(F, 0, o + 0.95, [[2.1, 1.35, UP - 0.05], [2.1, 1.35, UP + 1.55], [0.6, 0.35, UP + 1.78]], { key: "ccStone", t: [0.93, 0.9, 0.84] }); const c = [[-2.1, o - 0.4], [2.1, o - 0.4]].map(([x, z]) => { const q = F.L(x, 0, z); return [q[0], q[2]]; }); W.colliders.addSeg(...c[0], ...c[1], "wall"); }
  }
}

// ---------- Assemblée nationale ----------
const O = [641.9, 1532], GROUND = 34.6, STEP = 4.6, COLS = Array.from({ length: 12 }, (_, i) => (i - 5.5) * 3.565), TOP = 21.5, APEX = 28.2, HALF = 22.2;
const wall = [0.74, 0.62, 0.43], figT = [0.42, 0.39, 0.33], copper = [0.17, 0.3, 0.25];
const STATUES = [[30.8, 21.4], [20.3, 21.35], [-30.4, 22.1], [-19.85, 21.2]]; // surveyed pedestals; x to the right for someone facing the building
export const bourbonPart = (i) => i < 2 || (i > 16 && i < 30); // OpenStreetMap parts redrawn here
export const bourbonStatue = (x, z) => { const a = x - O[0], b = z - O[1], u = -(a * 0.9014 + b * 0.4329), v = a * 0.4329 - b * 0.9014; return STATUES.some((s) => Math.hypot(s[0] - u, s[1] - v) < 2.2); };

function mast(F, x, z, top, id, foot = 0) { // flagpole
  F.lathe("opPlain", x, z, [[0.075, foot], [0.05, top]], [0.62, 0.62, 0.6], 8); F.ball("ccGold", x, top + 0.06, z, 0.09, 0.09, 0.09, [0.6, 0.45, 0.15], 6, 4); F.flag(id, [x + 0.06, top - 1.75, z], [x + 0.06, top - 0.15, z], { lift: 0.85 }); }

export function buildBourbon(geo, W) {
  const site = siteAt(O, [-0.9014, -0.4329]), F = frame(geo, GROUND, uvs, 0, 0, 0, 1, site), box = (...a) => F.box("opPlain", ...a);
  // stair of thirty steps between two walls
  for (let i = 0; i < 30; i++) { const y = ((i + 1) * STEP) / 30, z = 11.9 - i * 0.357; F.quad("opStone", [-19.2, y - STEP / 30, z], [19.2, y - STEP / 30, z], [19.2, y, z], [-19.2, y, z], [0, 0, 1], [0.8, 0.78, 0.72], [-4.8, 4.8, 0, 0.04]); F.quad("opStone", [-19.2, y, z], [19.2, y, z], [19.2, y, z - 0.357], [-19.2, y, z - 0.357], [0, 1, 0], [1.02, 1, 0.94], [-4.8, 4.8, 0, 0.09]); }
  for (const s of SIDES) { box(s * 20.1 - 0.95, s * 20.1 + 0.95, -0.6, STEP - 0.25, 1, 11.9, stone); box(s * 20.1 - 1.05, s * 20.1 + 1.05, STEP - 0.25, STEP, 1, 12, pale); box(s * 20.1 - 1.05, s * 20.1 + 1.05, -0.6, 0.5, 1, 12.05, trim); }
  F.box("opStone", -21, 21, -0.6, STEP, -4.4, 1.25, [0.95, 0.92, 0.84]); 
  // the wall behind the columns
  const doors = [-4, -2, 0, 2, 4].map((k) => k * 3.565); holes(F, "ccBand", -20.7, 20.7, STEP, 16.1, -4.2, doors.map((d) => [d - 0.85, d + 0.85, STEP + 0.05, STEP + 3.5, [0.035, 0.035, 0.035]]), wall, 0.5);
  for (const d of doors) { for (const s of SIDES) { box(d + s * 1.03 - 0.18, d + s * 1.03 + 0.18, STEP, STEP + 3.68, -4.2, -4.05, pale); box(d + s * 1.3 - 0.13, d + s * 1.3 + 0.13, STEP + 3.35, STEP + 4.2, -4.2, -3.85, trim); box(d + s * 0.42 - 0.32, d + s * 0.42 + 0.32, STEP + 0.3, STEP + 1.5, -4.7, -4.66, [0.06, 0.055, 0.05]); box(d + s * 0.42 - 0.32, d + s * 0.42 + 0.32, STEP + 1.7, STEP + 3.3, -4.7, -4.66, [0.06, 0.055, 0.05]); } box(d - 1.21, d + 1.21, STEP + 3.5, STEP + 3.7, -4.2, -4.05, pale); box(d - 1.2, d + 1.2, STEP + 3.7, STEP + 4.2, -4.2, -4.12, trim); box(d - 1.6, d + 1.6, STEP + 4.2, STEP + 4.45, -4.2, -3.7, pale); }
  box(-20.7, 20.7, 15.9, 16.15, -4.2, -4.02, pale); F.quad("opPlain", [-20.7, 16.1, -4.2], [20.7, 16.1, -4.2], [20.7, 18.45, -4.2], [-20.7, 18.45, -4.2], [0, 0, 1], trim); // a Greek key over the wall
  for (let i = 0; i < 26; i++) { const x = -20 + i * 1.6; for (const [a, b, c, d] of [[-0.6, 0.6, 18.05, 18.17], [-0.6, -0.48, 16.45, 18.05], [-0.6, 0.6, 16.45, 16.57], [0.48, 0.6, 16.57, 17.65], [-0.2, 0.6, 17.53, 17.65], [-0.2, -0.08, 16.95, 17.53], [-0.2, 0.22, 16.95, 17.07]]) box(x + a, x + b, c, d, -4.2, -4.12, old); }
  F.quad("opPlain", [-21.5, 18.4, -4.2], [21.5, 18.4, -4.2], [21.5, 18.4, 0.8], [-21.5, 18.4, 0.8], [0, -1, 0], shade);
  for (const x of COLS) { box(x - 0.98, x + 0.98, STEP, STEP + 0.25, -0.98, 0.98, stone, true); F.lathe("opPlain", x, 0, [[0.95, STEP + 0.25], [0.97, STEP + 0.4], [0.8, STEP + 0.52], [0.84, STEP + 0.62], [0.86, STEP + 0.7], [0.75, STEP + 0.78]], stone, 24);
    for (let k = 0; k < 9; k++) { const y0 = STEP + 0.78 + k * 1.24, y1 = y0 + 1.24, r = (y) => 0.745 - 0.105 * Math.pow((y - STEP) / 12, 1.7), v = 1 + ((k * 7 + Math.round(x * 3)) % 5) * 0.012; F.lathe("opPlain", x, 0, [[r(y0), y0], [r(y1), y1 - 0.02]], pale.map((c) => c * v), 24); F.lathe("opPlain", x, 0, [[r(y1) - 0.012, y1 - 0.02], [r(y1) - 0.012, y1]], old, 24); }
    capital(F, "opPlain", x, 0, 16.72, 18.4, 0.64, old, true); }
  const flat = (x, z, w, y0, y1, nz = 1) => { box(x - w / 2, x + w / 2, y0, y1 - 1.5, z, z + 0.14, stone); for (const [k, o, h] of [[4, 0.18, 0.55], [3, 0.26, 1.0], [2, 0.34, 1.4]]) for (let i = 0; i < k; i++) F.ball("opPlain", x - w * 0.42 + (w * 0.84 * i) / (k - 1), y1 - 1.55 + h, z + o * 0.6, 0.18, 0.3, 0.14, old, 6, 4); box(x - w * 0.68, x + w * 0.68, y1 - 0.18, y1, z, z + 0.42, stone); void nz; };
  for (const s of SIDES) flat(s * 19.9, -4.2, 1.4, STEP, 18.4);
  // flanks: the wall returns, with their pilasters
  for (const s of SIDES) { const Q = frame(geo, GROUND, uvs, s * 20.7, 0, s, 0, site), a = s > 0 ? 4.2 : -14, b = s > 0 ? 14 : -4.2; Q.quad("ccBand", [a, -0.6, 0], [b, -0.6, 0], [b, 18.4, 0], [a, 18.4, 0], [0, 0, 1], wall, [a / 4, b / 4, -0.15, 4.6]); const c = s > 0 ? 5 : -5; Q.box("opPlain", c - 0.7, c + 0.7, STEP, 16.9, 0, 0.14, stone); for (let i = 0; i < 4; i++) for (const y of [17, 17.5, 18]) Q.ball("opPlain", c - 0.55 + i * 0.37, y, 0.16, 0.18, 0.28, 0.14, old, 6, 4); }
  // entablature all round, carved frieze, gilded name
  const ring = (y0, y1, o, t) => box(-21.2 - o, 21.2 + o, y0, y1, -13.9, 0.72 + o, t); ring(18.4, 18.85, 0, stone); ring(18.85, 19.3, 0.06, stone); ring(19.3, 19.45, 0.18, pale); ring(19.45, 20.6, 0, soot); ring(20.6, 20.72, 0.12, trim); ring(20.72, 20.95, 0.2, old); ring(20.95, 21.2, 0.85, stone); ring(21.2, TOP, 1.0, pale);
  const teeth = (Q, a, b, z, zd) => { const n = Math.round((b - a) / 0.42), m = Math.round((b - a) / 1.05); for (let i = 0; i < n; i++) { const c = a + ((b - a) * (i + 0.5)) / n; Q.box("opPlain", c - 0.12, c + 0.12, 20.62, 20.78, z, z + 0.32, trim); } for (let i = 0; i < m; i++) { const c = a + ((b - a) * (i + 0.5)) / m; Q.box("opPlain", c - 0.22, c + 0.22, 20.76, 20.95, z, z + 0.78, pale); } void zd; }; teeth(F, -21.2, 21.2, 0.72);
  const scroll = (Q, a, b, z) => { const n = Math.round((b - a) / 1.15), s = (b - a) / n; for (let i = 0; i < n; i++) { const c = a + s * (i + 0.5), d = i % 2 ? 1 : -1; Q.band("opPlain", c, 20.02, 0.26, 0.38, z, z + 0.07, old, 0, 2 * PI, 12); Q.ball("opPlain", c, 20.02, z, 0.15, 0.15, 0.1, old, 7, 4); for (const q of SIDES) Q.tube("opPlain", [[c + q * 0.36, 20.02 + d * q * 0.2, z + 0.03, 0.05], [c + q * s * 0.5, 20.02 + d * q * 0.36, z + 0.03, 0.07]], old, 5); } }; scroll(F, -21, -5.35, 0.72); scroll(F, 5.35, 21, 0.72);
  F.sign("an", -5.2, 5.2, 19.55, 20.5, 0.76); for (const s of SIDES) { const Q = frame(geo, GROUND, uvs, s * 21.2, -6.6, s, 0, site); teeth(Q, -7.2, 7.2, 0); scroll(Q, -7.2, 7.2, 0); }
  // pediment
  const z = 0.35; F.quad("opPlain", [-HALF + 0.9, TOP, z], [HALF - 0.9, TOP, z], [0, APEX - 0.55, z], [0, APEX - 0.55, z], [0, 0, 1], trim);
  for (const s of SIDES) { F.beam("opPlain", s * HALF, TOP - 0.05, 0, APEX - 0.5, 0.26, -13.9, 1.55, stone); F.beam("opPlain", s * HALF, TOP + 0.2, 0, APEX - 0.25, 0.24, -13.9, 1.75, pale); F.beam("opPlain", s * (HALF - 1.8), TOP + 0.05, 0, APEX - 0.95, 0.22, z, z + 0.4, stone); for (let i = 0; i < 21; i++) { const k = (i + 0.6) / 21, x = s * HALF * (1 - k), y = TOP + (APEX - TOP) * k - 0.72; if (y > TOP + 0.05) box(x - 0.2, x + 0.2, y, y + 0.22, z, 1.4, pale); }
    F.quad("opPlain", [s * (HALF + 0.05), TOP + 0.44, 1.7], [s * (HALF + 0.05), TOP + 0.44, -13.9], [0, APEX, -13.9], [0, APEX, 1.7], [s * 0.29, 0.957, 0], copper); }
  F.quad("opPlain", [HALF, TOP, -13.9], [-HALF, TOP, -13.9], [0, APEX, -13.9], [0, APEX, -13.9], [0, 0, -1], trim);
  const room = (x) => (APEX - TOP) * (1 - Math.abs(x) / HALF) - 0.95, zf = z + 0.42; // Cortot's scene: France between Force and Justice, then standing figures, then rivers lying down
  for (let i = 0; i < 4; i++) box(-6.6 + i * 1.25, 6.6 - i * 1.25, TOP + i * 0.2, TOP + (i + 1) * 0.2, z, z + 0.95 - i * 0.08, pale); 
  { const y = TOP + 0.8, A = figure(F, "opPlain", 0, y, zf, (room(0) - 0.85) / 1.75, 0, figT); A.robed([[-0.42, 1.45, 0.2], [0.36, 1.0, 0.22]]); box(-1.55, -0.95, y, y + 1.6, z, z + 0.75, figT); box(0.95, 1.55, y, y + 1.6, z, z + 0.75, figT); F.band("opPlain", 0, y + 2.6, 1.15, 1.35, z, z + 0.15, figT, 0.1, PI - 0.1, 14); }
  for (const s of SIDES) { [1.95, 3.15, 4.2, 5.25, 6.35, 7.5, 8.6].forEach((x, i) => { const lift = x < 3 ? 0.6 : x < 4.2 ? 0.4 : x < 5.4 ? 0.2 : 0, k = Math.max(0.8, ((room(x) - lift) * (i === 0 ? 0.78 : 0.96)) / 1.78), A = figure(F, "opPlain", s * x, TOP + lift, zf + (i % 2 ? 0.12 : -0.05), k, -s * 0.35 * (1 + (i % 3) * 0.3), figT), h = [[-0.3, 0.95 + (i % 3) * 0.18, 0.2], [0.3, 1.2 - (i % 2) * 0.35, 0.18]];
      if (i % 3 === 1) A.bare(h, [[[-0.14, 0.48, 0.08], [-0.16, 0.05, 0]], [[0.16, 0.5, 0.12], [0.22, 0.05, 0.06]]], 0.03 * s); else A.robed(h, 0.04 * s); if (i % 3 === 2) A.limb([[0.3, 0.05, 0.22, 0.025], [0.3, 1.85, 0.2, 0.02]], 4); });
    figure(F, "opPlain", s * 10.1, TOP + 0.05, zf, 2.05, 0, figT).seated(s, [[-0.32, 0.35, 0.15], [0.34, 0.45, 0.15]], 0.12); figure(F, "opPlain", s * 12.4, TOP + 0.05, zf, 1.75, 0, figT).seated(s, [[-0.35, 0.3, 0.15], [0.35, 0.55, 0.12]], -0.2);
    F.tube("opPlain", [[s * 13.3, TOP + 0.35, zf, 0.34], [s * 14.8, TOP + 0.42, zf, 0.36], [s * 16.2, TOP + 0.25, zf, 0.2]], figT, 8, 0.15); F.ball("opPlain", s * 15.2, TOP + 0.75, zf - 0.1, 0.45, 0.4, 0.2, figT, 8, 5); F.ball("opPlain", s * 17.2, TOP + 0.35, z + 0.2, 0.55, 0.32, 0.2, figT, 8, 5); F.tube("opPlain", [[s * 16.4, TOP + 0.3, zf, 0.1], [s * 18.6, TOP + 0.15, zf, 0.16]], figT, 6); }
  // the wings, set back, with a corner pilaster and a carved panel
  for (const [x0, x1, zw] of [[20.7, 36.9, -12.45], [-37, -20.7, -12.45]]) { const c = (x0 + x1) / 2, s = Math.sign(c), out = s > 0 ? x1 : x0; F.box("ccBand", x0, x1, -0.6, 19.1, zw - 9, zw, wall); const b = (y0, y1, o, t) => box(x0 - (s < 0 ? o : 0), x1 + (s > 0 ? o : 0), y0, y1, zw - 9, zw + o, t); b(-0.6, 1.2, 0.12, stone); b(17.3, 17.6, 0.08, stone); b(17.6, 18.6, 0.03, trim); b(18.6, 19.1, 0.14, stone); b(19.1, 19.35, 0.3, pale); b(19.35, 19.65, 0.85, stone); b(19.65, 20.1, 1.05, pale); b(20.1, 21.4, -0.6, stone); b(21.4, 21.6, -0.5, pale);
    for (let i = 0; i < 26; i++) { const x = x0 + ((x1 - x0) * (i + 0.5)) / 26; box(x - 0.14, x + 0.14, 19.12, 19.34, zw, zw + 0.62, pale); } flat(out - s * 0.85, zw, 1.4, 1.2, 17.3);
    const px = s > 0 ? 28.3 : -28.3; box(px - 2.9, px + 2.9, 12.5, 12.7, zw, zw + 0.25, pale); box(px - 2.75, px + 2.75, 12.7, 15.4, zw, zw + 0.03, old); box(px - 2.9, px + 2.9, 15.4, 15.6, zw, zw + 0.2, pale); for (let i = 0; i < 7; i++) figure(F, "opPlain", px - 2.3 + i * 0.77, 12.75, zw + 0.15, 1.38 + (i % 3) * 0.05, (i % 2 ? 0.5 : -0.4), old).robed([[-0.3, 1.0 + (i % 3) * 0.15, 0.15], [0.3, 1.15, 0.12]]); }
  // statues at the foot of the stair
  for (const [x, zs] of STATUES.filter((s) => Math.abs(s[0]) < 25)) { taper(F, x, zs, [[1.6, 1.6, -0.4], [1.6, 1.6, 0.4], [1.35, 1.35, 0.6], [1.3, 1.3, 3.6], [1.5, 1.5, 3.75], [1.5, 1.5, 4.1]], { key: "opStone", t: [0.92, 0.88, 0.8] }); const A = figure(F, "opPlain", x, 4.1, zs, 2.1, 0, figT); A.robed([[-0.4, x < 0 ? 1.5 : 0.9, 0.18], [0.34, 1.0, 0.24]]);
    if (x < 0) { A.ball([0, 1.74, 0], 0.13, 0.12, 0.15); A.limb([[0, 1.8, 0.14, 0.03], [0, 1.95, 0.02, 0.06], [0, 1.82, -0.16, 0.04]], 6); A.limb([[-0.4, 0, 0.2, 0.022], [-0.4, 1.95, 0.18, 0.018]], 5); A.ball([0.36, 0.6, 0.18], 0.28, 0.4, 0.06); } else { A.ball([0.36, 0.86, 0.26], 0.14, 0.2, 0.05); A.limb([[-0.42, 0.9, 0.2, 0.03], [-0.42, 0.2, 0.22, 0.03]], 5); } }
  for (const [x, zs] of [...STATUES.filter((s) => Math.abs(s[0]) > 25), [-14.7, 21.4], [14.7, 21.4]]) { taper(F, x, zs, [[1.5, 2, -0.4], [1.5, 2, 0.3], [1.25, 1.7, 0.5], [1.25, 1.7, 1.95], [1.4, 1.85, 2.05], [1.4, 1.85, 2.2]], { key: "opStone", t: [0.92, 0.88, 0.8] }); box(x - 0.75, x + 0.75, 2.2, 3.0, zs - 1.1, zs + 0.2, stone, true); box(x - 0.75, x + 0.75, 3.0, 4.2, zs - 1.15, zs - 0.75, stone, true);
    const A = figure(F, "opPlain", x, 2.2, zs - 0.2, 1.85, 0, figT); A.limb([[0, 0.48, -0.04, 0.2], [0, 0.53, 0.2, 0.235], [0, 0.44, 0.42, 0.215], [0, 0.22, 0.47, 0.21], [0, 0, 0.5, 0.27]], 14, 0.24); A.limb([[0, 0.46, 0, 0.2], [0, 0.72, 0.01, 0.17], [0, 0.94, 0.02, 0.19], [0, 1.07, 0, 0.13], [0, 1.18, 0.01, 0.07]], 12, 0.1); A.head([0, 1.3, 0.03]); A.arms([[-0.32, 0.62, 0.34], [0.32, 0.66, 0.34]], 1.04); }
  ["fr", "eu", "fr", "fr", "fr"].forEach((id, i) => mast(F, -27 + i * 1.75, 26, 11, id));
  mast(F, 0.3, -1.6, 34.5, "fr", 27.6);
  const seg = (a, b) => { const p = F.L(a[0], 0, a[1]), q = F.L(b[0], 0, b[1]); W.colliders.addSeg(p[0], p[2], q[0], q[2], "b"); }, loop = (c) => c.forEach((p, i) => seg(p, c[(i + 1) % c.length])), round = (x, y, a, b) => loop([[x - a, y - b], [x + a, y - b], [x + a, y + b], [x - a, y + b]]);
  loop([[-21.1, 12], [21.1, 12], [21.1, -13], [-21.1, -13]]); for (const [x, zs] of [...STATUES, [-14.7, 21.4], [14.7, 21.4]]) round(x, zs, 1.5, 1.8); for (let i = 0; i < 5; i++) round(-27 + i * 1.75, 26, 0.1, 0.1);
}
