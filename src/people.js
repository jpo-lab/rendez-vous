// The people of the morning: bodies with bending knees and elbows, dressed in many ways, some with a dog, a bag or a bicycle.
// Only drawing is here; where they go and how they get out of the way is in src/life.js. Everything is drawn as instances: one mesh per body part.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const rnd = Math.random, pick = (a) => a[Math.floor(rnd() * a.length)], PI = Math.PI;
// lengths of a person of 1.75 m, in metres
const THIGH = 0.43, SHIN = 0.42, SOLE = 0.07, UPPER = 0.29, FORE = 0.25, HIP = 0.09, SHOULDER = 0.185, TRUNK = 0.56;
const JACKETS = [0x2a3140, 0x3b3f45, 0x5b5348, 0x1f2224, 0x6d6a62, 0x4a3a2c, 0x7a6a52, 0x283a52, 0x5a2f2c, 0x8a7a5c, 0x39463a], SHIRTS = [0xd8d6cf, 0xb9c6d6, 0x8fa3ba, 0xc9b79a, 0x7c2f33, 0x2f3b55, 0xe3dfd4, 0x55604f, 0xa9674a];
const TROUSERS = [0x23262b, 0x2f3540, 0x3e3a35, 0x1b1c1e, 0x4b4f55, 0x2d3d5c, 0x374a6b, 0x8a7d66], DRESSES = [0x2a2c33, 0x5a2432, 0x31475f, 0x6d6b52, 0x8c4a3a, 0xb9a98c, 0x3b5a4c];
const SPORT = [0xc9d13a, 0xd8572f, 0x2f7fb8, 0xb8bcc2, 0x23262b], SHOES = [0x17161a, 0x2b211a, 0x5a4634, 0x3b3b40], TRAINERS = [0xd9d9d6, 0xc7cdd4, 0x2b2d33];
const SKIN = [0xe0b89a, 0xc99a78, 0x9b6a4b, 0x6b4630, 0xf0caa8, 0xd2a684], HAIR = [0x1c1612, 0x2e2118, 0x4a3524, 0x6b4a2e, 0x141414, 0x9a7a4c], GREY = [0x8a8580, 0xb5b1aa];
const DOGS = [0x5a4632, 0x2a2420, 0xb59a74, 0xcfc6b6, 0x7a5a3c], BAGS = [0x3a2a1e, 0x1d1d20, 0x6b4a30, 0x7a2f2a, 0x51604a], BIKES = [0x5f7f46, 0x24272c, 0x5a7f9c, 0x8a2f2b, 0xcfcbc0];

// how somebody looks: kind is "man", "woman", "old", "jogger" or "rider"
export function look(kind = pick(["man", "man", "man", "woman", "woman", "woman", "old"])) {
  const woman = kind === "woman" || (kind !== "man" && rnd() < 0.5), skin = pick(SKIN), sport = kind === "jogger", cold = !sport && rnd() < 0.62, top = sport ? pick(SPORT) : cold ? pick(JACKETS) : pick(SHIRTS);
  const dress = woman && !sport && kind !== "rider" && rnd() < 0.34, long = cold && !dress && kind !== "rider" && rnd() < 0.34, bare = sport || (dress && rnd() < 0.7), hair = kind === "old" ? pick(GREY) : pick(HAIR);
  const gown = dress ? pick(DRESSES) : 0, body = gown && !cold && rnd() < 0.8 ? gown : top;
  return { woman, skin, top: body, sleeve: cold ? top : skin, legs: sport && rnd() < 0.4 ? 0x1b1c1e : bare ? skin : pick(TROUSERS), shorts: sport ? pick([0x1b1c1e, 0x23304a, 0x3a3d42]) : 0, shoe: pick(sport ? TRAINERS : SHOES), hair, long: woman && rnd() < 0.62, hat: !woman && !sport && rnd() < (kind === "old" ? 0.6 : 0.13) ? pick(JACKETS) : 0,
    skirt: gown ? gown : long ? top : 0, skirtL: dress ? 0.5 + rnd() * 0.12 : 0.56, bag: sport || kind === "rider" ? 0 : rnd() < 0.42 ? pick(BAGS) : 0, pack: !sport && rnd() < 0.2 ? pick(BAGS) : 0, k: (woman ? 0.93 : 1) * (0.95 + rnd() * 0.1), broad: woman ? 0.86 : kind === "old" ? 0.96 : 1 + rnd() * 0.08 };
}
export const dogLook = () => ({ col: pick(DOGS), k: 0.55 + rnd() * 0.55 });
export const bikeLook = () => pick(BIKES);

const lathe = (pts, n, z) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n).scale(1, 1, z);
const limb = (r0, r1, L) => { const g = new THREE.CapsuleGeometry(1, 1, 3, 7), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const up = p.getY(i) > 0, r = up ? r0 : r1; p.setXYZ(i, p.getX(i) * r, up ? (p.getY(i) - 0.5) * r0 : -L + (p.getY(i) + 0.5) * r1, p.getZ(i) * r); } g.computeVertexNormals(); return g; }; // hangs from its upper joint
const rod = (a, b, r, n = 5) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); };
const ball = (r, sx, sy, sz, x, y, z, n = 8) => new THREE.SphereGeometry(r, n, Math.max(5, n - 2)).scale(sx, sy, sz).translate(x, y, z);

export function createPeople(scene, mat, max, hi) {
  const all = [], part = (geo, n, cast) => { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.castShadow = cast && hi; m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, new THREE.Color()); m.instanceColor.setUsage(THREE.DynamicDrawUsage); scene.add(m); all.push(m); return m; };
  const F = max + 10; // figures drawn at most
  const trunk = [[0.146, 0.01], [0.156, 0.02], [0.147, 0.12], [0.135, 0.2], [0.155, 0.34], [0.178, 0.44], [0.168, 0.5], [0.1, 0.555], [0.052, 0.58], [0.05, 0.64]], her = [[0.156, 0.01], [0.166, 0.02], [0.14, 0.13], [0.115, 0.22], [0.142, 0.35], [0.16, 0.42], [0.155, 0.49], [0.09, 0.545], [0.045, 0.57], [0.044, 0.64]];
  const M = {
    hips: part(lathe([[0.02, -0.075], [0.11, -0.065], [0.15, -0.02], [0.151, 0.05], [0.14, 0.08]], 12, 0.64), F, true),
    him: part(lathe(trunk, 12, 0.56).scale(1.1, 1, 1), F, true), her: part(lathe(her, 12, 0.66), F, true), head: part(mergeGeometries([ball(0.1, 0.9, 1.14, 1, 0, 0, 0, 12), ball(0.018, 1, 1.2, 1.3, 0, -0.012, -0.1, 5), ball(0.016, 0.7, 1.1, 0.8, -0.092, -0.005, 0.005, 5), ball(0.016, 0.7, 1.1, 0.8, 0.092, -0.005, 0.005, 5)]), F, true), eyes: part(mergeGeometries([ball(0.013, 1.15, 0.6, 0.6, -0.036, 0.016, -0.091, 5), ball(0.013, 1.15, 0.6, 0.6, 0.036, 0.016, -0.091, 5), new THREE.BoxGeometry(0.045, 0.007, 0.01).translate(0, -0.058, -0.089)]), F, false),
    cap: part(new THREE.SphereGeometry(0.108, 11, 7, 0, PI * 2, 0, PI * 0.53).scale(0.93, 1.12, 1.02).rotateX(0.62).translate(0, 0.016, 0.012), F, false), mane: part(mergeGeometries([ball(0.115, 0.95, 1.05, 0.72, 0, 0, 0.05, 10), ball(0.1, 0.95, 1.3, 0.5, 0, -0.13, 0.075, 9)]), F, false), hat: part(mergeGeometries([ball(0.122, 1, 0.5, 1.12, 0, 0.075, -0.012, 10), new THREE.CylinderGeometry(0.075, 0.075, 0.012, 9).translate(0, 0.045, -0.105)]), F, false),
    thigh: part(limb(0.082, 0.058, THIGH), F * 2, true), shin: part(limb(0.057, 0.04, SHIN), F * 2, true), shoe: part(new THREE.CapsuleGeometry(0.045, 0.16, 3, 7).rotateX(PI / 2).scale(1, 0.85, 1).translate(0, -0.03, -0.06), F * 2, false),
    upper: part(limb(0.055, 0.042, UPPER), F * 2, true), fore: part(limb(0.041, 0.031, FORE), F * 2, true), hand: part(ball(0.04, 0.6, 1.25, 1, 0, -0.045, 0, 6), F * 2, false), skirt: part(new THREE.CylinderGeometry(0.155, 0.235, 1, 12, 1, true).scale(1, 1, 0.78).translate(0, -0.5, 0), F, true),
    pack: part(new THREE.BoxGeometry(0.27, 0.38, 0.14), F, false), bag: part(mergeGeometries([new THREE.BoxGeometry(0.1, 0.24, 0.34).translate(0, -0.3, 0), rod([0, -0.18, -0.1], [0, -0.03, 0], 0.008), rod([0, -0.18, 0.1], [0, -0.03, 0], 0.008)].map((g) => g.index ? g.toNonIndexed() : g)), F, false),
    dog: part(mergeGeometries([ball(0.13, 0.8, 0.9, 2.1, 0, 0.36, 0, 9), ball(0.085, 0.95, 1, 1.15, 0, 0.55, -0.3, 8), ball(0.045, 0.9, 0.8, 1.7, 0, 0.525, -0.4, 6), ball(0.08, 0.8, 1.5, 0.8, 0, 0.45, -0.23, 7), ball(0.03, 0.6, 1.7, 1, 0.06, 0.6, -0.27, 5), ball(0.03, 0.6, 1.7, 1, -0.06, 0.6, -0.27, 5), rod([0, 0.42, 0.24], [0, 0.58, 0.4], 0.016)].map((g) => g.index ? g.toNonIndexed() : g)), 8, true),
    paw: part(limb(0.038, 0.024, 0.31), 32, false), leash: part(new THREE.CylinderGeometry(0.006, 0.006, 1, 4).translate(0, 0.5, 0), 8, false),
  };
  const tube = [[[0, 0.3, 0.02], [0, 0.82, 0.13]], [[0, 0.3, 0.02], [0, 0.72, -0.4]], [[0, 0.76, 0.12], [0, 0.8, -0.38]], [[0, 0.3, 0.02], [0.04, 0.34, 0.5]], [[0, 0.3, 0.02], [-0.04, 0.34, 0.5]], [[0, 0.76, 0.12], [0, 0.34, 0.5]], [[0, 0.86, -0.37], [0, 0.34, -0.56]], [[0, 0.86, -0.37], [0, 1.0, -0.36]], [[0.27, 1.02, -0.3], [0, 1.0, -0.38]], [[-0.27, 1.02, -0.3], [0, 1.0, -0.38]]];
  M.bike = part(mergeGeometries(tube.map(([a, b]) => rod(a, b, 0.017)).concat([new THREE.BoxGeometry(0.14, 0.05, 0.26).translate(0, 0.86, 0.15), new THREE.BoxGeometry(0.28, 0.17, 0.2).translate(0, 0.84, -0.56)]).map((g) => g.toNonIndexed())), 8, true);
  M.wheel = part(mergeGeometries([new THREE.TorusGeometry(0.325, 0.018, 5, 22), ...Array.from({ length: 8 }, (_, i) => new THREE.CylinderGeometry(0.003, 0.003, 0.64, 3).rotateZ((i * PI) / 8))].map((g) => g.toNonIndexed())).rotateY(PI / 2), 16, true);

  const D = new THREE.Object3D(), C = new THREE.Color(), U = new THREE.Vector3(), V = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  let X = 0, Z = 0, G = 0, s = 0, c = 1, yaw = 0; // where the figure drawn now stands, and which way it looks (forward is -z)
  const put = (m, col, lx, ly, lz, rx, rz, kx, ky, kz) => { if (m.count >= m.instanceMatrix.count) return; D.position.set(X + lx * c + lz * s, G + ly, Z - lx * s + lz * c); D.rotation.set(rx, yaw, rz, "YXZ"); D.scale.set(kx, ky, kz); D.updateMatrix(); m.setMatrixAt(m.count, D.matrix); m.setColorAt(m.count++, C.setHex(col)); };
  const place = (x, y, z, a) => { X = x; G = y; Z = z; yaw = a; s = Math.sin(a); c = Math.cos(a); };
  const world = (lx, ly, lz) => [X + lx * c + lz * s, G + ly, Z - lx * s + lz * c];

  function leg(L, sd, hy, hz, a, knee, foot) { // a: thigh forward, knee: how far the shin folds back
    const k = L.k, b = a - knee, x = sd * HIP * k, y1 = hy - THIGH * k * Math.cos(a), z1 = hz - THIGH * k * Math.sin(a), y2 = y1 - SHIN * k * Math.cos(b), z2 = z1 - SHIN * k * Math.sin(b);
    put(M.thigh, L.shorts || L.legs, x, hy, hz, a, 0, k, k, k); put(M.shin, L.legs, x, y1, z1, b, 0, k, k, k); put(M.shoe, L.shoe, x, y2, z2, foot ?? b * 0.7, 0, k, k, k);
  }
  function arm(L, sd, sy, sz, a, bend, out = 0) { // bend folds the forearm forwards
    const k = L.k, x = sd * SHOULDER * k * L.broad, b = a + bend, dx = Math.sin(out) * sd, y1 = sy - UPPER * k * Math.cos(a), z1 = sz - UPPER * k * Math.sin(a), x1 = x + dx * UPPER * k, y2 = y1 - FORE * k * Math.cos(b), z2 = z1 - FORE * k * Math.sin(b);
    put(M.upper, L.top, x, sy, sz, a, out * sd, k, k, k); put(M.fore, L.sleeve, x1, y1, z1, b, 0, k, k, k); put(M.hand, L.skin, x1, y2, z2, b, 0, k, k, k); return [x1, y2, z2];
  }
  function trunkAndHead(L, hy, hz, lean, nod = 0, turn = 0) { // returns the height and the place of the shoulders
    const k = L.k, sy = hy + 0.49 * k * Math.cos(lean), sz = hz - 0.49 * k * Math.sin(lean), y = hy + (TRUNK + 0.172) * k * Math.cos(lean), z = hz - (TRUNK + 0.17) * k * Math.sin(lean), a = yaw;
    put(M.hips, L.shorts || L.legs, 0, hy, hz, -lean * 0.5, 0, k * (L.woman ? 1.06 : 1.08 * L.broad), k, k * 1.02); put(L.woman ? M.her : M.him, L.top, 0, hy, hz, -lean, 0, k * L.broad, k, k); if (L.pack) put(M.pack, L.pack, 0, hy + 0.32 * k, hz + 0.17 * k, -lean, 0, k, k, k);
    yaw += turn; put(M.head, L.skin, 0, y, z, -nod, 0, k, k, k); put(M.eyes, 0x2a1d18, 0, y, z, -nod, 0, k, k, k); put(M.cap, L.hair, 0, y, z, -nod, 0, k, k, k); if (L.long) put(M.mane, L.hair, 0, y, z, -nod, 0, k, k, k); if (L.hat) put(M.hat, L.hat, 0, y, z, -nod, 0, k, k, k); yaw = a; return [sy, sz];
  }
  // walking, running or standing. w: phase (a full turn is two steps), swing: how far the legs open, run: 0 walking to 1 running, still: 0 to 1, pose of the arms
  function walker(x, y, z, a, L, { ph, swing, run = 0, lean = 0.03, arms = "", hop = 0, turn = 0, nod = 0, smoke = 0 }) {
    const k = L.k, A = [0, PI].map((o) => { const t = ph + o, h = swing * Math.sin(t) + run * 0.12, back = Math.max(0, Math.cos(t)); return [h, 0.06 + (0.5 + run * 0.9) * back * Math.min(1, swing / 0.25) + run * 0.25]; });
    place(x, y + hop, z, a); const reach = Math.max(...A.map(([h, n]) => THIGH * Math.cos(h) + SHIN * Math.cos(h - n))), hy = (reach + SOLE + run * 0.05 * Math.abs(Math.cos(ph))) * k; // the lower foot always stands on the ground
    leg(L, -1, hy, 0, ...A[0]); leg(L, 1, hy, 0, ...A[1]); if (L.skirt) put(M.skirt, L.skirt, 0, hy + 0.06 * k, 0, -0.05 * Math.sin(ph), 0, k * (1 + swing * 0.2), L.skirtL * k, k * (1 + swing * 0.75));
    const [sy, sz] = trunkAndHead(L, hy, 0, lean, nod, turn), sw = Math.sin(ph) * swing; let hand = null;
    for (const sd of [-1, 1]) {
      const own = sd < 0 ? -sw : sw; let t = own * 0.85 - 0.04, e = 0.22 + run * 1.35 + Math.max(0, own) * 0.4, o = 0.07;
      if (arms === "up") { t = 2.5; e = 0.3; o = 0.5; } else if (arms === "phone" && sd > 0) { t = 0.75; e = 1.95; o = 0.25; } else if (arms === "read" && sd > 0) { t = 0.45; e = 1.25; o = 0; } else if (arms === "talk") { t = 0.25 + 0.2 * Math.sin(ph * 0.9 + sd); e = 1 + 0.45 * Math.sin(ph * 1.3 + sd * 2); } else if (arms === "hips") { t = -0.25; e = 0.15; o = 0.35; }
      else if (arms === "smoke" && sd > 0) { t = 0.2 + 0.88 * smoke; e = 1 + 1.4 * smoke; o = 0.08 - 0.56 * smoke; } // smoke: 0 the cigarette held low, 1 at the mouth
      else if (arms === "sweep") { t = 0.75 - Math.sin(ph) * 0.25 * sd; e = 0.35; } else if (L.bag && sd > 0) { t *= 0.35; e = 0.08; o = 0.12; } else if (arms === "leash" && sd < 0) { t = 0.35; e = 0.5; }
      const h = arm(L, sd, sy, sz, t, e, o); if (arms === (sd < 0 ? "leash" : "smoke")) hand = world(...h); if (L.bag && sd > 0 && arms !== "up" && arms !== "phone") put(M.bag, L.bag, h[0], h[1], h[2], t * 0.4, 0, 1, 1, 1);
    }
    return { hand, hy, sy };
  }
  function dog(x, y, z, a, Q, ph, moving, hand) {
    place(x, y, z, a); const k = Q.k, b = 0.012 * Math.sin(ph * 2) * moving; put(M.dog, Q.col, 0, b, 0, 0, 0, k, k, k);
    for (const [lx, lz, o] of [[-0.06, -0.2, 0], [0.06, -0.2, PI], [-0.06, 0.2, PI], [0.06, 0.2, 0]]) put(M.paw, Q.col, lx * k, 0.33 * k + b, lz * k, Math.sin(ph + o) * 0.5 * moving, 0, k, k, k);
    if (hand && M.leash.count < 8) { U.set(...world(0, 0.5 * k, -0.22 * k)); V.set(...hand); D.position.copy(U); V.sub(U); D.scale.set(1, V.length(), 1); D.quaternion.setFromUnitVectors(Y, V.normalize()); D.updateMatrix(); M.leash.setMatrixAt(M.leash.count, D.matrix); M.leash.setColorAt(M.leash.count++, C.setHex(0x2a2320)); D.quaternion.identity(); }
  }
  const fold = (dy, dz, A, B) => { const d = Math.min(A + B - 0.004, Math.hypot(dy, dz)), t = Math.atan2(-dz, -dy), q = Math.acos(Math.max(-1, Math.min(1, (A * A + d * d - B * B) / (2 * A * d)))), n = PI - Math.acos(Math.max(-1, Math.min(1, (A * A + B * B - d * d) / (2 * A * B)))); return [t, q, n]; }; // two bones reaching a point
  function rider(x, y, z, a, L, col, turned, tilt) { // turned: metres ridden
    place(x, y, z, a); put(M.bike, col, 0, 0, 0, 0, tilt, 1, 1, 1); for (const wz of [-0.56, 0.5]) put(M.wheel, 0x1d1d1f, 0, 0.34, wz, -turned / 0.34, 0, 1, 1, 1);
    const k = L.k, hy = 0.93, hz = 0.13, ped = turned / 0.34 / 2.6;
    for (const sd of [-1, 1]) { const q = ped + (sd > 0 ? PI : 0), py = 0.3 + 0.17 * Math.cos(q) + 0.09, pz = 0.02 - 0.17 * Math.sin(q), [t, o, n] = fold(py - hy, pz - hz, THIGH * k, SHIN * k); leg(L, sd, hy, hz, t + o, n, 0.05); }
    const [sy, sz] = trunkAndHead(L, hy, hz, 0.42, -0.1); for (const sd of [-1, 1]) { const [t, o, n] = fold(1.05 - sy, -0.29 - sz, UPPER * k, FORE * k); arm(L, sd, sy, sz, t - o, n, 0.1); }
  }
  return { all, walker, dog, rider, begin() { for (const m of all) m.count = 0; }, end() { for (const m of all) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } } };
}
// how fast the phase must turn for the feet not to slide: two steps of 2 L sin(swing) a turn
export const cadence = (speed, swing, k) => (speed * PI) / (2 * (THIGH + SHIN) * k * Math.sin(swing));
