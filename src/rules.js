// Two rules of the road that cost the player something: one-way streets and the pavement. Lelouch himself drove against today's one-way
// signs and over today's kerbs in places, so his own line through Paris is always free of both. No drawing here: test/one-way.mjs runs it alone.
const CELL = 20, near = (x, z, s) => { const dx = s.bx - s.ax, dz = s.bz - s.az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L)); return Math.hypot(s.ax + dx * t - x, s.az + dz * t - z); };
const SURE = 28, AGAIN = 5; // metres driven the wrong way before it counts (a junction is crossed in less), and seconds until it counts again
const WIDE = 15;            // how far from Lelouch's line one is still on it: his side of the widest squares

export function createRules({ route, roads, liftAt }) { // roads(x, z, r): the pieces of street around a point, each with its street in .data
  const line = new Map();
  for (let i = 0; i + 1 < route.length; i++) {
    const s = { ax: route[i][0], az: route[i][1], bx: route[i + 1][0], bz: route[i + 1][1] }, n = Math.max(1, Math.ceil(Math.hypot(s.bx - s.ax, s.bz - s.az) / 8)), done = new Set();
    for (let k = 0; k <= n; k++) { const q = Math.floor((s.ax + ((s.bx - s.ax) * k) / n) / CELL) * 4096 + Math.floor((s.az + ((s.bz - s.az) * k) / n) / CELL); if (!done.has(q)) { done.add(q); let l = line.get(q); if (!l) line.set(q, (l = [])); l.push(s); } }
  }
  const lineAt = (x, z, r) => { const o = new Set(), a = Math.floor(x / CELL), b = Math.floor(z / CELL); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const s of line.get((a + i) * 4096 + b + j) || []) if (near(x, z, s) < r) o.add(s); return o; };
  let run = 0, time = 0, away = 0, up = 0;
  const S = {
    against: null, // the street one is driving the wrong way down, as far as one can tell at this moment
    reset() { run = time = away = up = 0; S.against = null; },
    // Is a car here, moving along (fx, fz), in a lane that runs the other way?
    wrong(x, z, fx, fz) {
      let bad = null, bd = 1e9;
      for (const s of roads(x, z, 22)) {
        const r = s.data; if (r.lvl < 0) continue; const L = Math.hypot(s.bx - s.ax, s.bz - s.az) || 1, c = ((s.bx - s.ax) * fx + (s.bz - s.az) * fz) / L, d = near(x, z, s); if (Math.abs(c) < 0.5) continue;
        if (!r.oneway || Math.sign(c) === r.oneway) { if (d < r.w / 2 + 3) return null; } // a carriageway in the right direction is under the car or right beside it
        else if (Math.abs(c) > 0.85 && d < r.w / 2 && d < bd) { bd = d; bad = r; }
      }
      if (bad) for (const s of lineAt(x, z, WIDE)) if ((s.bx - s.ax) * fx + (s.bz - s.az) * fz > -0.2 * Math.hypot(s.bx - s.ax, s.bz - s.az)) return null;
      return bad;
    },
    // Once a frame. True each time the wrong way costs points. Reversing is not driving.
    oneWay(car, dt) {
      S.against = car.under || car.v < 1.5 ? null : S.wrong(car.x, car.z, Math.sin(car.ph), -Math.cos(car.ph));
      if (!S.against) { if (Math.abs(car.v) > 1.5 && (away += dt) > 1.2) run = time = 0; return false; }
      away = 0; const was = run; run += car.v * dt; if (was < SURE) return run >= SURE;
      if ((time += dt) < AGAIN) return false; time -= AGAIN; return true;
    },
    // Once a frame: the seconds to add to the clock. share: how much of the car stands on a pavement. The first half second is free.
    pavement(car, share, dt) {
      if (car.under || share < 0.5 || S.kerbOfLine(car.x, car.z)) { up = Math.max(0, up - dt * 2); return 0; }
      up = Math.min(0.7, up + dt); return up > 0.5 ? dt : 0;
    },
    // Does Lelouch's own line cross a pavement within a car's length or two of here?
    kerbOfLine(x, z) {
      for (const s of lineAt(x, z, 11)) { const L = Math.hypot(s.bx - s.ax, s.bz - s.az), n = Math.ceil(L); for (let k = 0; k <= n; k++) { const a = s.ax + ((s.bx - s.ax) * k) / (n || 1), b = s.az + ((s.bz - s.az) * k) / (n || 1); if (Math.hypot(a - x, b - z) < 11 && liftAt(a, b) > 0) return true; } }
      return false;
    },
  };
  return S;
}
