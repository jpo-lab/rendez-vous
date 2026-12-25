// Draws the périphérique at Porte Dauphine: tunnel insides, mouths, the wall beside the slip road, its surface and signs.
// Shapes and heights come from src/peripherique.js. Evidence: references/porte-dauphine.md.
import * as THREE from "three";
import { takesHeadlights } from "./headlights.js";
import { ground, terrain } from "./data.js";
import { lemonnierMaterials } from "./lemonnier-draw.js";
import { TUNNELS, CLIFFS, HALF, STEP, APPROACH, LINE, cruise, cliffHeights, rampGround, tunnelFloor } from "./peripherique.js";

const UP = [0, 1, 0], conc = [0.5, 0.5, 0.48], concD = [0.34, 0.34, 0.33], cap = [0.62, 0.62, 0.6], pale = [1.15, 1.15, 1.1], palecap = [1.3, 1.3, 1.25], kerb = [0.8, 0.8, 0.78]; // the wall is pale, smooth concrete in the film
export function tunnelMaterials() {
  return { ...lemonnierMaterials(), // the other tunnel, below the Tuileries
    // inside, the only light is what gets in at the mouth and, further on, the lamps: painted into the colours
    tunnel: takesHeadlights(new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(0.32, 0.32, 0.32) })),
    tunnelLamp: new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(3.4, 3.4, 3.4) }),
  };
}
const lerp = (a, b, k) => a + (b - a) * k;
function sampler(t) { return (s) => { let i = 0; while (i + 2 < t.pts.length && t.s[i + 1] < s) i++; const a = t.pts[i], b = t.pts[i + 1], k = (s - t.s[i]) / (t.s[i + 1] - t.s[i]), l = t.s[i + 1] - t.s[i]; return { x: lerp(a[0], b[0], k), z: lerp(a[1], b[1], k), y: lerp(a[2], b[2], k), fx: (b[0] - a[0]) / l, fz: (b[1] - a[1]) / l }; }; }

const LAMP = 6.25; // where in each step of the endless stretch the pair of lamps hangs
function inside(geo, W, t) {
  const near = t.cap ? APPROACH : 0, n0 = near / 1.25, n1 = Math.ceil((t.len - near) / 2.5), at = sampler(t), N = n0 + n1, H = t.clear; // the endless stretch of the menu in finer slices, the same ones in every step
  // direction averaged at the joints so that neighbouring slices share their corners
  const cut = Array.from({ length: N + 1 }, (_, i) => { const s = i < n0 ? i * 1.25 : near + ((t.len - near) * (i - n0)) / n1, p = at(s), a = at(Math.max(0, s - 3)), b = at(Math.min(t.len, s + 3)), fx = a.fx + b.fx, fz = a.fz + b.fz, l = Math.hypot(fx, fz); return { s, ...p, rx: -fz / l, rz: fx / l }; });
  const P = (c, o, h) => [c.x + c.rx * o, c.y + h, c.z + c.rz * o];
  const day = (s) => { const d = t.cap ? t.len - s : Math.min(s, t.len - s); return 1 / (1 + (d / 5) ** 2); }; // daylight dies away quickly behind the mouth
  const tint = (s, base, lampK, warm) => { if (s < near) { const q = (((s % STEP) + STEP) % STEP) - LAMP, l = 0.03 + lampK * 0.8 * Math.exp(-q * q / 9); return base.map((v, i) => v * l * warm[i]); } const spill = t.cap ? lampK * 0.45 * Math.exp((near - s) / 11) : 0, d = day(s) * 0.55, l = t.lamps ? lampK * (0.72 + 0.28 * Math.cos((s / 6) * Math.PI * 2)) : 0.03; return base.map((v, i) => v * (d * [0.86, 0.95, 1.05][i] + spill * warm[i] + l * (t.lamps ? warm[i] : t.cap ? [1.15, 1, 0.75][i] : 1))); };
  const Y = [1.25, 0.86, 0.2];
  for (let i = 0; i < N; i++) {
    const a = cut[i], b = cut[i + 1], g = geo(a.x, a.z, "tunnel"), q = (o0, h0, o1, h1, n, base, k0, k1 = k0) => { // a strip running along the tunnel between two edges
      const A = P(a, o0, h0), B = P(b, o0, h0), C = P(b, o1, h1), E = P(a, o1, h1), ca = tint(a.s, base, k0, Y), cb = tint(b.s, base, k0, Y), cc = tint(b.s, base, k1, Y), cd = tint(a.s, base, k1, Y);
      const vs = [[A, ca], [B, cb], [C, cc], [E, cd]].map(([v, c]) => g.v(v[0], v[1], v[2], n[0], n[1], n[2], base[1] * 0.32, 0, ...c)), ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = E[0] - A[0], vy = E[1] - A[1], vz = E[2] - A[2];
      const f = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] >= 0; if (f) { g.tri(vs[0], vs[1], vs[2]); g.tri(vs[0], vs[2], vs[3]); } else { g.tri(vs[0], vs[2], vs[1]); g.tri(vs[0], vs[3], vs[2]); }
    };
    for (let k = 0; k < 6; k++) q(lerp(-HALF, HALF, k / 6), 0, lerp(-HALF, HALF, (k + 1) / 6), 0, UP, [0.3, 0.3, 0.32], 0.16);
    for (const s of [-1, 1]) { const n = [-a.rx * s, 0, -a.rz * s]; q(s * HALF, 0, s * HALF, 0.9, n, [0.42, 0.42, 0.42], 0.25, 0.4); q(s * HALF, 0.9, s * HALF, 2.7, n, [0.62, 0.62, 0.6], 0.5, 1.1); q(s * HALF, 2.7, s * HALF, H, n, [0.62, 0.62, 0.6], 1.1, 0.4);
      q(s * (HALF - 0.5), 0.16, s * HALF, 0.16, UP, [0.5, 0.5, 0.5], 0.2); q(s * (HALF - 0.5), 0, s * (HALF - 0.5), 0.16, n, [0.5, 0.5, 0.5], 0.2); // narrow kerb
      const o = s * (HALF - 0.02), w = [a, b].map((c) => P(c, o, 3.1)), v = [a, b].map((c) => P(c, o, 3.32)); if (i < n0 ? i % 10 === 4 || i % 10 === 5 : t.lamps && i % 2) geo(a.x, a.z, "tunnelLamp").quad(w[0], w[1], v[1], v[0], n, [0, 1, 0, 1], [1, 0.7, 0.13]);
      W.colliders.addSeg(a.x + a.rx * s * HALF, a.z + a.rz * s * HALF, b.x + b.rx * s * HALF, b.z + b.rz * s * HALF, "tun"); }
    q(-HALF, H, HALF, H, [0, -1, 0], [0.4, 0.4, 0.4], 0.35);
    if (Math.floor(a.s / 2.5 + 1e-6) % 5 < 1) for (const o of [-3.5, 0, 3.5]) q(o - 0.06, 0.012, o + 0.06, 0.012, UP, [2.2, 2.2, 2.1], 0.16); // lane dashes, 3 m every 13 m as elsewhere
    // the slab above, so that no sun reaches the floor or the car
    geo(a.x, a.z, "plaster").quad(P(a, -HALF - 0.6, H + 0.12), P(b, -HALF - 0.6, H + 0.12), P(b, HALF + 0.6, H + 0.12), P(a, HALF + 0.6, H + 0.12), UP, [0, 1, 0, 1], concD); geo(a.x, a.z, "plaster").quad(P(a, -HALF - 0.6, H + 0.06), P(b, -HALF - 0.6, H + 0.06), P(b, HALF + 0.6, H + 0.06), P(a, HALF + 0.6, H + 0.06), [0, -1, 0], [0, 1, 0, 1], concD);
  }
  if (t.cap) { const c = cut[0]; geo(c.x, c.z, "tunnel").quad(P(c, -HALF, 0), P(c, HALF, 0), P(c, HALF, H), P(c, -HALF, H), [c.rz, 0, -c.rx], [0.1, 0.1, 0, 1], [0.004, 0.004, 0.004]); W.colliders.addSeg(...[P(c, -HALF, 0), P(c, HALF, 0)].flatMap((p) => [p[0], p[2]]), "tun"); }
}

// A kerb 14 cm high between a road edge (a, b) and what lies behind it (c, d). Seen in the film; its height is inferred.
function curb(geo, a, b, c, d) {
  const g = geo(a[0], a[2], "granite"), up = (v) => [v[0], v[1] + 0.14, v[2]], dn = (v) => [v[0], v[1] - 0.1, v[2]], L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = [a[0] - d[0], 0, a[2] - d[2]], l = Math.hypot(n[0], n[2]) || 1;
  g.quad(up(a), up(b), up(c), up(d), UP, [0, L, 0, 0.3], kerb); g.quad(dn(a), dn(b), up(b), up(a), [n[0] / l, 0, n[2] / l], [0, L, 0, 0.24], kerb);
}

function cliffs(geo, W) {
  const open = (x, z) => { for (const t of TUNNELS) for (const p of t.cap ? [t.pts.at(-1)] : [t.pts[0], t.pts.at(-1)]) { if (Math.hypot(p[0] - x, p[1] - z) < HALF - 0.05) return p[2] + t.clear; } return 0; };
  for (const c of CLIFFS) for (let i = 0; i + 1 < c.pts.length; i++) {
    const a = c.pts[i], b = c.pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = -uz, nz = ux, n = Math.max(1, Math.round(L / 2)), over = open((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), rail = !!c.wall, face = rail ? pale : conc, lid = rail ? palecap : cap;
    const h = (k) => { const x = a[0] + ux * L * k, z = a[1] + uz * L * k; return { x, z, y: cliffHeights({ c, i, q: k, x, z, nx, nz }, ground) }; };
    W.colliders.addSeg(a[0], a[1], b[0], b[1], over ? "top" : "wall");
    for (let k = 0; k < n; k++) {
      const p = h(k / n), q = h((k + 1) / n), g = geo(p.x, p.z, "plaster"), at = (v, d, y) => [v.x + nx * d, y, v.z + nz * d], top = 0.9, f = [-nx, 0, -nz], u = [(L * k) / n / 6.3, (L * (k + 1)) / n / 6.3];
      const y0 = [over || p.y[0] - 0.4, over || q.y[0] - 0.4], y1 = [p.y[1] + top, q.y[1] + top];
      if (y1[0] < y0[0] + 0.95 && y1[1] < y0[1] + 0.95) continue;
      g.quad(at(p, 0, y0[0]), at(q, 0, y0[1]), at(q, 0, y1[1]), at(p, 0, y1[0]), f, rail ? [u[0] / 7, u[1] / 7, y0[0] / 30, y1[0] / 30] : [...u, y0[0] / 6.3, y1[0] / 6.3], face); // stretched on the tall wall: smooth concrete, only broad stains
      g.quad(at(p, -0.08, y1[0]), at(q, -0.08, y1[1]), at(q, 0.34, y1[1]), at(p, 0.34, y1[0]), UP, [...u, 0, 0.06], lid); g.quad(at(p, -0.08, y1[0] - 0.22), at(q, -0.08, y1[1] - 0.22), at(q, -0.08, y1[1]), at(p, -0.08, y1[0]), f, [...u, 0, 0.04], lid); // coping
      if (rail) curb(geo, at(p, -0.45, p.y[0]), at(q, -0.45, q.y[0]), at(q, 0, q.y[0]), at(p, 0, p.y[0]));
      g.quad(at(p, 0.34, p.y[1] - 0.3), at(q, 0.34, q.y[1] - 0.3), at(q, 0.34, y1[1]), at(p, 0.34, y1[0]), [nx, 0, nz], [...u, 0, 0.2], conc);
      if (rail) geo(p.x, p.z, "fence").quad(at(p, 0.13, y1[0]), at(q, 0.13, y1[1]), at(q, 0.13, y1[1] + 1.1), at(p, 0.13, y1[0] + 1.1), [nx, 0, nz], [(L * k) / n / 1.5, (L * (k + 1)) / n / 1.5, 0, 0.8]);
      // close the ground up to the wall on both sides: the surveyed surface stops up to 1.5 m short of it
      const strip = (key, d0, d1, dy) => { const E = [at(p, d0, 0), at(q, d0, 0), at(q, d1, 0), at(p, d1, 0)].map((v) => [v[0], terrain(v[0], v[2]) + dy, v[2]]); geo(p.x, p.z, key).quad(...E, UP, [...u.map((v) => v * 2.6), 0, 0.8]); };
      strip("grass", 0.05, 2.2, 0.03); if (!over) strip("asphalt", -0.05, -2.2, 0.004);
      else { const m = (v) => at(v, 0, 0), y = (v) => tunnelFloor(v.x + nx * 0.4, v.z + nz * 0.4) ?? v.y[0]; const A = m(p), B = m(q), C = at(q, -2.2, 0), E = at(p, -2.2, 0); geo(p.x, p.z, "asphalt").quad([A[0], y(p), A[2]], [B[0], y(q), B[2]], [C[0], terrain(C[0], C[2]) + 0.004, C[2]], [E[0], terrain(E[0], E[2]) + 0.004, E[2]], UP, [...u.map((v) => v * 2.6), 0, 0.9]); }
    }
  }
}

// The slip road: the city's survey leaves a hole here, its edges are those of the surfaces on either side.
const LEFT = [[-2774.7, 661.8], [-2770, 657], [-2748.5, 632], [-2727, 607], [-2718, 597], [-2708.2, 590.5]], RIGHT = [[-2767.7, 667.8], [-2763.5, 663.5], [-2744.4, 641.5], [-2722, 615.6], [-2714, 607], [-2702.2, 597.5]];
function slipRoad(geo) {
  for (let i = 0; i + 1 < LEFT.length; i++) { const n = Math.ceil(Math.hypot(LEFT[i + 1][0] - LEFT[i][0], LEFT[i + 1][1] - LEFT[i][1]) / 2.5);
    for (let k = 0; k < n; k++) for (let j = 0; j < 4; j++) { const V = (kk, jj) => { const l = [0, 1].map((d) => lerp(LEFT[i][d], LEFT[i + 1][d], kk / n)), r = [0, 1].map((d) => lerp(RIGHT[i][d], RIGHT[i + 1][d], kk / n)), w = lerp(-0.07, 1.04, jj / 4), x = lerp(l[0], r[0], w), z = lerp(l[1], r[1], w); return [x, (rampGround(x, z, ground(x, z)) ?? terrain(x, z)) + 0.03, z]; };
      const A = V(k, j), B = V(k + 1, j), C = V(k + 1, j + 1), E = V(k, j + 1), g = geo(A[0], A[2], "asphalt"), id = [A, B, C, E].map((p) => g.v(p[0], p[1], p[2], 0, 1, 0, p[0] / 2.4, p[2] / 2.4)); g.tri(id[0], id[2], id[1]); g.tri(id[0], id[3], id[2]); } }
}

// The kerb round the nose and up the left side of the slip road, and the painted wedge where the road divides (both seen in the film).
const WEDGE = 24;
function divide(geo) {
  const y = (x, z) => (rampGround(x, z, ground(x, z)) ?? terrain(x, z)) + 0.03, edge = [[-2776.9, 659.9], ...LEFT];
  for (let i = 0; i + 1 < edge.length; i++) { const a = edge[i], b = edge[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 2), nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, s = i ? 1 : -1; // pointing away from the slip road
    for (let k = 0; k < n; k++) { const P = (q, d) => { const x = lerp(a[0], b[0], q / n) + nx * d, z = lerp(a[1], b[1], q / n) + nz * d; return [x, z]; }, [p, q] = [P(k, 0), P(k + 1, 0)], h = y(...p), m = y(...q), [e, f] = [P(k, 0.35 * s), P(k + 1, 0.35 * s)]; curb(geo, [p[0], h, p[1]], [q[0], m, q[1]], [f[0], m, f[1]], [e[0], h, e[1]]); } }
  const A = edge[1], B = edge[0], tip = [A[0] - 0.707 * WEDGE, A[1] + 0.707 * WEDGE], n = 16; // a long thin triangle, its point towards the tunnel
  for (let k = 0; k < n; k++) { const V = (q, e) => { const x = lerp(tip[0], e[0], q / n), z = lerp(tip[1], e[1], q / n); return [x, y(x, z) + 0.012, z]; }; geo(A[0], A[1], "paint").quad(V(k, A), V(k + 1, A), V(k + 1, B), V(k, B), UP, [(k * 1.5) % 3, ((k * 1.5) % 3) + 1.5, 0, 0.1]); }
}

// The sign of the film's exit: a white direction panel on an arm, parking and fuel panels on the post, a tall lamp mast behind.
function signs(scene, W) {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const g = c.getContext("2d");
  g.fillStyle = "#e9ebe6"; g.fillRect(0, 0, 1024, 230); g.strokeStyle = "#1a1d22"; g.lineWidth = 12; g.strokeRect(14, 14, 996, 202); g.fillStyle = "#15181d"; g.textBaseline = "middle"; g.font = "700 104px Helvetica,Arial,sans-serif"; g.fillText("P", 60, 122); g.font = "700 62px Helvetica,Arial,sans-serif"; g.fillText("te", 134, 98); g.font = "700 104px Helvetica,Arial,sans-serif"; g.fillText("DAUPHINE", 222, 122);
  g.lineWidth = 16; g.beginPath(); g.moveTo(856, 70); g.lineTo(940, 160); g.moveTo(940, 104); g.lineTo(940, 160); g.lineTo(884, 160); g.stroke();
  for (const [x, f] of [[0, 0], [256, 1]]) { g.fillStyle = "#17458f"; g.fillRect(x, 256, 256, 256); g.strokeStyle = "#e9ebe6"; g.lineWidth = 8; g.strokeRect(x + 10, 266, 236, 236); if (f) { g.fillStyle = "#e9ebe6"; g.font = "700 190px Helvetica,Arial,sans-serif"; g.fillText("P", x + 66, 392); } else { g.fillStyle = "#e9ebe6"; g.fillRect(x + 56, 306, 144, 156); g.fillStyle = "#15181d"; g.fillRect(x + 84, 330, 62, 108); g.fillStyle = "#e9ebe6"; g.fillRect(x + 94, 342, 42, 30); g.strokeStyle = "#15181d"; g.lineWidth = 9; g.strokeRect(x + 152, 352, 20, 80); } }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const face = new THREE.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0 }), iron = new THREE.MeshStandardMaterial({ color: 0x2b2f33, roughness: 0.6, metalness: 0.4 });
  const G = new THREE.Group(), px = -2776.6, pz = 660.4, y = terrain(px, pz); G.position.set(px, y, pz); G.rotation.y = -Math.atan2(0.62, 0.78); // faces the traffic coming out of the tunnel
  const add = (geoM, m, x, yy, z) => { const o = new THREE.Mesh(geoM, m); o.position.set(x, yy, z); o.castShadow = true; G.add(o); return o; }, plate = (w, h, u0, v0, u1, v1, x, yy) => { const p = new THREE.PlaneGeometry(w, h), uv = p.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * uv.getY(i)); add(p, face, x, yy, 0.2); add(new THREE.BoxGeometry(w + 0.06, h + 0.06, 0.08), iron, x, yy, 0.14); };
  add(new THREE.CylinderGeometry(0.11, 0.14, 6.3, 10), iron, 0, 3.15, 0); add(new THREE.BoxGeometry(6, 0.14, 0.12), iron, 2.9, 6.05, 0); plate(3.6, 0.84, 0, 0.55, 1, 1, 4.1, 5.75); plate(1.05, 1.05, 0, 0, 0.25, 0.5, 0.75, 5.15); plate(1.05, 1.05, 0.25, 0, 0.5, 0.5, 0.75, 4.0);
  add(new THREE.CylinderGeometry(0.07, 0.17, 16, 10), iron, -1.2, 8, -0.8); add(new THREE.CylinderGeometry(0.75, 0.6, 0.35, 14), iron, -1.2, 15.9, -0.8);
  scene.add(G); W.colliders.addSeg(px - 1.2, pz, px + 0.2, pz, "b", 0.15); W.dauphineSign = [face, iron];
}

// The white line where the clock starts. Hidden while the menu is up: seen from the endless stretch it would jump with every step.
function startLine(scene, W, mats) {
  const v = [-0.25, 0.25].flatMap((d) => { const c = cruise(LINE + d); return [-1, 1].map((s) => [c.x + Math.cos(c.th) * s * (HALF - 0.5), c.y + 0.014, c.z + Math.sin(c.th) * s * (HALF - 0.5)]); });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v.flat(), 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0.8, 0, 0.8, 0, 0.8, 0, 0.8, 0], 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(new Array(12).fill(0.35), 3)); g.setIndex([0, 1, 3, 0, 3, 2]);
  W.startLine = new THREE.Mesh(g, mats.tunnel); W.startLine.visible = false; W.startLine.matrixAutoUpdate = false; scene.add(W.startLine);
}

export function buildPorteDauphine(scene, geo, W) { for (const t of TUNNELS) inside(geo, W, t); cliffs(geo, W); slipRoad(geo); divide(geo); signs(scene, W); startLine(scene, W, W.mats); }
