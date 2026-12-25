// Arc de Triomphe de l'Étoile, with its real sculpture. Sources and unknowns: references/arc-de-triomphe.md.
// Plan and openings: 44.82 x 22.21 m, great arch 29.19 x 14.62 m, side arches 18.68 x 8.44 m (Centre des monuments nationaux).
// Heights above the arches: IGN laser survey (cornice 38.7 m, parapet 47 m, roof block 49.5 m). The rest is read on photographs.
// Every face is drawn as its viewer sees it: u to the viewer's right, y up, d outwards from the wall.
import * as THREE from "three";
import { kit } from "./landmarks.js";
import { photo } from "./photo.js";
import { AREAS, COLS, ROWS, DEEP, GROUPS } from "./arc-relief.js";

const W2 = 44.82 / 2, D2 = 22.21 / 2, MAIN = { c: 0, w: 14.62, s: 29.19 - 7.31 }, SIDE = { c: 0, w: 8.44, s: 18.68 - 4.22 }, TOP = 31.4;
const T = [1.12, 1.12, 1.09], ONE = [0.96, 0.9, 0.81], K2 = "arcStone", ST = "stone", SIDES = [-1, 1], dk = (t, k) => t.map((v) => v * k);

export function arcMaterials(M) {
  if (M.arcStone) return; const p = photo("arc", 1), s = M.stone; // without the photographs: plain stone
  M.arcStone = new THREE.MeshStandardMaterial({ vertexColors: true, color: p ? s.color.clone().multiplyScalar(0.92) : s.color.clone().multiplyScalar(0.7), map: p ? p.map : null, roughness: 0.95, metalness: 0 });
}

export function buildArc(F, geo, W) {
  const K = kit(F, geo, 24), g = geo(F.cx, F.cz, K2), open = K.box;
  K.box = (key, x0, x1, y0, y1, z0, z1, t, tb) => { open(key, x0, x1, y0, y1, z0, z1, t, tb); if (y0 > 2) geo(F.cx, F.cz, key).quad(K.L(x0, y0, z0), K.L(x1, y0, z0), K.L(x1, y0, z1), K.L(x0, y0, z1), K.N(0, -1, 0), [x0 / 4, x1 / 4, z0 / 4, z1 / 4], dk(t, 0.75)); }; // with its underside: this monument is seen from below
  const FACES = [
    { hw: W2, P: (u, y, d) => [u, y, D2 + d], N: (u, y, d) => [u, y, d], arch: MAIN, frieze: "friezeL", attic: "atticL", right: ["depart", "marceau"], left: ["triomphe", "aboukir"] },       // Champs-Élysées
    { hw: W2, P: (u, y, d) => [-u, y, -D2 - d], N: (u, y, d) => [-u, y, -d], arch: MAIN, frieze: "friezeL", attic: "atticL", right: ["resistance", "arcole"], left: ["paix", "alexandrie"] }, // Grande-Armée
    { hw: D2, P: (u, y, d) => [W2 + d, y, -u], N: (u, y, d) => [d, y, -u], arch: SIDE, frieze: "friezeS", attic: "atticS", big: "austerlitz" },   // north, Avenue de Wagram
    { hw: D2, P: (u, y, d) => [-W2 - d, y, u], N: (u, y, d) => [-d, y, u], arch: SIDE, frieze: "friezeS", attic: "atticS", big: "jemmappes" },    // south, Avenue Kléber
  ];
  for (const f of FACES) face(f);

  // ---- the body ----
  for (const s of SIDES) {
    K.face(ST, (u, y) => [s * MAIN.w / 2, y, u], [-s, 0, 0], -D2, D2, MAIN.s, [SIDE], T); // inner walls of the great arch
    K.vault(ST, (a, y, d) => [s * (MAIN.w / 2 + d), y, a], SIDE.w, SIDE.s, 0, W2 - MAIN.w / 2, T);
    for (const [a, b] of [[-D2, -SIDE.w / 2], [SIDE.w / 2, D2]]) { // inside the arch: base, dado moulding, impost
      const x = (d) => s * (MAIN.w / 2 - d), bx = (y0, y1, d, t) => K.box(ST, Math.min(x(0), x(d)), Math.max(x(0), x(d)), y0, y1, a, b, t);
      bx(0, 1.1, 0.12, T); bx(5.75, 6.05, 0.12, dk(T, 0.9)); bx(20.3, 21.88, 0.12, dk(T, 0.88)); bx(21.5, 21.88, 0.4, T);
    }
  }
  K.vault(ST, (a, y, d) => [a, y, d], MAIN.w, MAIN.s, -D2, D2, T, false);
  coffers();
  // slabs above the arches: architrave, frieze, bed of the cornice, attic, parapet, roof block
  const slab = (hx, hz, y0, y1, t = T) => K.box(ST, -hx, hx, y0, y1, -hz, hz, t);
  slab(W2 + 0.02, D2 + 0.02, TOP, 35.4); slab(W2 + 0.5, D2 + 0.5, 35.4, 36.7, dk(T, 0.62)); slab(W2 + 1.95, D2 + 1.95, 36.7, 37.25); slab(W2 + 2.1, D2 + 2.1, 37.25, 38.55, dk(T, 0.8)); slab(W2 + 2.6, D2 + 2.6, 38.55, 38.7);
  slab(W2 + 0.05, D2 + 0.05, 38.7, 44.1); slab(W2 + 0.65, D2 + 0.65, 44.0, 44.55); slab(W2 + 0.6, D2 + 0.6, 44.55, 45.2, dk(T, 0.8)); slab(W2 + 1.0, D2 + 1.0, 45.2, 45.35); slab(W2 + 0.15, D2 + 0.15, 45.35, 45.8);
  slab(11.2, 6.9, 45.8, 47.9); slab(8.2, 6, 47.9, 48.9); slab(6, 3.8, 48.9, 49.54);

  // only the four piers are solid: the car can go through the great arch and both side passages
  for (const sx of SIDES) for (const sz of SIDES) {
    const x0 = sx * MAIN.w / 2, x1 = sx * W2, z0 = sz * SIDE.w / 2, z1 = sz * (D2 + 1.6), c = [K.L(x0, 0, z0), K.L(x1, 0, z0), K.L(x1, 0, z1), K.L(x0, 0, z1)];
    for (let i = 0; i < 4; i++) W.colliders.addSeg(c[i][0], c[i][2], c[(i + 1) % 4][0], c[(i + 1) % 4][2], "b");
  }

  function face(f) {
    const { hw, P, N, arch } = f, r = arch.w / 2, k = r / 7.31; // the side arches carry the same ornament, smaller
    const quad = (area, u0, u1, y0, y1, d0, d1, uv = AREAS[area], t = ONE) => { const sl = (d1 - d0) / (y1 - y0), l = Math.hypot(1, sl), n = N(0, -sl / l, 1 / l); g.quad(K.L(...P(u0, y0, d0)), K.L(...P(u1, y0, d0)), K.L(...P(u1, y1, d1)), K.L(...P(u0, y1, d1)), K.N(...n), uv, t); };
    const box = (u0, u1, y0, y1, d0, d1, t = T) => { const a = P(u0, 0, d0), b = P(u1, 0, d1); K.box(ST, Math.min(a[0], b[0]), Math.max(a[0], b[0]), y0, y1, Math.min(a[2], b[2]), Math.max(a[2], b[2]), t); };
    // ornament that repeats: one tile is `len` metres long and is stretched to fit a whole number of halves
    const band = (area, u0, u1, y0, y1, d0, d1, len, v0 = 0, v1 = 1) => { const [a, b, c, e] = AREAS[area], n = Math.max(1, Math.round((u1 - u0) / len * 2)), w = (u1 - u0) / n;
      for (let i = 0; i < n; i++) quad(area, u0 + i * w, u0 + (i + 1) * w, y0, y1, d0, d1, [a + (b - a) * (i % 2) / 2, a + (b - a) * ((i % 2) + 1) / 2, c + (e - c) * v0, c + (e - c) * v1]); };
    K.face(ST, (u, y) => P(u, y, 0), N(0, 0, 1), -hw, hw, TOP, [arch], T);
    spandrels(); piers();
    // entablature
    band("archi", -hw - 0.2, hw + 0.2, 31.5, 33, 0.12, 0.25, 6.85); box(-hw - 0.25, hw + 0.25, 32.94, 33.04, 0, 0.36);
    relief(f.frieze, -hw - 0.1, hw + 0.1, 33, 35.4, 0.1, 0.16, hw > 15 ? 180 : 90, 10);
    for (let n = Math.round(hw * 2 / 1.18), i = 0; i <= n; i++) { const u = -hw + 0.2 + i * (hw * 2 - 0.4) / n; box(u - 0.28, u + 0.28, 36.05, 36.7, 0.4, 1.7); }
    band("fascia", -hw - 2.3, hw + 2.3, 37.15, 38.62, 2.12, 2.58, 6.67);
    for (let n = Math.round((hw * 2 + 4.6) / 6.67 * 2), i = 1; i < n; i++) { const u = -hw - 2.3 + i * (hw * 2 + 4.6) / n; box(u - 0.24, u + 0.24, 38, 38.56, 2.35, 2.86, dk(T, 0.8)); } // lion heads
    // attic: pilasters, shields with the names of battles, crowning cornice, palmettes and heads
    relief(f.attic, -hw - 0.08, hw + 0.08, 38.7, 44.05, 0.12, 0.1, hw > 15 ? 150 : 76, 18);
    shields();
    band("topc", -hw - 0.8, hw + 0.8, 44.6, 45.22, 0.66, 0.98, 6.85);
    parapet();

    function spandrels() { // both upper corners of the arch, with its carved band and the winged figures
      const lo = arch.s + 2.84 * k, hi = arch.s + 9.19 * k, e = 8.18 * k, n = 30, rows = 10, d = 0.1;
      for (const s of SIDES) { const [a, b, c, h] = AREAS[s < 0 ? "spanL" : "spanR"];
        const uv = (u, y) => [s < 0 ? b + (a - b) * (-u / e) : a + (b - a) * (u / e), c + (h - c) * (y - lo) / (hi - lo)];
        const pt = (u, y) => g.v(...K.L(...P(u, y, d)), ...K.N(...N(0, 0, 1)), ...uv(u, y), ...ONE);
        for (let i = 0; i < n; i++) { const ua = s * e * i / n, ub = s * e * (i + 1) / n, low = (u) => Math.max(lo, Math.abs(u) < r ? arch.s + Math.sqrt(r * r - u * u) : lo);
          for (let j = 0; j < rows; j++) { const q = (u, t) => low(u) + (hi - low(u)) * t / rows, v = [pt(ua, q(ua, j)), pt(ub, q(ub, j)), pt(ub, q(ub, j + 1)), pt(ua, q(ua, j + 1))]; tri(v, s > 0); } }
        box(Math.min(s * e, s * (e + 0.16)), Math.max(s * e, s * (e + 0.16)), lo, hi, 0, 0.2);
        box(Math.min(s * r, s * (r + 1.1 * k)), Math.max(s * r, s * (r + 1.1 * k)), arch.s, lo, 0, 0.1); // the band of the arch, down to the impost
      }
      box(-e - 0.16, e + 0.16, hi - 0.05, hi + 0.14, 0, 0.22);
      const y = arch.s + r; box(-0.85 * k, 0.85 * k, y + 0.25 * k, y + 1.7 * k, 0, 0.95 * k); box(-0.7 * k, 0.7 * k, y - 0.15 * k, y + 0.5 * k, 0, 0.6 * k); box(-1.05 * k, 1.05 * k, y + 1.62 * k, y + 1.9 * k, 0, 1.1 * k); // keystone
    }
    function piers() {
      for (const s of SIDES) { const a = s < 0 ? -hw : r, b = s < 0 ? -r : hw, ex = s < 0 ? [0.12, 0] : [0, 0.12], c = (a + b) / 2;
        box(a - ex[0] * 2, b + ex[1] * 2, 0, 1.1, 0, 0.24); box(a - ex[0], b + ex[1], 1.1, 1.4, 0, 0.12); box(a - ex[0] * 1.6, b + ex[1] * 1.6, 5.72, 6.08, 0, 0.2);
        band("greek", a - ex[0], b + ex[1], 20.3, 21.35, 0.12, 0.12, 4.74, 0, 0.52); band("greek", a - ex[0] * 2, b + ex[1] * 2, 21.35, 22.2, 0.14, 0.52, 4.74, 0.52, 1); box(a - ex[0] * 6, b + ex[1] * 6, 22.2, 22.65, 0, 0.75);
        if (f.big) continue;
        const [group, panel] = s > 0 ? f.right : f.left;
        framed(panel, c, 9.7, 24.3, 5.6);
        // pedestal, with a cornice and a smaller step under the figures' feet
        box(c - 3.5, c + 3.5, 0, 1.15, 0, 1.45); box(c - 3.2, c + 3.2, 1.15, 6.02, 0, 1.2); box(c - 3.5, c + 3.5, 6.02, 6.3, 0, 1.5); box(c - 3.8, c + 3.8, 6.3, 6.72, 0, 1.8); box(c - 3.1, c + 3.1, 6.72, 7.3, 0, 1.6); box(c - 2.95, c + 2.95, 7.3, 7.75, 0, 1.45);
        statue(group, c);
        if (group === "depart") { const y = 16.85; g.quad(K.L(...P(c - 4.9, y + 0.12, 1.35)), K.L(...P(c - 3.1, y - 0.1, 1.3)), K.L(...P(c - 3.1, y + 0.12, 1.3)), K.L(...P(c - 4.9, y + 0.16, 1.35)), K.N(...N(0, 0, 1)), [0.2, 0.2001, 0.02, 0.0201], [0.12, 0.14, 0.13]); } // her bronze sword
      }
      if (f.big) framed(f.big, 0, 18.7, 24.3, 5.6);
    }
    function framed(area, c, w, y, h) { relief(area, c - w / 2, c + w / 2, y, y + h, 0.12, 0.14, Math.round(w * 6), 30); for (const [a, b, p, q] of [[-w / 2 - 0.12, w / 2 + 0.12, h, h + 0.12], [-w / 2 - 0.12, w / 2 + 0.12, -0.12, 0], [-w / 2 - 0.12, -w / 2, 0, h], [w / 2, w / 2 + 0.12, 0, h]]) box(c + a, c + b, y + p, y + q, 0, 0.22); }
    // a flat picture of stone relief, held off the wall
    function relief(area, u0, u1, y0, y1, d) { quad(area, u0, u1, y0, y1, d, d); for (const s of SIDES) { const u = s < 0 ? u0 : u1; g.quad(K.L(...P(u, y0, 0)), K.L(...P(u, y0, d)), K.L(...P(u, y1, d)), K.L(...P(u, y1, 0)), K.N(...N(s, 0, 0)), [AREAS.archi[0], AREAS.archi[0] + 0.01, AREAS.archi[2] + 0.02, AREAS.archi[2] + 0.021], ONE); } }
    function shields() { const [a, b, c, e] = AREAS[f.attic], long = hw > 15, n = long ? 11 : 5, first = long ? 178 / 2966 : 250 / 1986, step = long ? 261 / 2966 : 369 / 1986, w = hw * 2 + 0.16;
      for (let i = 0; i < n; i++) { if (!long && i === 2) continue; const u = -hw - 0.08 + w * (first + i * step), y = 42.2, R = 0.95; // [Inference] height of the shields, read on photographs
        const uv = (x, z) => [a + (b - a) * (u + x + hw + 0.08) / w, c + (e - c) * (y + z - 38.7) / 5.35], rings = [[1, 0.12], [0.82, 0.3], [0.5, 0.4], [0, 0.44]], m = 14, id = [];
        for (const [q, d] of rings) { const row = []; for (let j = 0; j <= m; j++) { const t = j / m * Math.PI * 2, x = Math.cos(t) * R * q, z = Math.sin(t) * R * q, l = Math.hypot(q * 0.7, 1); row.push(g.v(...K.L(...P(u + x, y + z, d)), ...K.N(...N(Math.cos(t) * q * 0.7 / l, Math.sin(t) * q * 0.7 / l, 1 / l)), ...uv(x, z), ...ONE)); } id.push(row); }
        for (let q = 0; q < 3; q++) for (let j = 0; j < m; j++) tri([id[q][j], id[q][j + 1], id[q + 1][j + 1], id[q + 1][j]], true); } }
    function parapet() { // heads and palmettes along the edge of the roof: one period of the photograph, cut to its outline
      const [a, b, c, e] = AREAS.acro, prof = [1, 0.97, 0.88, 0.6, 0.55, 0.72, 0.78, 0.6, 0.5, 0.74, 0.78, 0.62, 0.55, 0.62, 0.9, 1], n = Math.round((hw * 2) / 3.95), w = hw * 2 / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < 15; j++) { const u0 = -hw + w * (i + j / 15), u1 = u0 + w / 15, x0 = a + (b - a) * j / 15, x1 = a + (b - a) * (j + 1) / 15, v = (h) => c + (e - c) * h;
        for (const d of [0.12, -0.18]) { const q = (u, x, h) => g.v(...K.L(...P(u, 45.35 + 1.65 * h, d)), ...K.N(...N(0, 0, d > 0 ? 1 : -1)), x, v(h), ...ONE); tri([q(u0, x0, 0), q(u1, x1, 0), q(u1, x1, prof[j + 1]), q(u0, x0, prof[j])], d > 0); } } }
    // The great groups: a net of points pushed out from the wall by the depth map
    function statue(name, c) {
      const G = GROUPS[name], [a, b, v0, v1] = AREAS[name], raw = Uint8Array.from(atob(G.h), (q) => q.charCodeAt(0)), D = (i, j) => (i < 0 || j < 0 || i >= COLS || j >= ROWS ? 0 : raw[j * COLS + i] / 255 * DEEP);
      const dx = (G.x[1] - G.x[0]) / COLS, dy = (G.y[1] - G.y[0]) / ROWS, id = new Map();
      const at = (i, j) => { const key = j * COLS + i; if (id.has(key)) return id.get(key); const nx = -(D(i + 1, j) - D(i - 1, j)) / (2 * dx), ny = (D(i, j + 1) - D(i, j - 1)) / (2 * dy), l = Math.hypot(nx, ny, 1), fx = (i + 0.5) / COLS, fy = (j + 0.5) / ROWS;
        const v = g.v(...K.L(...P(c + G.x[0] + fx * (G.x[1] - G.x[0]), G.y[1] - fy * (G.y[1] - G.y[0]), D(i, j) - 0.02)), ...K.N(...N(nx / l, ny / l, 1 / l)), a + fx * (b - a), v1 - fy * (v1 - v0), ...ONE); id.set(key, v); return v; };
      for (let j = 0; j < ROWS - 1; j++) for (let i = 0; i < COLS - 1; i++) { if (!(D(i, j) || D(i + 1, j) || D(i, j + 1) || D(i + 1, j + 1))) continue; tri([at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)], true); }
    }
    function tri([a, b, c, d], ccw) { if (ccw) { g.tri(a, b, c); g.tri(a, c, d); } else { g.tri(a, c, b); g.tri(a, d, c); } }
  }

  function coffers() { // ribs of the great vault: square coffers between them
    const r = MAIN.w / 2, h = 0.22, A = 13, Z = 7, G = geo(F.cx, F.cz, ST), t = dk(T, 0.78), at = (a, q, z) => K.L(Math.cos(a) * q, MAIN.s + Math.sin(a) * q, z);
    const rib = (a0, a1, z0, z1) => { const m = (a0 + a1) / 2, n = K.N(-Math.cos(m), -Math.sin(m), 0), q = r - h; G.quad(at(a0, q, z0), at(a1, q, z0), at(a1, q, z1), at(a0, q, z1), n, [0, 0.5, 0, 0.5], t);
      for (const z of [z0, z1]) G.quad(at(a0, r, z), at(a1, r, z), at(a1, q, z), at(a0, q, z), K.N(0, 0, z === z0 ? -1 : 1), [0, 0.5, 0, 0.1], dk(t, 0.8));
      for (const a of [a0, a1]) { const s = a === a0 ? 1 : -1; G.quad(at(a, r, z0), at(a, r, z1), at(a, q, z1), at(a, q, z0), K.N(Math.sin(a) * s, -Math.cos(a) * s, 0), [0, 0.5, 0, 0.1], dk(t, 0.8)); } };
    for (let i = 0; i <= A; i++) { const a = Math.PI * i / A; rib(Math.max(0, a - 0.045), Math.min(Math.PI, a + 0.045), -D2 + 0.9, D2 - 0.9); }
    for (let z = 0; z <= Z; z++) for (let i = 0; i < 26; i++) { const c = -D2 + 0.9 + z * (2 * D2 - 1.8) / Z; rib(Math.PI * i / 26, Math.PI * (i + 1) / 26, c - 0.3, c + 0.3); }
  }
}
