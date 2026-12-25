// Shared building tools for the player's Mercedes (mercedes.js, mercedes-lamps.js, mercedes-cabin.js).
// Local axes: forward is -Z, up is +Y; s is the distance from the front of the body, 10 cm behind the bumper.
import * as THREE from "three";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { range } from "./car-body.js";

export const SIDES = [-1, 1];
export const bare = (g) => { const o = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(o.attributes)) if (k !== "position" && k !== "normal") o.deleteAttribute(k); o.clearGroups(); return o; };
export const placed = (g, x, y, z) => { const o = bare(g); o.translate(x, y, z); return o; };
export const block = (w, h, d, x, y, z) => placed(new THREE.BoxGeometry(w, h, d), x, y, z);
export const round = (w, h, d, r, x = 0, y = 0, z = 0, seg = 2) => placed(new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w * 0.499, h * 0.499, d * 0.499)), x, y, z);
export const rod = (r, l, x, y, z, axis = "y", seg = 12, r2 = r) => { const g = new THREE.CylinderGeometry(r2, r, l, seg); if (axis === "z") g.rotateX(Math.PI / 2); if (axis === "x") g.rotateZ(Math.PI / 2); return placed(g, x, y, z); };
export const wire = (pts, r, seg = 24, sides = 8) => bare(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.2), seg, r, sides));
export const canvasTex = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; };

// a smooth sheet p(a, b), a and b from 0 to 1, whose front looks towards `out`
export function sheet(p, na, nb, out) {
  const P = [], U = [], I = [], w = nb + 1; for (let i = 0; i <= na; i++) for (let j = 0; j <= nb; j++) { P.push(...p(i / na, j / nb)); U.push(i / na, j / nb); }
  for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) { const a = i * w + j; I.push(a, a + w, a + w + 1, a, a + w + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  let sum = 0; const N = g.attributes.normal; for (let i = 0; i < N.count; i++) sum += N.getX(i) * out[0] + N.getY(i) * out[1] + N.getZ(i) * out[2];
  if (sum < 0) { for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; g.setIndex(I); g.computeVertexNormals(); } return g;
}
// closed rings of points joined one after the other; sharper corners than `crease` stay sharp
export function loft(rings, crease = 0.6) {
  const P = [], n = rings[0].length; for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, [a, b, c, d] = [rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]]; P.push(...a, ...b, ...c, ...a, ...c, ...d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); return toCreasedNormals(g, crease);
}
// a cross-section [[x, y], ...] in the plane of the car's length, drawn out across its width from x0 to x1; prof: [s, y]
export const across = (prof, x0, x1, L, crease = 0.5) => { const P = [], z = (s) => s - L / 2, tri = (...q) => q.forEach((v) => P.push(...v)); for (let i = 0; i + 1 < prof.length; i++) { const [a, b] = [prof[i], prof[i + 1]], q = [[x0, a[1], z(a[0])], [x1, a[1], z(a[0])], [x1, b[1], z(b[0])], [x0, b[1], z(b[0])]]; tri(q[0], q[3], q[2], q[0], q[2], q[1]); }
  const shape = THREE.ShapeUtils.triangulateShape(prof.map(([s, y]) => new THREE.Vector2(s, y)), []); for (const f of shape) for (const [x, o] of [[x0, f], [x1, [f[0], f[2], f[1]]]]) tri(...o.map((k) => [x, prof[k][1], z(prof[k][0])]));
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); return toCreasedNormals(g, crease); };

// the outline of the car seen from above, from the middle of an end round its corner and along the flank
export function outline(F, back) {
  const L = F.L, pts = [], end = F.hw(back ? L : 0); for (let i = 0; i <= 8; i++) pts.push([(end * i) / 8, 0]);
  for (let d = 0.004; d < 1.6; d *= d < 0.25 ? 1.32 : 1.12) pts.push([F.hw(back ? L - d : d), d]);
  let u = 0; const run = pts.map((p, i) => (i ? (u += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])) : 0)), zs = back ? 1 : -1;
  const path = (v) => { let i = 0; while (i < run.length - 2 && v > run[i + 1]) i++; const t = Math.min(1, (v - run[i]) / (run[i + 1] - run[i])), [x0, d0] = pts[i], [x1, d1] = pts[i + 1], l = Math.hypot(x1 - x0, d1 - d0);
    return { x: x0 + (x1 - x0) * t, z: zs * (L / 2 - d0 - (d1 - d0) * t), nx: (d1 - d0) / l, nz: (zs * (x1 - x0)) / l }; };
  path.far = (d) => { let i = 0; while (i < pts.length - 2 && pts[i + 1][1] < d) i++; return run[i] + ((run[i + 1] - run[i]) * (d - pts[i][1])) / (pts[i + 1][1] - pts[i][1]); }; // how far along the outline a point of the flank lies, d metres from that end
  path.lift = (v, o, y, sd = 1) => { const a = path(Math.max(0, v - 0.012)), b = path(v + 0.012), p = path(v), x = a.nx + b.nx, z = a.nz + b.nz, l = Math.hypot(x, z) || 1; return [sd * (p.x + (x / l) * o), y, p.z + (z / l) * o]; }; // a point o metres outside the skin
  return path;
}
// pulls a cross-section [[outwards, up], ...] along the outline between u0 and u1, on both sides; ends: how far the section closes at each end
// hug: [from, to, share left, share of the height left]: the section draws in towards the body along that stretch, as the bumpers do towards the wheels
export function sweep(path, u0, u1, prof, steps = 24, tip = 0, hug = null) {
  const P = [], back = path(0).nz > 0 ? 1 : -1, stops = [...range(u0, u1, steps), ...(tip ? [0.06, 0.2, 0.45, 0.75].flatMap((k) => (u0 > 0 ? [u0 + k * tip, u1 - k * tip] : [u1 - k * tip])) : [])].sort((a, b) => a - b), my = prof.reduce((a, p) => a + p[1], 0) / prof.length;
  for (const sd of SIDES) {
    const at = (i, k) => { const y = prof[k][1], hk = hug ? Math.max(0, Math.min(1, (stops[i] - hug[0]) / (hug[1] - hug[0]))) : 0, o = prof[k][0] * (1 - (1 - (hug ? hug[2] : 1)) * hk * hk * (3 - 2 * hk)), e = tip ? Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - Math.min(u0 > 0 ? stops[i] - u0 : 9, u1 - stops[i]) / tip) ** 2)) : 1; return path.lift(stops[i], o * (0.25 + 0.75 * e), my + (y - my) * (0.35 + 0.65 * e) * (1 - (1 - ((hug && hug[3]) || 1)) * hk * hk * (3 - 2 * hk)), sd); };
    for (let i = 0; i + 1 < stops.length; i++) for (let k = 0; k + 1 < prof.length; k++) { const q = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)], o = sd * back > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]; for (const j of o) P.push(...q[j]); }
    for (const [i, s] of [[0, 1], [stops.length - 1, -1]]) for (let k = 1; k + 1 < prof.length; k++) { const q = [at(i, 0), at(i, k), at(i, k + 1)], o = sd * back * s > 0 ? [0, 2, 1] : [0, 1, 2]; for (const j of o) P.push(...q[j]); } // closed ends
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); return toCreasedNormals(g, 0.7);
}
// a ribbed lamp glass on the outline: edges u0(t) and u1(t) with t from the bottom (0) to the top (1)
export const lens = (path, u0, u1, y0, y1, ribs, deep, nu = 14, rib = 0.28) => mergeGeometries(SIDES.map((sd) => { const mid = path((u0(0.5) + u1(0.5)) / 2); return sheet((a, b) => { const e = Math.min(1, Math.min(b, 1 - b) * 24), r = Math.abs(Math.sin(b * ribs * Math.PI)) ** 0.4, rim = Math.min(1, Math.min(a, 1 - a) * nu * 1.01); return path.lift(u0(b) + (u1(b) - u0(b)) * a, 0.004 + (deep * (1 - rib) + deep * rib * r) * (0.4 + 0.6 * rim) * e, y0 + (y1 - y0) * b, sd); }, nu, ribs * 7, [sd * mid.nx, 0, mid.nz]); }));

// Nose and tail are gently bowed seen from above: everything built on a straight front is pushed back, more the further it lies from the middle.
// Fades out at the wheels. dip: metres pushed back at 1 m from the middle; reach: where it ends, from that end of the body
export function bow(g, L, [df, rf], [dr, rr]) {
  const P = g.attributes.position, N = g.attributes.normal; const fade = (s, r) => { const t = Math.max(0, Math.min(1, s / r)); return [1 - t * t * (3 - 2 * t), t > 0 && t < 1 ? (-6 * t * (1 - t)) / r : 0]; };
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), front = z < 0, s = front ? z + L / 2 : L / 2 - z, [d, r, sg] = front ? [df, rf, 1] : [dr, rr, -1]; if (s >= r) continue;
    const [f, fs] = fade(s, r), fx = sg * 2 * d * x * f, fz = d * x * x * fs, nz = N.getZ(i) / (1 + fz), nx = N.getX(i) - fx * nz, ny = N.getY(i), l = Math.hypot(nx, ny, nz) || 1;
    P.setZ(i, z + sg * d * x * x * f); N.setXYZ(i, nx / l, ny / l, nz / l); }
  P.needsUpdate = N.needsUpdate = true; g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}

// the three-pointed star in its ring, solid, facing -Z, centred on the origin
export function star3(r, t = r * 0.075) {
  const parts = [bare(new THREE.TorusGeometry(r - t, t, 8, 36))];
  for (let k = 0; k < 3; k++) { const g = new THREE.ConeGeometry(r * 0.19, r * 0.93, 4); g.rotateY(Math.PI / 4); g.scale(1, 1, 0.45); g.translate(0, r * 0.465, 0); g.rotateZ((k * Math.PI * 2) / 3); parts.push(bare(g)); }
  return mergeGeometries(parts.map((g) => bare(g)));
}
// the same star drawn flat, centred at (cx, cy), radius r
export function star(g, cx, cy, r) {
  g.lineWidth = r * 0.12; g.beginPath(); g.arc(cx, cy, r * 0.93, 0, Math.PI * 2); g.stroke(); g.beginPath();
  for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + (k * 2 * Math.PI) / 3, p = (q, l) => [cx + Math.cos(q) * r * l, cy + Math.sin(q) * r * l]; g.moveTo(cx, cy); g.lineTo(...p(a - Math.PI / 3, 0.15)); g.lineTo(...p(a, 0.9)); g.lineTo(...p(a + Math.PI / 3, 0.15)); g.closePath(); }
  g.fill();
}
