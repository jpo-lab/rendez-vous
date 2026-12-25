// What happens when cars meet walls and each other. Every car is a bar with rounded ends seen from above (as in src/points.js): it is pushed out of whatever
// it touches along the line of contact, loses the speed that went into the blow, keeps the speed along it but for some rubbing, and turns when it was
// not hit in line with its middle. No damage yet: that is for after the beta. src/traffic.js moves the other cars with the same rules.

const ME = { half: 2.53, wide: 0.94, m: 1935 }; // the Mercedes 450 SEL 6.9: kerb weight [Unverified] 1,935 kg
const WALL = 0.12, CAR = 0.18, RUB = 0.22;     // how much of a blow comes back from a wall and from another car; how much a surface rubs
const SPIN = 3.2;                               // the fastest a blow may turn the player's car (radians a second); it is over within half a second, so never a spin without end

// Shortest line between two stretches a0-a1 and b0-b1: length d, direction n from b to a, and where it stands on each (0 to 1). The result is reused.
const N = { d: 0, nx: 0, nz: 0, s: 0, t: 0 };
function end(px, pz, s, ax, az, bx, bz, side) {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L)) : 0, ex = px - ax - dx * t, ez = pz - az - dz * t, d = Math.hypot(ex, ez);
  if (d < N.d) { N.d = d; N.nx = (ex * side) / (d || 1); N.nz = (ez * side) / (d || 1); if (side > 0) { N.s = s; N.t = t; } else { N.s = t; N.t = s; } }
}
export function nearest(ax, az, bx, bz, cx, cz, dx, dz) {
  const rx = bx - ax, rz = bz - az, sx = dx - cx, sz = dz - cz, den = rx * sz - rz * sx;
  if (Math.abs(den) > 1e-9) { const t = ((cx - ax) * sz - (cz - az) * sx) / den, u = ((cx - ax) * rz - (cz - az) * rx) / den; if (t >= 0 && t <= 1 && u >= 0 && u <= 1) { N.d = 0; N.s = t; N.t = u; return N; } } // they cross
  N.d = Infinity; end(ax, az, 0, cx, cz, dx, dz, 1); end(bx, bz, 1, cx, cz, dx, dz, 1); end(cx, cz, 0, ax, az, bx, bz, -1); end(dx, dz, 1, ax, az, bx, bz, -1); return N;
}

// A body: place x z, heading th, speed ux uz, turning w, half its length and width, mass m. `arm`: from its middle to the middle of a rounded end.
export const body = (o) => { o.arm = Math.max(0.05, o.half - o.wide); o.k2 = ((2 * o.half) ** 2 + (2 * o.wide) ** 2) / 12; o.ux = o.uz = o.w = 0; o.safe = null; return o; };

// Against everything that stands still. solid(s): does this wall count; give(s, blow): a parked car that shifts instead (returns true). Returns the hardest blow (m/s) and what it was.
const H = { hit: 0, what: "", s: null, touch: false, slide: 0, x: 0, z: 0 };
export function walls(o, W, solid, give = null) {
  Object.assign(H, { hit: 0, what: "", s: null, touch: false, slide: 0 });
  const segs = [...W.colliders.query(o.x, o.z, o.arm + o.wide + 0.4)].filter((s) => !s.off && solid(s)), jump = !o.safe || Math.hypot(o.x - o.safe[0], o.z - o.safe[1]) > 4;
  const strike = (s, a) => { // the change of speed
    const rn = N.nx * Math.cos(o.th) + N.nz * Math.sin(o.th), vn = -(o.ux * N.nx + o.uz * N.nz); H.touch = true;
    if (vn > H.hit) { H.hit = vn; H.what = s.data; } H.s = s; H.x = s.ax + (s.bx - s.ax) * N.t; H.z = s.az + (s.bz - s.az) * N.t;
    if (vn > 0) {
      const tx = -N.nz, tz = N.nx, ut = o.ux * tx + o.uz * tz, left = Math.sign(ut) * Math.max(0, Math.abs(ut) - RUB * vn), back = vn > 1.5 ? WALL * vn : 0;
      o.ux = tx * left + N.nx * back; o.uz = tz * left + N.nz * back; H.slide = Math.max(H.slide, Math.abs(left));
      if (vn > 0.8) o.w += (0.32 * (vn + back) * a * rn) / o.k2;
    }
    if (o.w * a * rn < 0) o.w *= -0.15; // the tail, swinging round, meets the wall
  };
  let stuck = false;
  for (let pass = 0; pass < 5; pass++) {
    let moved = false; const fx = Math.sin(o.th) * o.arm, fz = -Math.cos(o.th) * o.arm;
    for (const s of segs) {
      if (s.off) continue; nearest(o.x - fx, o.z - fz, o.x + fx, o.z + fz, s.ax, s.az, s.bx, s.bz); const R = o.wide + s.r; if (N.d >= R - 1e-6) continue;
      if (N.d < 1e-4) { if (!jump) stuck = s; continue; } // the wall runs through the car: back to where it last stood free. Put there from elsewhere: let it drive out.
      if (give && s.car !== undefined && give(s, -(o.ux * N.nx + o.uz * N.nz))) continue;
      const a = (N.s * 2 - 1) * o.arm; o.x += N.nx * (R - N.d); o.z += N.nz * (R - N.d); if (R - N.d > 2e-3) moved = true; strike(s, a);
    }
    if (stuck || !moved) break; if (pass === 4) stuck = H.s; // no room between two walls
  }
  if (stuck && !jump) {
    const [x, z, th] = o.safe, fx = Math.sin(th) * o.arm, fz = -Math.cos(th) * o.arm; nearest(x - fx, z - fz, x + fx, z + fz, stuck.ax, stuck.az, stuck.bx, stuck.bz);
    if (N.d > 1e-4) { Object.assign(o, { x, z, th }); strike(stuck, (N.s * 2 - 1) * o.arm); } else o.safe = null; // it was put down across this wall: let it drive out
  } else if (!stuck) { (o.safe ||= [0, 0, 0])[0] = o.x; o.safe[1] = o.z; o.safe[2] = o.th; } else o.safe = null;
  return H;
}

// Two cars: how deep they overlap (0: not at all) and the blow, shared by weight; parts them as well. The first gives way by `share` (0 to 1).
const B = { hit: 0, slide: 0 };
export function meet(p, o, share = 0.5) {
  B.hit = B.slide = 0; const R = p.wide + o.wide; if (Math.hypot(p.x - o.x, p.z - o.z) > p.arm + o.arm + R) return null;
  const fx = Math.sin(p.th) * p.arm, fz = -Math.cos(p.th) * p.arm, gx = Math.sin(o.th) * o.arm, gz = -Math.cos(o.th) * o.arm;
  nearest(p.x - fx, p.z - fz, p.x + fx, p.z + fz, o.x - gx, o.z - gz, o.x + gx, o.z + gz); if (N.d >= R) return null;
  if (N.d < 1e-4) { const d = Math.hypot(p.x - o.x, p.z - o.z) || 1; N.nx = (p.x - o.x) / d || 1; N.nz = (p.z - o.z) / d; }
  const { nx, nz } = N, a = (N.s * 2 - 1) * p.arm, b = (N.t * 2 - 1) * o.arm, deep = R - N.d, ra = a * (nx * Math.cos(p.th) + nz * Math.sin(p.th)), rb = b * (nx * Math.cos(o.th) + nz * Math.sin(o.th));
  p.x += nx * deep * share; p.z += nz * deep * share; o.x -= nx * deep * (1 - share); o.z -= nz * deep * (1 - share);
  const vx = p.ux - o.ux, vz = p.uz - o.uz, vn = -(vx * nx + vz * nz + p.w * ra - o.w * rb); B.slide = Math.abs(vz * nx - vx * nz); B.hit = Math.max(0, -(vx * nx + vz * nz));
  if (vn > 0) {
    const j = ((1 + (vn > 1.5 ? CAR : 0)) * vn) / (1 / p.m + 1 / o.m + (ra * ra) / (p.m * p.k2) + (rb * rb) / (o.m * o.k2)), vt = vz * nx - vx * nz, f = -Math.sign(vt) * Math.min(RUB * j, Math.abs(vt) / (1 / p.m + 1 / o.m)), jx = nx * j - nz * f, jz = nz * j + nx * f;
    p.ux += jx / p.m; p.uz += jz / p.m; o.ux -= jx / o.m; o.uz -= jz / o.m; p.w += (j * ra) / (p.m * p.k2); o.w -= (j * rb) / (o.m * o.k2);
  }
  return B;
}

// The player's car. It drives with a speed v along a direction ph (src/ride.js); here that becomes a plain velocity for the blow and is turned back after it.
export function createCrash({ car, W, ride, solid, traffic, alone, touched }) {
  const me = body({ ...ME }), S = { hit: 0, what: "", scrape: 0 }; let quiet = 9, at = [1e9, 1e9];
  const back = (vx, vz) => { // velocity back to speed and direction of travel
    const fx = Math.sin(car.th), fz = -Math.cos(car.th), v = Math.hypot(me.ux, me.uz), f = me.ux * fx + me.uz * fz, was = Math.sign(car.v), sg = Math.abs(f) < 0.1 * v ? was || 1 : f < 0 ? -1 : 1;
    if (v < 0.05) { car.v = 0; car.ph = car.th; } else { car.v = v * sg; car.ph = Math.atan2(me.ux * sg, -me.uz * sg); while (car.ph - car.th > Math.PI) car.ph -= 2 * Math.PI; while (car.ph - car.th < -Math.PI) car.ph += 2 * Math.PI; }
    if (was > 0 && sg < 0) car.bounced = true; // rolls back only a little: src/ride.js
    const dx = me.ux - vx, dz = me.uz - vz; ride.jolt(dx * fx + dz * fz, -dx * fz + dz * fx);
  };
  // after every step of the physics. Returns the hardest blow of this step in m/s, what it was, and how fast the car scrapes along something (0: not at all)
  S.step = (dt) => {
    Object.assign(me, { x: car.x, z: car.z, th: car.th, ux: Math.sin(car.ph) * car.v, uz: -Math.cos(car.ph) * car.v, w: car.yaw || 0 }); const vx = me.ux, vz = me.uz, w0 = me.w; S.hit = S.scrape = 0; S.what = ""; quiet += dt;
    let any = false; const h = walls(me, W, solid, alone() ? null : (s, vn) => vn > 1.2 && !!traffic().wake(s));
    if (h.touch) { any = true; S.hit = h.hit; S.what = h.what; S.scrape = h.slide; touched(h.s, h.x, h.z); }
    if (!alone() && !car.under) for (const o of traffic().near(car.x, car.z)) {
      if (!o.loose) { o.ux = Math.sin(o.th) * o.v; o.uz = -Math.cos(o.th) * o.v; o.w = 0; }
      const b = meet(me, o, 0.5); if (!b) continue; any = true; traffic().loosen(o); if (b.hit > S.hit) { S.hit = b.hit; S.what = "traffic"; } S.scrape = Math.max(S.scrape, b.slide); touched(o);
    }
    if (!any) return S;
    if (h.touch) { const v = Math.hypot(me.ux, me.uz), k = v > 0.5 ? Math.max(0, 1 - (1.5 * dt) / v) : 1; me.ux *= k; me.uz *= k; } // sheet metal along stone
    car.x = me.x; car.z = me.z; car.th = me.th; car.yaw = Math.max(-SPIN, Math.min(SPIN, me.w)); if (me.ux !== vx || me.uz !== vz || me.w !== w0) back(vx, vz);
    return S;
  };
  // one accident counts once, however many times the car touches within it
  S.fresh = () => { const f = quiet > 0.8 || Math.hypot(car.x - at[0], car.z - at[1]) > 5; if (f) { quiet = 0; at = [car.x, car.z]; } return f; };
  return S;
}
