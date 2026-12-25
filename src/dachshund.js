// The grey dachshund of 19 Rue Saint-Roch: it sits or stands by the door, looks about, wags its tail when somebody comes near, and trots to the doorway
// when a car gets close. Never an obstacle, never hurt. Local frame: it looks along -z, feet at y = 0. Lengths in metres.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const GREY = [0.17, 0.172, 0.18], DARK = [0.085, 0.086, 0.092], PALE = [0.3, 0.29, 0.28], NOSE = [0.012, 0.012, 0.013], SHOULDER = [0, 0.165, -0.15];
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), ease = (k) => k * k * (3 - 2 * k);
// a smooth skin over rings [z, y, half width, half height]; colour by how far up the ring
function skin(rings, n, col) {
  const p = [], c = [], idx = []; const R = [[rings[0][0], rings[0][1], 0.0005, 0.0005], ...rings, [rings.at(-1)[0], rings.at(-1)[1], 0.0005, 0.0005]];
  R.forEach(([z, y, w, h], i) => { for (let j = 0; j <= n; j++) { const a = (j / n) * 2 * Math.PI, s = Math.sin(a); p.push(Math.cos(a) * w, y + s * h, z); c.push(...col(s, i / (R.length - 1))); if (i && j < n) { const q = i * (n + 1) + j, o = q - n - 1; idx.push(o, q, o + 1, o + 1, q, q + 1); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeVertexNormals(); // the seam: same normals on both edges
  const N = g.attributes.normal; for (let i = 0; i < R.length; i++) { const a = i * (n + 1), b = a + n, v = new THREE.Vector3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } return g;
}
const ball = (r, sx, sy, sz, x, y, z, c, n = 10) => { const g = new THREE.SphereGeometry(r, n, Math.max(6, n - 2)).scale(sx, sy, sz).translate(x, y, z); g.deleteAttribute("uv"); const k = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < k.length; i += 3) k.set(c, i); g.setAttribute("color", new THREE.BufferAttribute(k, 3)); return g; };
const coat = (s, t) => (s > 0.35 ? mix(GREY, DARK, (s - 0.35) * 0.9) : s < -0.5 ? mix(GREY, PALE, (-0.5 - s) * 1.6) : GREY);

export function createDachshund(scene, W, hi = true) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }), mats = [mat]; if (!W.dachshund) return { mats, update() {} };
  const mesh = (...g) => { const m = new THREE.Mesh(mergeGeometries(g), mat); m.castShadow = hi; m.receiveShadow = true; return m; }, group = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const root = new THREE.Group(); root.visible = false; scene.add(root); const torso = group(root, ...SHOULDER);
  // the long body: deep chest in front, tucked belly, round rump. Seen from the shoulder joint
  torso.add(mesh(skin([[-0.075, 0.03, 0.03, 0.035], [-0.06, 0.018, 0.056, 0.066], [-0.02, 0.004, 0.07, 0.083], [0.05, 0.002, 0.071, 0.082], [0.13, 0.01, 0.065, 0.07], [0.21, 0.017, 0.061, 0.062], [0.285, 0.016, 0.065, 0.066], [0.335, 0.012, 0.058, 0.062], [0.365, 0.014, 0.035, 0.042]], 16, coat),
    ...[-1, 1].flatMap((s) => [ball(0.05, 0.55, 1.15, 0.9, s * 0.05, -0.02, 0.0, GREY), ball(0.056, 0.55, 1.05, 1.05, s * 0.045, -0.012, 0.3, GREY)])));
  const neck = group(torso, 0, 0.055, -0.05); neck.add(mesh(skin([[0.05, -0.035, 0.05, 0.05], [0.01, 0.0, 0.046, 0.052], [-0.03, 0.045, 0.039, 0.046], [-0.058, 0.082, 0.036, 0.042]], 12, coat), skin([[-0.021, 0.03, 0.0435, 0.05], [-0.036, 0.048, 0.042, 0.048]], 14, () => [0.22, 0.045, 0.02]), ball(0.009, 1, 1, 0.5, 0, -0.008, -0.055, [0.55, 0.42, 0.14], 7)));
  // long narrow head, hanging ears, dark eyes
  const head = group(neck, 0, 0.092, -0.06); head.add(mesh(skin([[0.045, 0.004, 0.026, 0.03], [0.02, 0.012, 0.043, 0.041], [-0.015, 0.013, 0.045, 0.041], [-0.05, 0.002, 0.034, 0.031], [-0.09, -0.009, 0.0235, 0.022], [-0.135, -0.015, 0.0185, 0.0175], [-0.16, -0.016, 0.0145, 0.0135]], 14, (s, t) => (t > 0.55 && s < 0.2 ? mix(GREY, PALE, 0.75) : coat(s, t))), ball(0.0115, 1.15, 0.85, 0.8, 0, -0.006, -0.164, NOSE), ...[-1, 1].flatMap((s) => [ball(0.0085, 0.8, 1, 1, s * 0.03, 0.022, -0.044, NOSE, 9), ball(0.0022, 1, 1, 1, s * 0.0355, 0.0265, -0.0485, [0.8, 0.8, 0.8], 5), ball(0.012, 0.8, 0.5, 1, s * 0.027, 0.034, -0.044, PALE, 7)]), ball(0.011, 1.3, 0.18, 3.2, 0, -0.0275, -0.118, [0.03, 0.025, 0.026], 8)));
  const ears = [-1, 1].map((s) => { const e = group(head, s * 0.037, 0.03, 0.008); const g = skin([[0, 0, 0.006, 0.014], [-0.03, 0, 0.0075, 0.027], [-0.065, 0, 0.007, 0.034], [-0.095, 0, 0.006, 0.028], [-0.112, 0, 0.004, 0.013]], 10, () => DARK); g.rotateX(-Math.PI / 2); e.add(mesh(g)); return e; });
  // short legs with big paws
  const leg = (parent, x, y, z, L, r, thigh) => { const g = group(parent, x, y, z), k = skin([[0, 0, r * 1.15, r * 1.25], [-L * 0.35, 0, r * 1.05, r * 1.1], [-L * 0.75, 0, r * 0.75, r * 0.8], [-L, 0, r * 0.78, r * 0.85]], 9, () => GREY); k.rotateX(-Math.PI / 2); g.add(mesh(k, ball(0.021, 0.95, 0.62, 1.35, 0, -L - 0.002, -0.008, PALE, 9), ...[-1, 0, 1].map((t) => ball(0.0045, 1, 0.8, 1, t * 0.011, -L - 0.006, -0.034, NOSE, 5)))); void thigh; return g; };
  const front = [-1, 1].map((s) => leg(root, s * 0.046, 0.12, SHOULDER[2] - 0.005, 0.105, 0.019)), back = [-1, 1].map((s) => leg(torso, s * 0.046, -0.045, 0.305, 0.105, 0.021));
  const tail = [group(torso, 0, 0.032, 0.35)]; for (let i = 1; i < 5; i++) tail.push(group(tail[i - 1], 0, 0, 0.052)); tail.forEach((t, i) => { const r = 0.0145 - i * 0.0026; t.add(mesh(skin([[-0.004, 0, r, r], [0.028, 0, r * 0.92, r * 0.92], [0.057, 0, r * 0.8, r * 0.8]], 8, () => (i > 2 ? DARK : GREY)))); });

  const { home, door } = W.dachshund, at = { x: home[0], z: home[1], y: home[2], a: home[3] }, S = { sit: 1, t: 0, ph: 0, wag: 0, look: 0, tilt: 0, goalLook: 0, next: 3, want: 1, away: false, calm: 0 }; let last = null, seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  function update(dt, car, eye) {
    const near = Math.hypot(eye.x - at.x, eye.z - at.z) < 75; root.visible = near; if (!near) return; dt = Math.min(dt, 0.05); S.t += dt;
    // Is a car coming? The one the player drives: within seven metres and moving, or simply on the pavement beside it.
    const d = Math.hypot(car.x - home[0], car.z - home[1]), v = Math.abs(car.v), danger = d < 3.6 || (d < 9 && v > 4) || (d < 16 && v > 11); if (danger) { S.away = true; S.calm = 0; } else if (S.away && (S.calm += dt) > 4) S.away = false;
    const g = S.away ? door : home, dx = g[0] - at.x, dz = g[1] - at.z, L = Math.hypot(dx, dz), go = L > 0.03, sp = S.away ? 1.9 : 0.7; let turn;
    if (go) { const s = Math.min(L, sp * dt * (S.sit > 0.3 ? 0 : 1)); at.x += (dx / L) * s; at.z += (dz / L) * s; at.y += (g[2] - at.y) * Math.min(1, dt * 8); turn = Math.atan2(-dx, -dz); S.ph += dt * (S.away ? 17 : 9); S.want = 0; } else { turn = g[3]; at.y = g[2]; if ((S.next -= dt) < 0 && !S.away) { S.want = rnd() < 0.62 ? 1 : 0; S.next = 7 + rnd() * 12; } if (S.away) S.want = 0; }
    let da = ((turn - at.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; at.a += da * Math.min(1, dt * (go ? 9 : 4)); S.sit += (S.want - S.sit) * Math.min(1, dt * (S.away ? 14 : 3.2));
    // the head follows whoever is close, else looks up and down the street
    if (!last || S.t > last) { last = S.t + 1.6 + rnd() * 3.5; S.goalLook = (rnd() - 0.5) * 1.7; S.tilt = rnd() < 0.25 ? (rnd() - 0.5) * 0.5 : 0; } const seen = d < 14 ? Math.max(-1.15, Math.min(1.15, ((Math.atan2(-(car.x - at.x), -(car.z - at.z)) - at.a + Math.PI * 5) % (Math.PI * 2)) - Math.PI)) : S.goalLook; S.look += (seen - S.look) * Math.min(1, dt * 3.5); const friendly = d < 10 && v < 3 ? 1 : 0.18; S.wag += ((go ? 0.5 : friendly) - S.wag) * Math.min(1, dt * 2);
    const s = ease(S.sit), step = go && S.sit < 0.3 ? 1 : 0, breath = Math.sin(S.t * 2.1) * 0.0022;
    root.position.set(at.x, at.y + step * 0.006 * Math.abs(Math.sin(S.ph)), at.z); root.rotation.y = at.a; torso.position.y = SHOULDER[1] + breath + s * 0.012; torso.rotation.x = s * 0.36 + step * 0.03 * Math.sin(S.ph * 2);
    neck.rotation.set(-s * 0.3 + Math.sin(S.t * 0.7) * 0.03 + step * 0.12, S.look * 0.4, 0); head.rotation.set(-0.06 + Math.sin(S.t * 0.45) * 0.05, S.look * 0.6, S.tilt * (1 - step)); ears.forEach((e, i) => { const q = i ? 1 : -1; e.rotation.set(0.12 + step * 0.22 * Math.sin(S.ph * 2), q * -0.15, q * (0.16 + step * 0.16 * Math.abs(Math.sin(S.ph)))); });
    front.forEach((l, i) => { l.rotation.x = step * 0.62 * Math.sin(S.ph + i * Math.PI); }); back.forEach((l, i) => { l.rotation.x = -s * 0.36 + s * 1.25 + step * 0.62 * Math.sin(S.ph + (1 - i) * Math.PI); l.position.set((i ? 1 : -1) * (0.046 + s * 0.012), -0.045 + s * 0.012, 0.305 - s * 0.02); });
    const w = Math.sin(S.t * 13) * S.wag * 0.4; tail.forEach((t, i) => { t.rotation.set(i ? -0.16 + s * 0.05 : 0.25 - s * 0.62, w * (i ? 0.45 : 0.7) + Math.sin(S.t * 0.9 + i) * 0.03, 0); });
  }
  return { mats, update, root, state: S, at };
}
