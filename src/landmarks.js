// Landmarks modelled by hand from their published dimensions, placed on their real footprint.
// Arc du Carrousel about 19 m high, 23 m wide, 7.3 m deep [Unverified: arch openings estimated from photos].
import { buildMadeleine, madeleineDrop } from "./madeleine.js";
import { terrain } from "./data.js";
import { buildArc } from "./arc-etoile.js";
import { buildGarnier } from "./garnier.js";
import { buildSacreCoeur } from "./sacre-coeur.js";
import { bourbonPart } from "./concorde-river.js";
import { buildSaintPierre } from "./montmartre.js";

// A frame on the ground: centre (cx, cz), long axis ex, short axis ez (both unit, in the x-z plane), base height.
export function frameFromParts(parts) {
  let big = null, ba = 0;
  for (const p of parts) { let a = 0; for (let i = 0; i < p.ring.length; i++) { const u = p.ring[i], v = p.ring[(i + 1) % p.ring.length]; a += u[0] * v[1] - v[0] * u[1]; } if (Math.abs(a) > ba) { ba = Math.abs(a); big = p; } }
  let bl = 0, ex = [1, 0];
  for (let i = 0; i < big.ring.length; i++) { const u = big.ring[i], v = big.ring[(i + 1) % big.ring.length], l = Math.hypot(v[0] - u[0], v[1] - u[1]); if (l > bl) { bl = l; ex = [(v[0] - u[0]) / l, (v[1] - u[1]) / l]; } }
  let ez = [-ex[1], ex[0]];
  const span = (d) => { let lo = Infinity, hi = -Infinity; for (const p of parts) for (const q of p.ring) { const v = q[0] * d[0] + q[1] * d[1]; lo = Math.min(lo, v); hi = Math.max(hi, v); } return hi - lo; };
  if (span(ez) > span(ex)) { ex = ez; ez = [-ex[1], ex[0]]; } // the long axis is the longer side of the whole monument
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, base = Infinity;
  for (const p of parts) for (const q of p.ring) { const a = q[0] * ex[0] + q[1] * ex[1], b = q[0] * ez[0] + q[1] * ez[1]; x0 = Math.min(x0, a); x1 = Math.max(x1, a); z0 = Math.min(z0, b); z1 = Math.max(z1, b); base = Math.min(base, terrain(q[0], q[1])); }
  const a = (x0 + x1) / 2, b = (z0 + z1) / 2;
  return { cx: ex[0] * a + ez[0] * b, cz: ex[1] * a + ez[1] * b, ex, ez, base };
}

// Drawing in the monument's own coordinates: x along the long side, y up, z along the short side.
export function kit(F, geo, seg = 16) {
  const L = (x, y, z) => [F.cx + F.ex[0] * x + F.ez[0] * z, F.base + y, F.cz + F.ex[1] * x + F.ez[1] * z];
  const N = (x, y, z) => [F.ex[0] * x + F.ez[0] * z, y, F.ex[1] * x + F.ez[1] * z];
  const G = (key) => geo(F.cx, F.cz, key);
  const dk = (t, k = 0.72) => [t[0] * k, t[1] * k, t[2] * k];
  // a box, without its underside
  const box = (key, x0, x1, y0, y1, z0, z1, t, tb = dk(t, 0.85)) => {
    const g = G(key), uv = (a, b, c, d) => [a / 4, b / 4, c / 4, d / 4];
    g.quad(L(x0, y0, z1), L(x1, y0, z1), L(x1, y1, z1), L(x0, y1, z1), N(0, 0, 1), uv(x0, x1, y0, y1), tb, t);
    g.quad(L(x1, y0, z0), L(x0, y0, z0), L(x0, y1, z0), L(x1, y1, z0), N(0, 0, -1), uv(x0, x1, y0, y1), tb, t);
    g.quad(L(x1, y0, z1), L(x1, y0, z0), L(x1, y1, z0), L(x1, y1, z1), N(1, 0, 0), uv(z0, z1, y0, y1), tb, t);
    g.quad(L(x0, y0, z0), L(x0, y0, z1), L(x0, y1, z1), L(x0, y1, z0), N(-1, 0, 0), uv(z0, z1, y0, y1), tb, t);
    g.quad(L(x0, y1, z1), L(x1, y1, z1), L(x1, y1, z0), L(x0, y1, z0), N(0, 1, 0), uv(x0, x1, z0, z1), t);
  };
  // A flat face from s0 to s1 (position along the face) and 0 to top, pierced by round-headed openings
  // [{ c: centre, w: width, s: springing height }]. P(s, y) gives the local point, n the local normal.
  const face = (key, P, n, s0, s1, top, ops, t) => {
    const g = G(key), cut = [s0], Q = (s, y) => L(...P(s, y)), uv = (a, b, c, d) => [a / 4, b / 4, c / 4, d / 4], nn = N(...n);
    for (const o of ops) cut.push(o.c - o.w / 2, o.c + o.w / 2);
    cut.push(s1);
    for (let i = 0; i < cut.length; i += 2) if (cut[i + 1] > cut[i] + 0.01) g.quad(Q(cut[i], 0), Q(cut[i + 1], 0), Q(cut[i + 1], top), Q(cut[i], top), nn, uv(cut[i], cut[i + 1], 0, top), dk(t, 0.8), t);
    for (const o of ops) for (let k = 0; k < seg; k++) { // above each opening: strips from the arch up to the top
      const a0 = Math.PI - (k / seg) * Math.PI, a1 = Math.PI - ((k + 1) / seg) * Math.PI, r = o.w / 2;
      const sa = o.c + Math.cos(a0) * r, sb = o.c + Math.cos(a1) * r, ya = o.s + Math.sin(a0) * r, yb = o.s + Math.sin(a1) * r;
      g.quad(Q(sa, ya), Q(sb, yb), Q(sb, top), Q(sa, top), nn, uv(sa, sb, ya, top), t);
    }
  };
  // The inside of a round-headed passage running along the local axis from d0 to d1: two jambs and the vault.
  // P(across, y, along) gives the local point; `side` turns the normals inwards.
  const vault = (key, P, w, spring, d0, d1, t, jambs = true) => {
    const g = G(key), r = w / 2, Q = (a, y, d) => L(...P(a, y, d)), sh = dk(t, 0.62);
    if (jambs) for (const s of [-1, 1]) { const n = P(-s, 0, 0); g.quad(Q(s * r, 0, d0), Q(s * r, 0, d1), Q(s * r, spring, d1), Q(s * r, spring, d0), N(n[0] - P(0, 0, 0)[0], 0, n[2] - P(0, 0, 0)[2]), [d0 / 4, d1 / 4, 0, spring / 4], dk(t, 0.55), sh); }
    for (let k = 0; k < seg; k++) {
      const a0 = (k / seg) * Math.PI, a1 = ((k + 1) / seg) * Math.PI;
      const p0 = [Math.cos(a0) * r, spring + Math.sin(a0) * r], p1 = [Math.cos(a1) * r, spring + Math.sin(a1) * r], am = (a0 + a1) / 2;
      const o = P(0, 0, 0), nl = P(-Math.cos(am), 0, 0);
      g.quad(Q(p0[0], p0[1], d0), Q(p0[0], p0[1], d1), Q(p1[0], p1[1], d1), Q(p1[0], p1[1], d0), N(nl[0] - o[0], -Math.sin(am), nl[2] - o[2]), [d0 / 4, d1 / 4, (k * r * Math.PI / seg) / 4, ((k + 1) * r * Math.PI / seg) / 4], sh);
    }
  };
  const column = (key, x, z, y0, y1, r, t) => { // a plain round shaft with a base and a capital
    const g = G(key), n = 12;
    for (let k = 0; k < n; k++) { const a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2, am = (a0 + a1) / 2;
      g.quad(L(x + Math.cos(a0) * r, y0, z + Math.sin(a0) * r), L(x + Math.cos(a1) * r, y0, z + Math.sin(a1) * r), L(x + Math.cos(a1) * r * 0.88, y1, z + Math.sin(a1) * r * 0.88), L(x + Math.cos(a0) * r * 0.88, y1, z + Math.sin(a0) * r * 0.88), N(Math.cos(am), 0, Math.sin(am)), [k / n, (k + 1) / n, y0 / 4, y1 / 4], dk(t, 0.85), t); }
    box("stone", x - r * 1.3, x + r * 1.3, y0 - 0.5, y0, z - r * 1.3, z + r * 1.3, [1, 0.97, 0.9]);
    box("stone", x - r * 1.35, x + r * 1.35, y1, y1 + 0.8, z - r * 1.35, z + r * 1.35, [1.08, 1.04, 0.96]);
  };
  return { L, N, box, face, vault, column, dk };
}

// Eiffel Tower, from its published dimensions: 125 m square base, platforms at 57.6 m, 115.7 m and 276 m, top 300 m
// (330 m with the antennas). The outline of its faces is close to an exponential curve [Inference: fitted to those
// figures]. The car can drive between the legs.
export function eiffel(F, geo, W) {
  const K = kit(F, geo), G = geo(F.cx, F.cz, "lattice"), t = [1, 1, 1];
  const w = (y) => Math.max(2.2, 62.5 * Math.exp(-y / 104)), inner = (y) => 37.5 - 16.5 * Math.min(1, y / 57.6);
  const face = (a, b, c, d, n, uv) => G.quad(K.L(...a), K.L(...b), K.L(...c), K.L(...d), K.N(...n), uv, t, t);
  // a tapered square shell from y0 to y1, as four lattice faces (and a second, inner shell for density)
  const shell = (y0, y1, n, half) => {
    for (let k = 0; k < n; k++) {
      const ya = y0 + ((y1 - y0) * k) / n, yb = y0 + ((y1 - y0) * (k + 1)) / n;
      for (const f of [1, 0.82]) {
        const ha = half(ya) * f, hb = half(yb) * f, sl = (ha - hb) / (yb - ya);
        for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const P = (h, y, s) => (sx ? [sx * h, y, s * h] : [s * h, y, sz * h]);
          face(P(ha, ya, -1), P(ha, ya, 1), P(hb, yb, 1), P(hb, yb, -1), [sx, sl, sz], [0, (2 * ha) / 4, ya / 4, yb / 4]);
        }
      }
    }
  };
  // the four legs, each a lattice box between inner(y) and w(y), up to the first platform
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let k = 0; k < 6; k++) {
    const ya = (57.6 * k) / 6, yb = (57.6 * (k + 1)) / 6, oa = w(ya), ob = w(yb), ia = inner(ya), ib = inner(yb);
    face([sx * ia, ya, sz * oa], [sx * oa, ya, sz * oa], [sx * ob, yb, sz * ob], [sx * ib, yb, sz * ob], [0, 0.3, sz], [ia / 4, oa / 4, ya / 4, yb / 4]);
    face([sx * oa, ya, sz * ia], [sx * oa, ya, sz * oa], [sx * ob, yb, sz * ob], [sx * ob, yb, sz * ib], [sx, 0.3, 0], [ia / 4, oa / 4, ya / 4, yb / 4]);
    face([sx * ia, ya, sz * ia], [sx * ia, ya, sz * oa], [sx * ib, yb, sz * ob], [sx * ib, yb, sz * ib], [-sx, 0, 0], [ia / 4, oa / 4, ya / 4, yb / 4]);
    face([sx * ia, ya, sz * ia], [sx * oa, ya, sz * ia], [sx * ob, yb, sz * ib], [sx * ib, yb, sz * ib], [0, 0, -sz], [ia / 4, oa / 4, ya / 4, yb / 4]);
  }
  // the decorative arches between the legs
  for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = 0; k < 16; k++) {
    const a = -1 + (2 * k) / 16, b = -1 + (2 * (k + 1)) / 16, arc = (u) => 39 - 25 * u * u, ya = arc(a), yb = arc(b), da = w(ya), db = w(yb);
    const P = (u, y, d) => (sx ? [sx * d, y, u * 30] : [u * 30, y, sz * d]);
    face(P(a, ya, da), P(b, yb, db), P(b, yb + 3, db), P(a, ya + 3, da), [sx, 0, sz], [a * 7.5, b * 7.5, 0, 0.75]);
  }
  K.box("lattice", -36.5, 36.5, 57.6, 64.5, -36.5, 36.5, t);   // first platform
  shell(64.5, 115.7, 6, w);
  K.box("lattice", -21.5, 21.5, 115.7, 120, -21.5, 21.5, t);   // second platform
  shell(120, 276, 14, (y) => w(y) * (1 + 0.5 * Math.max(0, (y - 200) / 76)));
  K.box("stone", -8, 8, 276, 281, -8, 8, [0.45, 0.38, 0.3]); // the top platform and its cabin
  shell(281, 300, 3, (y) => 5 - (y - 281) * 0.15);
  K.box("zinc", -0.5, 0.5, 300, 330, -0.5, 0.5, [0.6, 0.6, 0.62]); // antennas
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { // the feet stop the car, the space between them does not
    const c = [K.L(sx * 37.5, 0, sz * 37.5), K.L(sx * 62.5, 0, sz * 37.5), K.L(sx * 62.5, 0, sz * 62.5), K.L(sx * 37.5, 0, sz * 62.5)];
    for (let i = 0; i < 4; i++) W.colliders.addSeg(c[i][0], c[i][2], c[(i + 1) % 4][0], c[(i + 1) % 4][2], "b");
  }
}

export const HAND_MADE = [
  { test: /^arc de triomphe$/i, build: buildArc }, // src/arc-etoile.js,
  { test: /^tour eiffel$/i, build: eiffel },
  { test: /carrousel/i, build: () => {} }, // src/carrousel.js
  { test: /op\p{M}?.{0,1}ra garnier/iu, build: (F, geo, W) => buildGarnier(geo, W) },
  { test: /saint-pierre de montm/i, build: (F, geo, W, parts) => buildSaintPierre(geo, W, parts) },
  { test: /^grand palais$/i, build: () => {} }, // src/grand-palais.js
  { test: /tre (marigny|du rond-point)$/i, build: () => {} }, // src/ce-theatres.js
  { test: /maison du danemark/i, build: () => {} }, // src/champs-north.js
  { test: /^caisse des d/i, build: () => {} }, // src/orsay.js
  { test: /pavillon ledoyen/i, build: () => {} }, // src/ce-pavilions.js
  { test: /palais bourbon/i, build: () => {}, addon: true, drop: bourbonPart }, // front in src/concorde-river.js
  { test: /glise de la madeleine/i, build: (F, geo, W, parts) => buildMadeleine(geo, W, parts), addon: true, drop: madeleineDrop }, // src/madeleine.js
  { test: /sacr/i, build: (F, geo, W, parts) => buildSacreCoeur(geo, W, parts) },
];
