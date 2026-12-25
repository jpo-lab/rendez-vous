// How the car rides and holds the road. Each wheel feels the ground on its own and rolls up or down a kerb over the length a tyre
// needs; the body follows on soft springs, so it heaves, pitches and rolls, over kerbs as under braking and in corners. The tyres hold
// up to a limit and slide beyond it. The physics takes from here how well they hold (`grip`), how much of the car stands on a pavement
// (`pave`) and how hard a kerb pushes back (`push`). No drawing and no sound here.

// [ahead of the middle of the car, to its right, rear wheel]
export const WHEELS = [[1.71, -0.76, 0], [1.71, 0.76, 0], [-1.25, -0.7525, 1], [-1.25, 0.7525, 1]];
const BASE = 2.96, TRACK = 1.51; // metres between the axles, and between left and right wheels
const LEAD = 0.2, ROLL = 0.28;   // a 33 cm wheel meets a 15 cm kerb about 28 cm before it stands on it
const G = 9.81;
// Tyres: the most they hold (m/s²: about 1.5 g, twice a real saloon, so that the keyboard stays easy and 8:39 within reach), the slip angle at which they
// hold best, and the slip from which they squeal and leave rubber (used by src/skid.js and src/audio.js alike).
const HOLD = 1.5 * G, BEST = 0.13; export const SLIDE = 0.09;
// How far the body pitches and rolls (radians): so much for each m/s² in ordinary driving, less and less towards the most it can do. A soft car
// already leans in an easy bend (about 2.5° at half a g) and does not fall over in a hard one (about 5.5° at the limit).
const soft = (a, each, most) => most * Math.tanh((a * each) / most), DIVE = [0.0066, 0.062], LEAN = [0.0098, 0.115];
// The outside view: size of a tyre, the lowest points of the body [ahead, to the right, up], how near it may come to the road, how far a wheel may rise into its wing, and
// the height about which the body leans and dives (round the axles: turning about the road would push the wings sideways through the tyres).
const RADIUS = 0.328, UNDER = [[2.28, 0.7, 0.325], [2.08, 0.84, 0.32], [1.25, 0.87, 0.215], [0.6, 0.88, 0.215], [0, 0.88, 0.215], [-0.5, 0.88, 0.215], [-0.86, 0.88, 0.215], [-1.7, 0.87, 0.285], [-2.12, 0.86, 0.32], [-2.52, 0.8, 0.37]].flatMap(([a, r, h]) => [[a, r, h], [a, -r, h]]).concat([[-2.51, -0.42, 0.24], [-1.96, -0.45, 0.255], [-1.96, 0.06, 0.255]]);
const NEAR = 0.05, TUCK = 0.09, AXIS = 0.42;
const wrap = (d) => { while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
// springs of a big soft saloon: [stiffness in rad/s, damping, fastest movement the dampers pass on]
// About 1.15 swings a second and little damping: after a kerb, a dip or a bend the body rocks once or twice before it settles (23 December: it felt stiff).
const HEAVE = [7.2, 0.3, 1.4], PITCH = [7.6, 0.32, 0.8], TILT = [7.6, 0.36, 1.3];
const FLOAT = 0.6, FLING = 3.5; // share of the road's own rises and dips that the body floats over, and the strongest it may be thrown (m/s²)

const h2 = (i, j) => { const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return x - Math.floor(x); };
const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - w) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * w - 0.5; };
// slabs, tree grates and access covers: a pavement is never as even as a street (metres)
// the long, shallow waves of a street: they make the body float at town speed and are smoothed out when fast, as on real springs
const waves = (x, z) => noise(x / 7 + 90, z / 7) * 0.052 + noise(x / 2.7, z / 2.7 + 70) * 0.007;
const uneven = (x, z) => noise(x / 1.9, z / 1.9) * 0.03 + noise(x / 0.7 + 50, z / 0.7) * 0.012;

// liftAt(x, z): height of the pavement above the roadway, 0 on the roadway
export function createRide(liftAt) {
  const up = [0, 0, 0, 0], on = [0, 0, 0, 0], off = [9, 9, 9, 9], rough = [0, 0, 0, 0]; // height of each wheel, what it is climbing to, metres since it last felt the pavement
  let x0 = 1e9, z0 = 1e9, dir = 1, H = 0, P = 0, T = 0, load = 1, knock = 0, y0 = 0, climb = 0;
  const S = { up, z: 0, pitch: 0, roll: 0, vz: 0, vp: 0, vr: 0, lift: 0, planeP: 0, planeT: 0, pave: 0, grip: 1, push: 0, ay: 0 };
  const targets = () => { const b = (k) => up[k] + rough[k]; return [(b(0) + b(1) + b(2) + b(3)) / 4, (b(0) + b(1) - b(2) - b(3)) / 2 / BASE, (b(1) + b(3) - b(0) - b(2)) / 2 / TRACK]; };
  const spring = (x, v, to, was, [w, d, most], dt, lean = 0) => w * w * (to + lean - x) + 2 * d * w * (Math.max(-most, Math.min(most, (to - was) / dt)) - v);
  // after every move of the car; under: in the tunnel, where there are no pavements
  S.step = (car, dt, under) => {
    S.dt = dt;
    const c = Math.cos(car.th), s = Math.sin(car.th), moved = Math.hypot(car.x - x0, car.z - z0), jump = moved > 1.5 + Math.abs(car.v) * dt * 2;
    if (Math.abs(car.v) > 0.05) dir = Math.sign(car.v);
    const lx = Math.sin(car.ph) * dir * LEAD, lz = -Math.cos(car.ph) * dir * LEAD; x0 = car.x; z0 = car.z;
    let climbed = 0, dropped = 0; S.pave = 0;
    WHEELS.forEach(([a, r], k) => {
      const x = car.x + s * a + c * r, z = car.z - c * a + s * r;
      if (jump) { on[k] = up[k] = under ? 0 : liftAt(x, z); off[k] = up[k] ? 0 : 9; }
      else if (moved > 0) {
        const l = under ? 0 : liftAt(x + lx, z + lz);
        if (l > 0) { on[k] = l; off[k] = 0; } else if ((off[k] += moved) > ROLL) on[k] = 0; // a tyre bridges the narrow gaps between two pavements
        const was = up[k], most = moved * (0.15 / ROLL); up[k] += Math.max(-most, Math.min(most, on[k] - was));
        if (up[k] > was) climbed += up[k] - was; else dropped += was - up[k];
        if (was < 0.02 && up[k] >= 0.02) knock = Math.max(knock, k < 2 ? 1 : 0.8); else if (was > 0.13 && up[k] <= 0.13) knock = Math.max(knock, k < 2 ? 0.7 : 0.55);
      }
      const share = Math.min(1, up[k] / 0.1); S.pave += share / 4; rough[k] = (share ? uneven(x, z) * share : 0) + (share < 1 ? waves(x, z) * (1 - share) : 0);
    });
    const [h, p, t] = targets();
    if (jump) { S.z = H = h; S.pitch = P = p; S.roll = T = t; S.vz = S.vp = S.vr = S.ay = 0; car.w = car.yaw = 0; car.bounced = false; load = 1; climbed = dropped = knock = climb = 0; y0 = car.y || 0; }
    const was = climb; climb += (((car.y || 0) - y0) / dt - climb) * Math.min(1, dt * 9); y0 = car.y || 0; S.vz -= FLOAT * Math.max(-FLING, Math.min(FLING, (climb - was) / dt)) * dt; // over a crest the body rises off its springs, in a dip it sinks into them
    const az = spring(S.z, S.vz, h, H, HEAVE, dt); S.vz += az * dt; S.z += S.vz * dt;
    S.vp += spring(S.pitch, S.vp, p, P, PITCH, dt, soft(car.acc || 0, ...DIVE)) * dt; S.pitch += S.vp * dt;
    S.vr += spring(S.roll, S.vr, t, T, TILT, dt, soft(S.ay, ...LEAN)) * dt; S.roll += S.vr * dt;
    H = h; P = p; T = t;
    S.lift = (up[0] + up[1] + up[2] + up[3]) / 4; S.planeP = (up[0] + up[1] - up[2] - up[3]) / 2 / BASE; S.planeT = (up[1] + up[3] - up[0] - up[2]) / 2 / TRACK;
    load += (Math.max(0.45, Math.min(1.1, 1 + az / G)) - load) * Math.min(1, dt * 25); // coming off a kerb the car is light for a moment
    S.grip = (1 - 0.28 * S.pave) * Math.min(1, load + 0.2); // the gentle floating on an ordinary street costs no grip
    S.push = moved > 1e-6 ? Math.min(1.3, ((climbed / moved) * G) / 8) : 0; // half the work of lifting the car; the springs take the rest
    if (climbed || dropped) car.v *= 1 - ((climbed * 0.007 + dropped * 0.0025) / 0.15) * Math.min(1, Math.abs(car.v) / 8); // the blow itself
  };
  // One step of steering. lock: how far the front wheels turn with the key held; long: what the engine or brakes ask of the tyres (m/s²);
  // locked: handbrake. The heading turns as the steering asks, up to what the tyres hold; the direction of travel follows it through the
  // slip between the two. Returns what the sliding costs in speed (m/s²).
  S.corner = (car, dt, lock, long, locked) => {
    const v = Math.abs(car.v), most = HOLD * S.grip, side = most * Math.sqrt(Math.max(0.55, 1 - (long / most) ** 2)); // braking hard leaves less for turning
    const limit = (side / Math.max(v, 0.5)) * (locked ? 2.2 : 1), full = (v / 2.9) * Math.tan(lock), r = (car.steer * Math.min(full, limit * 1.6)) / limit;
    const front = 1 - Math.max(-1, Math.min(1, (car.acc || 0) / G)) * 0.08; // the weight on the front wheels: braking tightens the line, the throttle opens it
    car.w = (car.w || 0) + (((limit * r) / (1 + r ** 4) ** 0.25) * front * Math.sign(car.v) - (car.w || 0)) * Math.min(1, dt * 34);
    car.th += car.w * dt;
    if (car.yaw) { car.th += car.yaw * dt; car.yaw *= Math.exp(-dt * 5); if (Math.abs(car.yaw) < 0.02) car.yaw = 0; } // turned by a blow (src/crash.js): over in a moment
    if (car.bounced) { if (car.v < 0) car.v = Math.min(0, car.v + 7 * dt); if (car.v >= 0) car.bounced = false; } // thrown back by a wall, it stops again by itself
    let d = wrap(car.th - car.ph); if (!locked && Math.abs(d) > BEST) { car.th -= (d - Math.sign(d) * BEST) * Math.min(1, 2.5 * dt); d = wrap(car.th - car.ph); } // out of a slide the car straightens by itself
    const x = Math.abs(d) / BEST, force = side * (locked ? 0.45 : 1) * (x < 1 ? x * (1.5 - 0.5 * x * x) : 1 - 0.15 * Math.min(1, (x - 1) / 2));
    const turned = Math.sign(d) * Math.min(Math.abs(d), (force * Math.abs(Math.cos(d)) * dt) / Math.max(v, 0.1)); car.ph += turned; car.slip = d; S.ay = (car.v * turned) / dt;
    return force * Math.abs(Math.sin(d));
  };
  // Where the car seen from outside stands, once for each picture; it changes nothing in how the car drives. floor(x, z): the street, without pavements;
  // W.drawnAt(x, z, y, up): the height at which the ground of true height y, of which up is pavement, is drawn there. Returns the tilt of the street under the four wheels (y, slope, bank),
  // how far each wheel stands above that plane, and the body on its springs, held off by stops so that neither the road nor a tyre goes through it.
  const V = { y: 0, slope: 0, bank: 0, wheel: [0, 0, 0, 0], z: 0, pitch: 0, roll: 0, dx: 0, dz: 0, lift: 0, shadeY: 0, shadeP: 0, shadeR: 0 }, g = [0, 0, 0, 0], h = [0, 0, 0, 0]; S.view = V;
  S.stance = (car, dt, floor, W, extra = 0, extraP = 0, extraR = 0) => {
    const drawn = W.drawnAt; W.drawnNear(car.x, car.z);
    const c = Math.cos(car.th), s = Math.sin(car.th), y0 = floor(car.x, car.z), under = car.under, cp = Math.cos(V.slope), cr = Math.cos(V.bank);
    const street = (x, z) => { const y = floor(x, z); return Math.abs(y - y0) < 1.3 ? y : y0; }, kerb = (x, z) => (under ? 0 : liftAt(x, z)); // a quay wall beside the car is not a slope
    const at = (a, r) => [car.x + s * a * cp + c * r * cr, car.z - c * a * cp + s * r * cr];
    WHEELS.forEach(([a, r], k) => {
      const [x, z] = at(a, r), y = street(x, z), l0 = kerb(x, z); let l = l0; g[k] = y;
      for (const e of [0.06, -0.06]) for (const d of [0.3, -0.3]) { const X = x + c * e, Z = z + s * e, l1 = kerb(X + s * d, Z - c * d); if (l1 <= l0 || kerb(X, Z) > l0) continue; // a kerb before or behind the tyre: how high does its edge hold the wheel?
        let lo = 0, hi = d; for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2; if (kerb(X + s * m, Z - c * m) > l0) hi = m; else lo = m; } l = Math.max(l, l1 + Math.sqrt(Math.max(0, RADIUS * RADIUS - hi * hi)) - RADIUS); }
      for (const e of [0.085, -0.085]) { const l1 = kerb(x + c * e, z + s * e); if (l1 <= l) continue; // or beside it: the tyre rides up as its shoulder comes over the edge
        let lo = 0, hi = e; for (let i = 0; i < 5; i++) { const m = (lo + hi) / 2; if (kerb(x + c * m, z + s * m) > l) hi = m; else lo = m; } l += (l1 - l) * Math.min(1, (0.085 - Math.abs(hi)) / 0.05); }
      h[k] = (under ? y : drawn(x, z, y + l0, l0)) + l - l0 + 0.006; // on top of paint and gutters
    });
    V.y = (g[0] + g[1] + g[2] + g[3]) / 4; V.slope = Math.atan((g[0] + g[1] - g[2] - g[3]) / 2 / BASE); V.bank = Math.atan((g[1] + g[3] - g[0] - g[2]) / 2 / TRACK);
    const sl = Math.tan(V.slope), bk = Math.tan(V.bank); V.y -= sl * 0.13; // the middle of the axles lies 13 cm ahead of the middle of the car
    WHEELS.forEach(([a, r], k) => { V.wheel[k] = h[k] - V.y - sl * a - bk * r; });
    const w = V.wheel; V.shadeY = (w[0] + w[1] + w[2] + w[3]) / 4; V.shadeP = (w[0] + w[1] - w[2] - w[3]) / 2 / BASE; V.shadeR = (w[1] + w[3] - w[0] - w[2]) / 2 / TRACK; V.shadeY -= V.shadeP * 0.13;
    // the ground the springs work from is the one under the wheels, which may be drawn a little higher or lower
    const seat = (w[0] + w[1] + w[2] + w[3] - up[0] - up[1] - up[2] - up[3]) / 4; V.pitch = S.pitch + extraP; V.roll = S.roll + extraR; const z = S.z + extra + Math.max(-0.12, Math.min(0.12, seat));
    let need = 0; // how much higher the body has to be; it eases in from twice the least distance, so that nothing knocks
    const stop = (free, least) => { if (free < 2 * least) need = Math.max(need, free > 0 ? ((2 * least - free) ** 2) / (4 * least) : least - free); };
    for (const [a, r, up0] of UNDER) { const [x, zz] = at(a, r), y = street(x, zz), l = kerb(x, zz); stop(z + up0 + V.pitch * a + V.roll * r - ((under ? y : drawn(x, zz, y + l, l)) - V.y - sl * a - bk * r), NEAR); }
    WHEELS.forEach(([a, r], k) => stop(TUCK + z + V.pitch * a + V.roll * r - w[k], 0.02));
    V.lift += (need - V.lift) * Math.min(1, dt * (need > V.lift ? 30 : 5)); if (need - V.lift > 0.03 || Math.hypot(car.x - V.x, car.z - V.zz) > 3) V.lift = need; V.x = car.x; V.zz = car.z;
    V.z = z + V.lift; V.dx = AXIS * Math.sin(V.roll); V.dz = -AXIS * Math.sin(V.pitch);
    return V;
  };
  // a blow to the body, as changes of speed forwards and to the right (m/s): it nods and rocks on its springs
  S.jolt = (f, r) => { S.vp -= Math.max(-0.5, Math.min(0.5, f * 0.05)); S.vr += Math.max(-0.7, Math.min(0.7, r * 0.09)); };
  S.knock = () => { const k = knock; knock = 0; return k; }; // the hardest blow since the last call, 0 if none
  return S;
}
