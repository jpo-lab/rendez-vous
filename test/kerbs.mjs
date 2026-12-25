// Driving on pavements: climbs, leaves, grazes and starts against ordinary kerbs on the real map, at walking pace to 140 km/h.
// The physics is stepped by hand (240 times a second, as in the game), so the result does not depend on the speed of the computer.
// node test/kerbs.mjs [-v]
import assert from "node:assert/strict"; import { offlineGame } from "./offline.mjs";
const all = process.argv.includes("-v");
await offlineGame("low", async (page) => {
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive", { timeout: 30000 });
  const { spots, rows, manual, along } = await page.evaluate(() => {
    const { world: W, car, ride, step, route, unproject } = window.__rdv, DT = 1 / 240, go = { thr: 1, brk: 0, steer: 0, hb: 0 }, none = { thr: 0, brk: 0, steer: 0, hb: 0 };
    // ordinary kerbs near the route: 14 m of clear road in front, 9 m of clear pavement behind, well apart from each other
    const seen = new Set(), spots = [];
    const clear = (x, z) => { for (const s of W.colliders.query(x, z, 3)) { const dx = s.bx - s.ax, dz = s.bz - s.az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L)); if (Math.hypot(s.ax + dx * t - x, s.az + dz * t - z) < 1.6 + s.r) return false; } return true; };
    for (let i = 60; i < route.length && spots.length < 12; i += 3) for (const s of W.kerbs.query(route[i][0], route[i][1], 12)) {
      if (seen.has(s) || s.data.len < 5) continue; seen.add(s); const { nx, nz } = s.data, x = (s.ax + s.bx) / 2, z = (s.az + s.bz) / 2;
      if (spots.some((q) => Math.hypot(q.x - x, q.z - z) < 150)) continue; let ok = true;
      for (const side of [-3, 0, 3]) for (let d = -9; d <= 14 && ok; d += 0.5) { const X = x + nx * d - nz * side, Z = z + nz * d + nx * side; ok = clear(X, Z) && (Math.abs(d) < 0.6 || (W.liftAt(X, Z) > 0) === d < 0); }
      if (ok) { spots.push({ x, z, nx, nz, at: unproject(x, z).map((v) => +v.toFixed(5)).join(","), name: W.nearestRoad(x, z, 40)?.road.label || "" }); break; }
    }
    const put = (x, z, th, v) => { Object.assign(car, { x: x + 500, z, th, ph: th, v: 0, steer: 0, crashes: 0, gear: 0, touch: "" }); step(DT, none); Object.assign(car, { x, z, th, ph: th, v, crashes: 0, acc: 0 }); step(DT, none); };
    const run = (q, way, angle, kmh, inp, metres) => { // way 1: onto the pavement, -1: off it
      const th = Math.atan2(-q.nx * way, q.nz * way) + (angle * Math.PI) / 180, d = way > 0 ? 4.2 : 4, c = Math.cos((angle * Math.PI) / 180), tx = Math.sin(th), tz = -Math.cos(th);
      put(q.x - (tx * d) / c, q.z - (tz * d) / c, th, kmh / 3.6); const x0 = car.x, z0 = car.z, v0 = car.v; let hi = 0, lo = 0, pit = 0, rol = 0, slow = 1e9, grip = 1, t = 0, off = 0;
      while (Math.hypot(car.x - x0, car.z - z0) < metres / c && t < 20) { step(DT, inp); t += DT; hi = Math.max(hi, ride.z); lo = Math.min(lo, ride.z); pit = Math.max(pit, Math.abs(ride.pitch)); rol = Math.max(rol, Math.abs(ride.roll)); slow = Math.min(slow, car.v); grip = Math.min(grip, ride.grip); off = Math.max(off, ...ride.up.map((u) => Math.abs(u - ride.z))); }
      return { spot: q.at, way, angle, kmh, t: +t.toFixed(2), end: +(car.v * 3.6).toFixed(1), slowest: +(slow * 3.6).toFixed(1), hi: +hi.toFixed(3), lo: +lo.toFixed(3), pitch: +(pit * 57.3).toFixed(1), roll: +(rol * 57.3).toFixed(1), grip: +grip.toFixed(2), lift: +ride.lift.toFixed(2), crashes: car.crashes, turned: +(((car.th - th) * 180) / Math.PI).toFixed(1), touch: car.touch };
    };
    const rows = []; for (const q of spots) for (const way of [1, -1]) for (const angle of [0, 45]) for (const kmh of [0, 5, 15, 30, 50, 90, 140]) rows.push(run(q, way, angle, kmh, go, 8));
    // from a standstill against the kerb in each gear of the manual gearbox, and backwards
    document.querySelector('[data-gb="manual"]').click(); const manual = [];
    for (const g of [0, 1, 2]) { const q = spots[0], th = Math.atan2(-q.nx, q.nz); put(q.x + q.nx * 1.85, q.z + q.nz * 1.85, th, 0); car.gear = g; let t = 0; while (ride.lift < 0.149 && t < 20) { step(DT, go); t += DT; } manual.push({ gear: g + 1, seconds: +t.toFixed(1), kmh: +(car.v * 3.6).toFixed(1) }); }
    { const q = spots[0], th = Math.atan2(q.nx, -q.nz); put(q.x + q.nx * 1.6, q.z + q.nz * 1.6, th, 0); let t = 0; while (ride.lift < 0.149 && t < 20) { step(DT, { ...none, brk: 1 }); t += DT; } manual.push({ gear: "R", seconds: +t.toFixed(1), kmh: +(car.v * 3.6).toFixed(1) }); }
    document.querySelector('[data-gb="auto"]').click();
    // the right wheels on the pavement, the left ones in the gutter: 12 m along each kerb at 50 km/h, hands off
    const along = spots.map((q) => { const th = Math.atan2(-q.nz, q.nx); const a = Math.sin(th) * -q.nx - Math.cos(th) * -q.nz; void a; put(q.x + q.nx * 0.1, q.z + q.nz * 0.1, th, 13.9); const right = Math.cos(th) * -q.nx + Math.sin(th) * -q.nz > 0; let r = 0, n = 0, hi = 0; for (let t = 0; t < 0.25; t += DT) { step(DT, go); r += ride.roll; n++; hi = Math.max(hi, Math.abs(ride.roll)); } return { right, roll: +((r / n) * 57.3).toFixed(1), most: +(hi * 57.3).toFixed(1), kmh: +(car.v * 3.6).toFixed(1) }; });
    return { spots, rows, manual, along };
  });
  console.log(spots.length, "kerbs:", spots.map((s) => s.name).join(", ")); if (all) for (const r of rows) console.log(JSON.stringify(r));
  const f = (rs, k, how) => how(...rs.map((r) => r[k]));
  for (const way of [1, -1]) for (const angle of [0, 45]) for (const kmh of [0, 5, 15, 30, 50, 90, 140]) { const rs = rows.filter((r) => r.way === way && r.angle === angle && r.kmh === kmh && !r.crashes); if (rs.length) console.log((way > 0 ? "onto" : "off ").padEnd(5), String(angle).padStart(2) + "°", String(kmh).padStart(3), "km/h > ", f(rs, "end", Math.min), "to", f(rs, "end", Math.max), "| body", f(rs, "lo", Math.min), "to", f(rs, "hi", Math.max), "m | pitch", f(rs, "pitch", Math.max) + "°", "roll", f(rs, "roll", Math.max) + "°", "| least grip", f(rs, "grip", Math.min), "| longest", f(rs, "t", Math.max), "s"); }
  console.log("standing start against a kerb", JSON.stringify(manual)); console.log("half on the pavement", JSON.stringify(along));
  assert.ok(spots.length >= 8, "too few kerbs found"); const bad = rows.filter((r) => r.crashes); console.log("met something else on the way:", bad.length, bad.slice(0, 3).map((r) => r.touch).join(" ")); assert.ok(bad.length <= rows.length * 0.05);
  // at 140 km/h the drive over the kerb lasts 0.2 to 0.3 s and the soft body needs 0.4 s to rise: there, only look whether it has begun to
  for (const r of rows) if (!r.crashes) { const s = JSON.stringify(r);
    assert.ok(r.t < 6, "stuck " + s); assert.ok(r.end > r.kmh * 0.93, "stopped " + s); assert.ok(r.hi < 0.26 && r.lo > -0.12, "launched " + s); assert.ok(r.pitch < 7 && r.roll < 8, "tipped " + s); assert.ok(Math.abs(r.turned) < 1, "thrown off line " + s);
    if (r.way > 0) assert.ok(r.lift > 0.14 && (r.kmh === 140 ? r.hi > 0.02 && r.pitch > 0.8 : r.hi > (r.t > 0.5 ? 0.13 : 0.05)) && r.grip < 0.8, "not felt " + s); else assert.ok(r.lift < 0.01, "still up " + s); }
  for (const m of manual) assert.ok(m.seconds < 19, "stuck in gear " + m.gear); console.log("kerbs: all fine");
});
