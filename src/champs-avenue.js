// The avenue between the houses of the Champs-Élysées: where its paving lies and which trees stand in it. The paving itself is drawn in src/wear.js.
// Measured on street photos of 2 December 2025 laid flat (Panoramax f0a2fffd, e7e52a57, 05560eb8, c2e6d1f0). The south side is taken as the mirror of
// the north; photo 1692c37b shows the same setts, dark bands and edge strip there.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import * as T from "./textures.js";

export const qp = (x, z) => { const a = x + 1097.28, b = z - 247.17; return [0.4344 * a - 0.9007 * b, 0.9007 * a + 0.4343 * b]; }; // metres north of the middle line, metres from the Arc
export const P0 = 122, P1 = 1158;
export const onAvenue = (x, z, w = 37) => { const [q, p] = qp(x, z); return Math.abs(q) < w && p > P0 && p < P1; };
// true for the plane trees in the two rows on each side: their feet have a ring of ivy
export const avenueTree = (x, z) => { const [q, p] = qp(x, z), a = Math.abs(q); return p > P0 && p < P1 && (Math.abs(a - 15.6) < 0.9 || Math.abs(a - 25.3) < 0.9); };

// For each metre of the avenue the place of the nearest tree: rows 0 and 1 north inner and outer, rows 2 and 3 south
export function avenueTrees(D) {
  const N = 1200, a = new Float32Array(N * 4).fill(-99), rows = [[], [], [], []];
  for (let i = 0; i < D.trees.length; i += 5) { const x = D.trees[i] / 100, z = D.trees[i + 1] / 100; if (!avenueTree(x, z)) continue; const [q, p] = qp(x, z); rows[(q > 0 ? 0 : 2) + (Math.abs(q) > 20 ? 0 : 1)].push(p); }
  rows.forEach((r, k) => { for (let i = 0; i < N; i++) { let best = -99; for (const p of r) if (Math.abs(p - i - 0.5) < Math.abs(best - i - 0.5)) best = p; a[k * N + i] = best; } });
  const t = new THREE.DataTexture(a, N, 4, THREE.RedFormat, THREE.FloatType); t.internalFormat = "R32F"; t.needsUpdate = true; return t;
}

// The lamps along both rows of trees
export const avenueLampAt = (x, z) => { const [q, p] = qp(x, z), a = Math.abs(q); return p > P0 && p < P1 && a > 13.5 && a < 28; };

// One plane tree 12 m high, its crown clipped into a tall block along the avenue (photos cc78afe8, d15aaf3c of May 2025): x along the avenue, z across it.
export function avenueTreeModel(low) {
  const r = T.rng(83), pos = [], nor = [], uv = [], col = [], idx = [], N = low ? 34 : 66, A = 4, B = 3, Y0 = 4.4, Y1 = 12.2;
  const wide = (y) => { const k = (y - Y0) / (Y1 - Y0); return k < 0.18 ? 0.62 + 0.38 * Math.sin((k / 0.18) * 1.57) : k > 0.72 ? Math.sqrt(Math.max(0.08, 1 - ((k - 0.72) / 0.3) ** 2)) : 1; };
  for (let i = 0; i < N; i++) {
    const an = ((i * 0.618) % 1) * 6.283 + r() * 0.3, y = Y0 + 0.8 + (Y1 - Y0 - 1.2) * ((i + 0.5) / N), w = wide(y), deep = i % 4 === 3 ? 0.4 : 0.74 + r() * 0.12, sq = Math.pow(Math.abs(Math.cos(an)) ** 3.2 + Math.abs(Math.sin(an)) ** 3.2, -1 / 3.2); // between a circle and a box
    const c = new THREE.Vector3(Math.cos(an) * sq * A * w * deep, y, Math.sin(an) * sq * B * w * deep), d = new THREE.Vector3(Math.cos(an) / A * 3, y > 10.6 ? 1 : y < 5.6 ? -0.5 : 0.12, Math.sin(an) / B * 3).normalize(), size = 1.15 + r() * 0.45;
    const t1 = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).cross(d).normalize(), t2 = d.clone().cross(t1).normalize(); t1.lerp(d, (r() - 0.5) * 1.1).normalize(); const b = pos.length / 3;
    for (const [a, e] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const p = c.clone().addScaledVector(t1, a * size).addScaledVector(t2, e * size), n = new THREE.Vector3(p.x / A, (p.y - 7.4) / 5, p.z / B).normalize().lerp(d, 0.45).normalize(), s = (deep < 0.5 ? 0.55 : 1) * (0.72 + 0.28 * Math.min(1, Math.max(0, (p.y - Y0) / 5)));
      pos.push(p.x, p.y, p.z); nor.push(n.x, n.y * 0.8 + 0.2, n.z); uv.push((a + 1) / 2, (e + 1) / 2); col.push(s, s, s);
    }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const crown = new THREE.BufferGeometry(); for (const [k, a, n] of [["position", pos, 3], ["normal", nor, 3], ["uv", uv, 2], ["color", col, 3]]) crown.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); crown.setIndex(idx);
  const limb = (P, m, seg) => { // a tapering limb through the points [x, y, z, r]
    const C = new THREE.CatmullRomCurve3(P.map((q) => new THREE.Vector3(q[0], q[1], q[2]))), g = new THREE.TubeGeometry(C, seg, 1, m), p = g.attributes.position, u = g.attributes.uv;
    for (let i = 0; i <= seg; i++) { const t = i / seg, o = C.getPointAt(t), f = t * (P.length - 1), k = Math.min(P.length - 2, Math.floor(f)), R = P[k][3] + (P[k + 1][3] - P[k][3]) * (f - k); for (let j = 0; j <= m; j++) { const v = i * (m + 1) + j; p.setXYZ(v, o.x + (p.getX(v) - o.x) * R, o.y + (p.getY(v) - o.y) * R, o.z + (p.getZ(v) - o.z) * R); u.setXY(v, j / m, (t * C.getLength()) / 2); } } return g; };
  const wood = [limb([[0, -0.1, 0, 0.23], [0.01, 0.5, 0, 0.175], [0.03, 2.6, 0.02, 0.155], [0, 4.6, 0, 0.14], [0.05, 7.2, 0.04, 0.09], [0, 10, 0, 0.04]], low ? 6 : 9, 10)];
  for (let i = 0; i < 7; i++) { const a = i * 2.4 + 0.4, y = 4 + i * 0.62, l = 2.1 - i * 0.13; wood.push(limb([[0, y, 0, 0.075 - i * 0.004], [Math.cos(a) * l * 0.4, y + 0.55, Math.sin(a) * l * 0.36, 0.055], [Math.cos(a) * l, y + 1.9, Math.sin(a) * l * 0.8, 0.02]], low ? 4 : 5, 4)); }
  return { crown, wood: mergeGeometries(wood) };
}
// The foot of each tree: a low granite ring 1.9 m across, filled with ivy (photos f0a2fffd, e7e52a57)
export function ivyRing() {
  const r = T.rng(87), stone = new THREE.LatheGeometry([[0.98, -0.05], [0.98, 0.1], [0.95, 0.125], [0.89, 0.125], [0.87, 0.02]].map(([a, b]) => new THREE.Vector2(a, b)), 26);
  const gs = [], card = (x, y, z, s, tilt, an) => { const g = new THREE.PlaneGeometry(s, s), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, 0.3 + u.getX(i) * 0.28, 0.3 + u.getY(i) * 0.28); g.rotateX(-Math.PI / 2 + tilt); g.rotateY(an); g.translate(x, y, z); const c = 0.55 + r() * 0.45; g.setAttribute("color", new THREE.Float32BufferAttribute(Array(12).fill(c), 3)); return g; };
  for (let i = 0; i < 46; i++) { const a = i * 2.39996, d = Math.sqrt((i + 0.5) / 46) * 0.84; gs.push(card(Math.cos(a) * d, 0.1 + 0.17 * (1 - d * d) + r() * 0.05, Math.sin(a) * d, 0.42 + r() * 0.16, (r() - 0.2) * 0.9, r() * 6.283)); }
  const bed = new THREE.CircleGeometry(0.9, 18); bed.rotateX(-Math.PI / 2); bed.translate(0, 0.07, 0); { const u = bed.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0.4 + u.getX(i) * 0.2, 0.4 + u.getY(i) * 0.2); bed.setAttribute("color", new THREE.Float32BufferAttribute(Array(u.count * 3).fill(0.3), 3)); }
  return { stone, ivy: mergeGeometries([bed, ...gs]) };
}
