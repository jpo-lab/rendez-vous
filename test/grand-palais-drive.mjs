// The Grand Palais must stop a car at its steps, porch, piers, corners, curved ends and west front, and leave the streets round it and the timed route clear.
// Points are in the building's own axes (north, east): references/grand-palais.md.
import assert from "node:assert/strict";
import { offlineGame } from "./offline.mjs";
await offlineGame("low", async (page) => {
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  const out = await page.evaluate(async () => {
    const { car, traffic, route } = window.__rdv, w = (q, p) => [232.852 + 0.0778 * q + 0.997 * p, 1098.894 - 0.997 * q + 0.0778 * p];
    for (const c of traffic.cars.splice(0)) c.mesh.visible = false;
    const push = async (from, to) => { const [x, z] = from, [u, v] = to, th = Math.atan2(u - x, -(v - z)); Object.assign(car, { x, z, th, ph: th, v: 0, steer: 0, crashes: 0 });
      const t0 = performance.now(); while (performance.now() - t0 < 7000 && !car.crashes && Math.hypot(car.x - u, car.z - v) > 2) { car.v = 8; car.th = car.ph = th; await new Promise((r) => setTimeout(r, 30)); }
      return { crashes: car.crashes, touch: car.touch, left: +Math.hypot(car.x - u, car.z - v).toFixed(1) }; };
    const stop = { porch: await push(w(0, 42), w(0, 0)), pierN: await push(w(25, 26), w(25, 4)), pierS: await push(w(-25, 26), w(-25, 4)), cornerN: await push(w(122, 16), w(100, -6)), cornerS: await push(w(-122, 16), w(-100, -6)), north: await push(w(137, -46), w(112, -46)), south: await push(w(-128, -40), w(-108, -40)), lawn: await push(w(60, 40), w(60, 12)), west: await push(w(-6.5, -208), w(-4.5, -188)), westN: await push(w(35, -210), w(33, -190)), garden: await push(w(72, -100), w(48, -100)) };
    const pass = { avenue: await push(w(90, 45), w(30, 45)), avenueS: await push(w(-30, 45), w(-90, 45)) };
    const P = route.filter(([x, z]) => Math.hypot(x - 330, z - 960) < 260); let hits = 0, legs = 0;
    for (let i = 0; i + 1 < P.length; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); if (l < 4 || l > 60) continue; legs++; const r = await push(P[i], P[i + 1]); if (r.crashes) { hits++; pass["leg" + i] = { ...r, from: P[i].map(Math.round) }; } }
    return { stop, pass, legs, hits };
  });
  console.log(JSON.stringify(out));
  for (const [k, r] of Object.entries(out.stop)) assert.ok(r.crashes > 0, k + " did not stop the car");
  for (const [k, r] of Object.entries(out.pass)) assert.equal(r.crashes, 0, k + " is blocked");
  assert.ok(out.legs > 3, "no route legs tested");
});
