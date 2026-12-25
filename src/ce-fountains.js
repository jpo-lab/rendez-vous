// Fountains, statues and bandstand of the Champs-Élysées gardens. Sizes, sources and doubts: references/champs-elysees-gardens.md, sections 1 to 3 and 6.
import { terrain } from "./data.js";
import { figure } from "./garnier.js";
import { jet } from "./water.js";
import { PI, SIDES, P, dim, facing, bronze, verdigris, lead } from "./ce-kit.js";

const POOLS = [[-8.6, 746, 0.2], [24.5, 747.5, 1.1], [46.1, 772.4, 0.4], [26.7, 815.4, 0.9], [-6.4, 813.7, 1.6], [-28.4, 788.9, 0.1]]; // Rond-Point: centre, turn of the branches
const OLD = [[216.2, 782.6, 2.8, "cirque"], [587, 961.8, 2.85, "woman"], [351, 847.3, 2.9, "child"], [510.4, 1120.4, 3.05, "diane"]];
const near = (l, x, z, r) => l.some((p) => Math.hypot(p[0] - x, p[1] - z) < r);
export const ceFountain = (ring) => { const c = ring.reduce((a, q) => [a[0] + q[0] / ring.length, a[1] + q[1] / ring.length], [0, 0]); return near(POOLS, ...c, 2) || near(OLD, ...c, 2.5); };
export const ceTree = (x, z) => near(POOLS, x, z, 5.6) || near(OLD, x, z, 3.8) || Math.hypot(x - 264.5, z - 943.1) < 3 || Math.hypot(x - 315, z - 1001) < 3.5; // no tree inside these

const gold = [0.36, 0.27, 0.13], goldL = [0.46, 0.35, 0.18], rim = [0.4, 0.38, 0.34];
const water = (geo, x, z, r, y) => { const g = geo(x, z, "cePool"), n = 28, c = g.v(x, y, z, 0, 1, 0, 0, 0, 0.05, 0.065, 0.06); let a = null; for (let i = 0; i <= n; i++) { const q = (i / n) * 2 * PI, b = g.v(x + r * Math.cos(q), y, z + r * Math.sin(q), 0, 1, 0, 0, 0, 0.05, 0.065, 0.06); if (a !== null) g.tri(c, b, a); a = b; } };
const stop = (W, x, z, r) => W.colliders.addSeg(x - 0.05, z, x + 0.05, z, "wall", r);

function crystal(geo, W, x, z, turn) { // the Bouroullec fountains
  const y = terrain(x, z), { F } = facing(geo, [x, z], y, 0, 1), J = geo(x, z, "jet"), RI = 4.55, RO = 5.05, T = 13;
  F.lathe(P, 0, 0, [[RO + 0.05, -0.4], [RO + 0.05, 0.36], [RO, 0.45], [RI, 0.45], [RI - 0.05, 0.36], [RI - 0.05, 0.05]], rim, 48, { hard: true }); water(geo, x, z, RI - 0.03, y + 0.3); stop(W, x, z, RO);
  F.lathe(P, 0, 0, [[0.2, 0.1], [0.2, 1.7], [0.17, 1.95], [0.1, 2.15], [0.095, T]], gold, 14); F.ball(P, 0, T, 0, 0.1, 0.06, 0.1, goldL, 10, 4);
  for (let k = 0; k < 3; k++) { const a = turn + (k * 2 * PI) / 3, c = Math.cos(a), s = Math.sin(a), R = 2.5, at = (r, h, q) => [c * r, h, s * r, q], up = 9.2, low = 5.2, end = 3.1;
    for (const h of [up, low]) F.tube(P, [at(0.08, h, 0.028), at(R, h, 0.024)], goldL, 7); F.tube(P, [at(0.05, T - 0.05, 0.03), at(R * 0.16, T - 0.1, 0.03)], goldL, 6);
    const lamp = (p, q, n) => { for (let i = 0; i < n; i++) { const u = (i + 0.06) / n, v = (i + 0.9) / n, m = (w, r) => [p[0] + (q[0] - p[0]) * w, p[1] + (q[1] - p[1]) * w, p[2] + (q[2] - p[2]) * w, r]; F.tube("ceCrystal", [m(u, 0.04), m((u + v) / 2, 0.062), m(v, 0.04)], [0.9, 0.93, 0.95], 6, 0, false); } }; // threaded beads of cut glass
    lamp(at(R * 0.16, T - 0.1), at(R, up), 22); lamp(at(R, up), at(R, end), 30);
    for (let i = 0; i < 3; i++) { const o = (i - 1) * 0.09, g = [x + c * (R + o), z + s * (R + o)]; jet(J, g[0], g[1], y + 0.3, y + end + 0.35, 0.3, 0.05, (k * 0.31 + i * 0.17 + turn) % 1); } jet(J, x + c * R, z + s * R, y + 0.28, y + 0.75, 0.5, 0.25, (k * 0.37 + 0.2) % 1); }
}

function old(geo, W, x, z, R, kind) { // Hittorff's basins: stone rim, pedestal, wide bowl with lion heads
  const y = terrain(x, z), { F } = facing(geo, [x, z], y, 0.42, 0.9), J = geo(x, z, "jet"), stone = [0.47, 0.44, 0.37], metal = kind === "cirque" ? [0.115, 0.13, 0.115] : bronze, light = dim(metal, 1.6), green = kind === "child" ? verdigris : light;
  F.lathe(P, 0, 0, [[R + 0.22, -0.3], [R + 0.22, 0.12], [R + 0.08, 0.2], [R + 0.08, 0.78], [R + 0.2, 0.84], [R + 0.2, 0.96], [R - 0.22, 0.96], [R - 0.26, 0.3]], stone, 40, { hard: true });
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI, c = Math.cos(a), s = Math.sin(a); F.tube(P, [[c * (R + 0.09), 0.2, s * (R + 0.09), 0.05], [c * (R + 0.09), 0.78, s * (R + 0.09), 0.05]], dim(stone, 0.9), 5, 0, false); }
  water(geo, x, z, R - 0.24, y + 0.72); stop(W, x, z, R + 0.2);
  F.box(P, -0.62, 0.62, 0.3, 0.95, -0.62, 0.62, dim(stone, 0.8), true); F.box(P, -0.48, 0.48, 0.95, 1.7, -0.48, 0.48, kind === "cirque" ? dim(stone, 0.75) : light, true); F.box(P, -0.56, 0.56, 1.7, 1.82, -0.56, 0.56, light, true);
  for (const s of SIDES) { F.ball(P, 0, 1.32, s * 0.48, 0.24, 0.26, 0.06, dim(light, 1.2), 8, 4); F.ball(P, s * 0.48, 1.32, 0, 0.06, 0.26, 0.24, dim(light, 1.2), 8, 4); }
  F.lathe(P, 0, 0, [[0.42, 1.82], [0.26, 2.0], [0.34, 2.15], [0.7, 2.26], [1.25, 2.42], [1.55, 2.6], [1.68, 2.66], [1.68, 2.8], [1.58, 2.82], [1.5, 2.7], [0.4, 2.62]], metal, 36);
  for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * 2 * PI, c = Math.cos(a), s = Math.sin(a), w = F.L(c * 2.02, 0, s * 2.02); F.ball(P, c * 1.7, 2.72, s * 1.7, 0.13, 0.15, 0.13, green, 7, 5); F.ball(P, c * 1.82, 2.68, s * 1.82, 0.05, 0.05, 0.05, green, 5, 3); jet(J, w[0], w[2], y + 0.72, y + 2.95, 0.1, 0.025, (i * 0.271) % 1); }
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * PI; F.ball(P, Math.cos(a) * 1.05, 2.4, Math.sin(a) * 1.05, 0.13, 0.07, 0.13, dim(metal, 1.25), 5, 3); }
  const man = (px, py, pz, s, yaw) => figure(F, P, px, py, pz, s, yaw, light);
  if (kind === "cirque") { F.lathe(P, 0, 0, [[0.5, 2.62], [0.44, 2.95], [0.55, 3.15], [0.5, 3.3]], dim(stone, 0.7), 16); F.lathe(P, 0, 0, [[0.2, 3.3], [0.14, 4.6], [0.3, 4.85], [0.75, 5.05], [0.85, 5.2], [0.85, 5.32], [0.76, 5.32], [0.2, 5.2]], metal, 24);
    for (let k = 0; k < 4; k++) { const a = PI / 4 + (k * PI) / 2; man(Math.sin(a) * 0.34, 3.3, Math.cos(a) * 0.34, 0.88, a).bare([[-0.2, 0.95, 0.2], [0.14, 1.5, 0.12]], [[[-0.1, 0.48, 0.06], [-0.1, 0.06, 0]], [[0.11, 0.5, 0.12], [0.1, 0.06, 0.06]]]); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, w = F.L(Math.cos(a) * 1, 0, Math.sin(a) * 1); F.ball(P, Math.cos(a) * 0.86, 5.27, Math.sin(a) * 0.86, 0.08, 0.1, 0.08, green, 6, 4); jet(J, w[0], w[2], y + 2.75, y + 5.45, 0.07, 0.02, (i * 0.193) % 1); } jet(J, x, z, y + 5.25, y + 6.3, 0.09, 0.05, 0.6); }
  else { F.lathe(P, 0, 0, [[0.52, 2.62], [0.36, 2.9], [0.28, 3.2], [0.46, 3.32], [0.44, 3.4], [0.02, 3.42]], metal, 20); for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * PI; F.ball(P, Math.cos(a) * 0.44, 3.38, Math.sin(a) * 0.44, 0.1, 0.08, 0.1, light, 6, 4); }
    if (kind === "child") { const c = man(0, 3.42, 0, 0.72, 0.4); c.bare([[-0.32, 1.1, 0.16], [0.24, 1.75, 0.1]], [[[-0.1, 0.48, 0.1], [-0.12, 0.05, 0.04]], [[0.12, 0.52, 0.02], [0.14, 0.06, -0.08]]]); }
    else { const c = man(0, 3.42, 0, 1.14, kind === "diane" ? 0.3 : -0.3); if (kind === "diane") c.robed([[-0.16, 1.62, 0.08], [0.3, 0.82, 0.1]], 0.07); else c.robed([[-0.2, 0.95, 0.2], [0.12, 1.5, 0.16]], 0.05); } }
}

function deGaulle(geo, W) { // Jean Cardot, 2000: striding, on a tall bronze pier with a slot through it
  const o = [264.5, 943.1], y = terrain(...o), { F } = facing(geo, o, y, 0.6, -0.8), t = [0.042, 0.04, 0.04], tl = [0.062, 0.058, 0.056], H = 3.85;
  F.box(P, -0.66, -0.14, 0, H, -0.6, 0.6, t, true); F.box(P, 0.14, 0.66, 0, H, -0.6, 0.6, t, true); F.box(P, -0.14, 0.14, 0, 1.0, -0.6, 0.6, t, true); F.box(P, -0.14, 0.14, 3.1, H, -0.6, 0.6, t, true); F.box(P, -0.14, 0.14, 1, 3.1, -0.6, 0.44, t); // the slot is blind at the back [aspect from g5]
  for (let i = 0; i <= 5; i++) { const x = -0.66 + i * 0.264; for (const s of SIDES) F.box(P, x - 0.012, x + 0.012, 0.02, H, s * 0.6 - 0.012, s * 0.6 + 0.012, dim(t, 0.5), true); } F.quad("opSign", [0.62, 1.3, -0.612], [-0.62, 1.3, -0.612], [-0.62, 1.85, -0.612], [0.62, 1.85, -0.612], [0, 0, -1], [0.45, 0.45, 0.45], [521 / 1024, 819 / 1024, 1 - 95 / 512, 1 - 1 / 512]);
  const s = 3.7 / 1.8, L = (pts, n = 10) => F.tube(P, pts.map(([a, b, c, r]) => [a * s, H + b * s, c * s, r * s]), tl, n), B = (a, b, c, r, u = r, v = r) => F.ball(P, a * s, H + b * s, c * s, r * s, u * s, v * s, tl, 10, 7);
  L([[-0.1, 0.92, 0, 0.115], [-0.11, 0.5, 0.1, 0.085], [-0.1, 0.12, 0.17, 0.066], [-0.1, 0.03, 0.2, 0.06]]); L([[0.1, 0.92, 0, 0.115], [0.11, 0.5, -0.06, 0.085], [0.11, 0.14, -0.2, 0.066], [0.11, 0.05, -0.2, 0.06]]); B(-0.1, 0.045, 0.27, 0.055, 0.045, 0.14); B(0.11, 0.045, -0.12, 0.055, 0.045, 0.14);
  L([[0, 0.8, 0, 0.205], [0, 0.98, 0, 0.18], [0, 1.2, 0.01, 0.2], [0, 1.38, 0, 0.19], [0, 1.46, 0, 0.09], [0, 1.54, 0.01, 0.062]], 14); F.box(P, -0.2 * s, 0.2 * s, H + 1.0 * s, H + 1.045 * s, -0.15 * s, 0.19 * s, dim(tl, 0.8), true); // tunic with its belt
  L([[-0.22, 1.38, 0, 0.075], [-0.33, 1.14, -0.05, 0.062], [-0.26, 0.93, 0.04, 0.045]]); L([[0.22, 1.38, 0, 0.075], [0.31, 1.12, -0.04, 0.06], [0.37, 0.88, 0.1, 0.045], [0.38, 0.8, 0.14, 0.04]]); // right hand at the hip, left arm swinging
  B(0, 1.63, 0.02, 0.083, 0.12, 0.1); B(0, 1.61, 0.12, 0.02, 0.035, 0.03); F.lathe(P, 0, 0.02 * s, [[0.1 * s, H + 1.69 * s], [0.108 * s, H + 1.8 * s], [0.02, H + 1.815 * s]], tl, 14); B(0, 1.7, 0.12, 0.09, 0.014, 0.07); // the képi
  stop(W, ...o, 1);
}

function clemenceau(geo, W) { // François Cogné, 1932: helmet and long coat, on a boulder
  const o = [315, 1001], y = terrain(...o), { F } = facing(geo, o, y, 0.3, -0.95), t = [0.06, 0.08, 0.072], rock = [0.21, 0.19, 0.155]; let r = 11; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const rows = [], n = 18, lv = [[-0.3, 2.3, 1.7], [0.5, 2.35, 1.75], [1.15, 2.0, 1.45], [1.55, 1.4, 1], [1.72, 0.7, 0.6], [1.74, 0.02, 0.02]]; for (const [h, a, b] of lv) { const row = []; for (let i = 0; i < n; i++) { const q = (i / n) * 2 * PI, k = 0.88 + 0.24 * rnd(), c = Math.cos(q), s = Math.sin(q); row.push({ p: [c * a * k + (h > 1 ? 0.25 : 0), h, s * b * k], n: [c * 0.8, h > 1.2 ? 0.8 : 0.25, s * 0.8] }); } row.push(row[0]); rows.push(row); } F.sheet("opStone", rows, rock);
  const s = 1.48, H = 1.7, L = (pts, m = 9, fold = 0) => F.tube(P, pts.map(([a, b, c, q]) => [0.25 + a * s, H + b * s, c * s, q * s]), t, m, fold), B = (a, b, c, u, v = u, w = u) => F.ball(P, 0.25 + a * s, H + b * s, c * s, u * s, v * s, w * s, t, 10, 7);
  L([[0, 0.34, -0.1, 0.33], [0, 0.6, -0.06, 0.29], [0, 0.95, 0, 0.235], [0, 1.25, 0.02, 0.23], [0, 1.4, 0, 0.17], [0, 1.5, 0, 0.09]], 14, 0.12); L([[-0.1, 0.8, 0.08, 0.1], [-0.1, 0.4, 0.13, 0.08], [-0.1, 0.05, 0.12, 0.07]]); L([[0.12, 0.8, 0.1, 0.1], [0.13, 0.42, 0.2, 0.08], [0.13, 0.05, 0.22, 0.07]]); B(-0.1, 0.04, 0.2, 0.06, 0.05, 0.13); B(0.13, 0.04, 0.3, 0.06, 0.05, 0.13);
  L([[-0.24, 1.36, 0, 0.09], [-0.35, 1.08, -0.02, 0.085], [-0.3, 0.88, 0.1, 0.06]]); L([[0.24, 1.36, 0, 0.09], [0.37, 1.08, 0, 0.085], [0.42, 0.84, 0.12, 0.055]]); L([[-0.32, 0.9, 0.12, 0.018], [-0.36, 0.02, 0.16, 0.014]], 5); L([[-0.1, 1.46, 0.1, 0.05], [0.05, 1.44, 0.14, 0.055], [0.1, 1.44, 0.02, 0.05]], 6);
  B(0, 1.62, 0.03, 0.085, 0.12, 0.1); B(0, 1.565, 0.13, 0.055, 0.025, 0.03); F.lathe(P, 0.25, 0.03 * s, [[0.155 * s, H + 1.675 * s], [0.12 * s, H + 1.7 * s], [0.115 * s, H + 1.76 * s], [0.07 * s, H + 1.82 * s], [0.01, H + 1.835 * s]], t, 14);
  stop(W, ...o, 2.1);
}

function kiosk(geo, W) { // bandstand: eight sides, green iron
  const o = [579.1, 1152.9], y = terrain(...o), { F } = facing(geo, o, y, -0.42, -0.9), R = 4.1, n = 8, at = (i, r) => { const a = ((i + 0.5) / n) * 2 * PI; return [r * Math.cos(a), r * Math.sin(a)]; }, teal = [0.16, 0.25, 0.22], roof = [0.36, 0.38, 0.38], base = [0.5, 0.43, 0.33];
  for (let i = 0; i < n; i++) { const a = at(i, R), b = at(i + 1, R), m = (i + 1) / n * 2 * PI, N = [Math.cos(m), 0, Math.sin(m)], q = (key, r0, y0, r1, y1, t, nn = N) => { const [c, d, e, f] = [at(i, r0), at(i + 1, r0), at(i + 1, r1), at(i, r1)]; F.quad(key, [c[0], y0, c[1]], [d[0], y0, d[1]], [e[0], y1, e[1]], [f[0], y1, f[1]], nn, t); };
    q(P, R + 0.25, -0.3, R + 0.25, 0.25, lead); q(P, R + 0.25, 0.25, R, 0.25, lead, [0, 1, 0]); q(P, R, 0.25, R, 1.3, base); q(P, R + 0.1, 1.3, R + 0.1, 1.42, dim(base, 1.1)); q(P, R + 0.1, 1.42, 0.01, 1.42, [0.2, 0.18, 0.15], [0, 1, 0]);
    q(P, 5.3, 4.95, 5.3, 5.13, teal); q(P, 5.3, 5.13, 0.01, 5.95, roof, [N[0] * 0.2, 0.97, N[2] * 0.2]); q(P, 5.25, 4.96, 0.01, 5.7, [0.4, 0.41, 0.4], [N[0] * 0.2, -0.97, N[2] * 0.2]); q(P, R, 4.35, R, 4.62, teal);
    F.lathe(P, ...a, [[0.11, 1.42], [0.11, 2.1], [0.075, 2.2], [0.06, 4.1], [0.12, 4.3], [0.08, 4.4]], teal, 8); for (const [r, h] of [[R + 0.75, 5.0], [R - 0.7, 5.1]]) { const e = at(i, r); F.tube(P, [[...[a[0], 4.05, a[1]], 0.03], [(a[0] + e[0]) / 2 + (a[0] - e[0]) * 0.18, 4.45, (a[1] + e[1]) / 2 + (a[1] - e[1]) * 0.18, 0.03], [e[0], h, e[1], 0.03]], teal, 5, 0, false); }
    if (i !== 1) { for (const h of [1.55, 2.35]) F.tube(P, [[a[0], h, a[1], 0.028], [b[0], h, b[1], 0.028]], teal, 5, 0, false); for (let k = 1; k < 14; k++) { const u = k / 14, c = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; F.tube(P, [[c[0], 1.55, c[1], 0.014], [c[0], 2.35, c[1], 0.014]], teal, 3, 0, false); } } }
  stop(W, ...o, R + 0.3);
}

export function buildCeFountains(geo, W) { for (const [x, z, t] of POOLS) crystal(geo, W, x, z, t); for (const f of OLD) old(geo, W, ...f); deGaulle(geo, W); clemenceau(geo, W); kiosk(geo, W); }
