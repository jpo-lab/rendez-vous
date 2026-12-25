// Boulevard périphérique at Porte Dauphine, where the film begins: the covered carriageway the race starts in, the wall and
// slip road up to the square, and the two underpasses beneath it. Sources and evidence: references/porte-dauphine.md.
// The ground survey blurs every tunnel mouth into a slope. "Cliffs" make them vertical again; "tunnels" add a floor below ground.
// World metres (x east, z south, y up). No drawing library here: src/data.js, src/graph.js and the tools use this file too.
// The other tunnel of the game, below the Tuileries, answers the same questions for its own part of town: src/lemonnier.js.
import * as LEM from "./lemonnier.js";

// Centrelines from IGN BD TOPO, each with its floor height (from the open carriageway beside it or at its ends, RGE ALTI).
export const HALF = 7.5; // half the inside width: four lanes of 3.5 m and a narrow edge
const OPEN = [[-2920.5, 848, 41.2], [-2893, 805, 40.8], [-2868, 770, 40.25], [-2843, 734.7, 40.05]]; // the covered carriageway as surveyed, up to its mouth
// The rolling start: the menu shows the car driving through this stretch for ever. INVENTED: the real tunnel opens again about 65 m further
// back. It is one even bend and one even climb with a lamp and a row of dashes every STEP metres, so every STEP metres the view is the
// same to the last detail: the car can be set back by one step and nobody sees it. The bend hides the change to the surveyed part.
const CHORD = 2.5, TURN = CHORD / 160, CLIMB = 0.035, PIECES = 65;
export const STEP = 12.5, LOOP = 16, LINE = 50, APPROACH = CHORD * PIECES; // metres from the closed end: one step, where the endless stretch begins, where the clock starts, where the surveyed part begins
const back = (() => { const o = []; let [x, z, y] = OPEN[0], h = Math.atan2(27.5, 43) - TURN / 2; for (let k = 0; k < PIECES; k++) { x -= Math.sin(h) * CHORD; z += Math.cos(h) * CHORD; h -= TURN; y -= CHORD * (-0.008 + (CLIMB + 0.008) * Math.min(1, (k + 0.5) / 5)); o.unshift([x, z, y]); } return o; })();
const HUB = (() => { const [a, b] = back, h = Math.atan2(b[0] - a[0], a[1] - b[1]), q = CHORD / 2 / Math.tan(TURN / 2); return { h, r: CHORD / 2 / Math.sin(TURN / 2), x: (a[0] + b[0]) / 2 + Math.cos(h) * q, z: (a[1] + b[1]) / 2 + Math.sin(h) * q }; })();
export const setBack = { x: HUB.x, z: HUB.z, turn: (STEP / CHORD) * TURN, drop: STEP * CLIMB }; // what setting back by one step does: a turn round this point, and down
// The middle of the road s metres from the closed end, within the endless stretch, and the heading there.
export function cruise(s) { const h = HUB.h + (s / CHORD - 0.5) * TURN; return { x: HUB.x - Math.cos(h) * HUB.r, z: HUB.z - Math.sin(h) * HUB.r, y: back[0][2] + s * CLIMB, th: h }; }
export const TUNNELS = [
  { id: "start", clear: 5, lamps: false, pts: [...back, ...OPEN], cap: true },
  { id: "north", clear: 4.5, lamps: true, pts: [[-2711.3, 559, 41.4], [-2679, 513, 41.3], [-2665, 493, 41.2], [-2653, 474, 41.1], [-2642, 452, 40.9], [-2631, 428, 40.7], [-2618, 400, 40.5], [-2605.6, 376.6, 40.4]] },
  { id: "south", clear: 4.5, lamps: true, pts: [[-2621.6, 367, 41.1], [-2633, 391, 41.1], [-2643, 414, 41.2], [-2653, 434, 41.3], [-2660, 450, 41.35], [-2666, 463, 41.4], [-2675, 477, 41.45], [-2683, 488, 41.5], [-2726.2, 548.9, 41.65]] },
];
for (const t of TUNNELS) measure(t);
const COVERED = { clear: 5, pts: OPEN }; measure(COVERED); // the surveyed part alone, for the shape of the ground above
function measure(t) { let s = 0; t.s = t.pts.map((p, i) => (s += i ? Math.hypot(p[0] - t.pts[i - 1][0], p[1] - t.pts[i - 1][1]) : 0)); t.len = s; }
// The slip road up to the square: IGN's line and heights, eased into the surveyed ground at both ends. The survey itself has no surface here.
const RAMP = { half: 4.7, pts: [[-2804, 695, 40.9], [-2788, 681, 41.1], [-2770, 664, 41.4], [-2755, 646, 41.9], [-2735, 623, 43.1], [-2726, 613, 43.8], [-2720, 607, 44.3], [-2712, 599, 45.2], [-2697, 587, 46.5], [-2671, 573, 46.8]] };
const LOW = 43.9; // the streets above are at 46 m and more, the tunnel floors at 42 m and less
const BOX = [-2965, 335, -2590, 925], inBox = (x, z) => x > BOX[0] && x < BOX[2] && z > BOX[1] && z < BOX[3];
const inApproach = (x, z) => x > -2965 && x < -2900 && z > 840 && z < 1020;
// How far along the start tunnel, in metres from its closed end; null outside. For the clock (src/main.js).
export function startMetres(x, z) { if (!inBox(x, z) && !inApproach(x, z)) return null; const p = along(TUNNELS[0], x, z); return Math.abs(p.o) <= HALF + 0.3 && p.s <= TUNNELS[0].len ? p.s : null; }

function along(t, x, z) { // distance along the tunnel, offset to the right of travel, floor height; null outside
  let best = null, bd = 1e9;
  for (let i = 0; i + 1 < t.pts.length; i++) {
    const a = t.pts[i], b = t.pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz, q = ((x - a[0]) * dx + (z - a[1]) * dz) / L, k = Math.max(0, Math.min(1, q)), l = Math.sqrt(L);
    const d = Math.hypot(x - a[0] - dx * k, z - a[1] - dz * k); if (d >= bd) continue;
    bd = d; const over = (q - k) * l; best = { s: t.s[i] + k * l + over, o: ((z - a[1]) * dx - (x - a[0]) * dz) / l, y: a[2] + (b[2] - a[2]) * k };
  }
  return best;
}
// The ground above the invented stretch may not sag below its roof (the coarse ground of src/world.js); -1e9 elsewhere.
export function overStart(x, z) { if (!inApproach(x, z)) return -1e9; const p = along(TUNNELS[0], x, z); return p.s > -10 && Math.abs(p.o) < HALF + 9 ? p.y + 5.5 : -1e9; }
// Floor of a tunnel under this point, for something that is already down at that level.
export function tunnelFloor(x, z) {
  if (LEM.inBox(x, z)) return LEM.floorBelow(x, z);
  if (!inBox(x, z)) { if (!inApproach(x, z)) return null; const p = along(TUNNELS[0], x, z); return p.s >= -1.5 && Math.abs(p.o) <= HALF + 0.3 ? p.y : null; }
  for (const t of TUNNELS) { const p = along(t, x, z); if (p.s >= -1.5 && p.s <= t.len + 1.5 && /* a little past the mouth, so that nothing trips on the line itself */ Math.abs(p.o) <= HALF + 0.3) return p.y; }
  return null;
}
export const tunnelLit = (x, z) => LEM.inBox(x, z) || TUNNELS.some((t) => { const p = along(t, x, z); return t.lamps && p.s >= 0 && p.s <= t.len && Math.abs(p.o) <= HALF + 0.3; });
// Is something at height y at the place x, z down at the level of the tunnel there, rather than on the street above?
export const isLow = (y, x, z) => (LEM.inBox(x, z) ? LEM.isDeep(y) : y < LOW);

measure(RAMP);
export function rampGround(x, z, y) { // null away from it
  const p = along(RAMP, x, z), e = Math.min(p.s, RAMP.len - p.s); if (e <= 0 || p.o < -11 || p.o > 9) return null;
  const k = Math.min(1, e / 10) * (p.o < -RAMP.half ? Math.max(0, 1 + (p.o + RAMP.half) / 6.3) : 1), q = k * k * (3 - 2 * k); return y + (p.y - y) * q;
}

// ---------- cliffs: polylines with the high ground on their right ----------
const side = (t, o) => t.pts.map((p, i) => { const a = t.pts[Math.max(0, i - 1)], b = t.pts[Math.min(t.pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - ((b[1] - a[1]) / l) * o, p[1] + ((b[0] - a[0]) / l) * o]; });
const mouth = (p, r, os) => os.map((o) => [p[0] + r[0] * o, p[1] + r[1] * o]);
// each cliff: points, how far out the survey's slope reaches on the low and on the high side
export const CLIFFS = (() => {
  const A = COVERED, P = A.pts.at(-1), r = [0.816, 0.578], left = side({ pts: [...back.slice(-20).filter((_, i) => i % 5 === 0), ...OPEN] }, -HALF - 0.7).slice(0, -1);
  const south = [-2711.3, 559], rs = [0.832, 0.555], north = [-2605.6, 376.6], rn = [0.886, 0.464];
  return [
    { lo: 3, hi: 5, pts: [...left, mouth(P, r, [-HALF - 0.7])[0]] },                                                     // outer side of the covered carriageway
    { lo: 12, hi: 9, pts: mouth(P, r, [-HALF - 0.7, -HALF, HALF, HALF + 0.7]).map((p) => [...p, 40.02]) },                                         // its mouth
    { lo: 4.5, hi: 7, wall: true, pts: [[...mouth(P, r, [HALF + 0.7])[0], 40.05], [-2829.5, 732, 40], [-2824, 725, 40], [-2818, 719, 40.15], [-2786, 687, 41.1], [-2770, 671, 41.4], [-2744, 641, 42.1], [-2718, 611, 43.9], [-2703, 598, 45.7]] /* third number: road level at its foot */ }, // the tall wall beside the slip road (city survey)
    { lo: 9, hi: 9, pts: mouth(south, rs, [12, HALF, -HALF, -18 + HALF, -18 - HALF, -27.5]) },                           // the two mouths ahead, under the square
    { lo: 9, hi: 9, pts: mouth(north, rn, [-26.5, -18 - HALF, -18 + HALF, -HALF, HALF, 9]) },                            // and where they come out
  ];
})();
function nearCliff(x, z, walls = true) {
  let best = null, bd = 1e9;
  for (const c of CLIFFS) if (walls || !c.wall) for (let i = 0; i + 1 < c.pts.length; i++) {
    const a = c.pts[i], b = c.pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz, q = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L)), ex = x - a[0] - dx * q, ez = z - a[1] - dz * q, d = Math.hypot(ex, ez);
    const sgn = dx * ez - dz * ex; if (d > bd + 1e-6 || (d > bd - 1e-6 && Math.abs(sgn) / Math.sqrt(L) < best.lat)) continue;
    bd = d; best = { c, i, q, d: sgn > 0 ? d : -d, lat: Math.abs(sgn) / Math.sqrt(L), nx: -dz / Math.sqrt(L), nz: dx / Math.sqrt(L), x: a[0] + dx * q, z: a[1] + dz * q };
  }
  return best;
}
export const cliffDistance = (x, z) => (LEM.inBox(x, z) ? LEM.edgeDistance(x, z) : inBox(x, z) ? nearCliff(x, z)?.d ?? 1e9 : 1e9);
export const nearMouth = (x, z, r) => LEM.inBox(x, z) ? LEM.nearTrench(x, z) : inBox(x, z) && Math.abs(nearCliff(x, z, false).d) < r;
// Heights just below and above a cliff at its nearest point. `ground` is the surveyed height.
export function cliffHeights(h, ground) { const a = h.c.pts[h.i], b = h.c.pts[h.i + 1]; return [a[2] ? a[2] + (b[2] - a[2]) * h.q : ground(h.x - h.nx * h.c.lo, h.z - h.nz * h.c.lo), ground(h.x + h.nx * h.c.hi, h.z + h.nz * h.c.hi)]; }
export function cutGround(x, z, y, ground) {
  if (LEM.inBox(x, z)) return LEM.groundCut(x, z, y);
  if (!inBox(x, z)) return y;
  const h = nearCliff(x, z); if (h.d > 0) { // the high side: never lower than the roof of a tunnel underneath
    let top = h.d <= h.c.hi ? Math.max(y, cliffHeights(h, ground)[1]) : y, over = false;
    for (const t of [COVERED, TUNNELS[1], TUNNELS[2]]) { const p = along(t, x, z); if (p.s >= -1 && p.s <= t.len + 1 && Math.abs(p.o) <= HALF + 1) { over = true; top = Math.max(top, p.y + t.clear + 0.4); } }
    if (over || h.d <= h.c.hi) return top;
  }
  const r = rampGround(x, z, y); if (r !== null) return r;
  if (h.c.wall && h.d < 0) { const m = nearCliff(x, z, false); if (m.d < 0 && m.d > -m.c.lo) y = Math.min(y, cliffHeights(m, ground)[0]); } // where the wall meets a mouth, both count
  if (h.d >= 0 || h.d < -h.c.lo * (h.c.wall ? 2.2 : 1)) return y;
  const lo = cliffHeights(h, ground)[0]; if (!h.c.wall) return Math.min(y, lo);
  const k = Math.max(0, Math.min(1, (-h.d - 4.5) / 5.4)); return Math.min(y, lo + k * Math.max(0, y - lo)); // the foot of the wall, level across the lane
}

// ---------- the streets below ground, for the street graph ----------
const NAME = "Boulevard périphérique";
export function withTunnelRoads(D) {
  if (D.names.includes(NAME)) return D.roads;
  const n = D.names.push(NAME) - 1, flat = (pts) => { let px = 0, pz = 0; const o = []; for (const p of pts) { const x = Math.round(p[0] * 100), z = Math.round(p[1] * 100); o.push(x - px, z - pz); px = x; pz = z; } return o; };
  const ends = []; for (const r of D.roads) { let x = 0, z = 0; for (let i = 0; i < r.p.length; i += 2) { x += r.p[i]; z += r.p[i + 1]; if (i === 0) ends.push([x / 100, z / 100, r.a]); } ends.push([x / 100, z / 100, r.b]); if (r.k === 4 && r.n < 0) r.n = n; }
  let id = 9e5; const add = TUNNELS.map((t) => {
    const pts = t.pts.map((p) => [p[0], p[1]]), join = (p) => { let b = null, bd = 16; for (const e of ends) { const d = Math.hypot(e[0] - p[0], e[1] - p[1]); if (d < bd) { bd = d; b = e; } } return b; };
    const s = t.cap ? null : join(pts[0]), e = join(pts.at(-1)); if (s) pts.unshift([s[0], s[1]]); if (e) pts.push([e[0], e[1]]);
    return { a: s ? s[2] : id++, b: e ? e[2] : id++, w: 140, n, o: 1, l: -1, la: 4, i: 1, k: 4, p: flat(pts) };
  });
  if (LEM.LEMONNIER) { add.push(...LEM.joinStreets(D, flat)); LEM.openSurvey(D); }
  return (D.roads = D.roads.concat(add));
}
