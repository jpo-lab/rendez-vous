// Sainte-Trinité must stop a car at its piers, walls and garden edge, and leave the covered street and the timed route clear. Run alone.
import assert from "node:assert/strict";
import { offlineGame } from "./offline.mjs";
await offlineGame("low", async (page) => {
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  const out = await page.evaluate(async () => {
    const { car, traffic, route } = window.__rdv, w = (q, p) => [1580.3 + 0.9596 * q + 0.2813 * p, -107.6 - 0.2813 * q + 0.9596 * p];
    for (const c of traffic.cars.splice(0)) c.mesh.visible = false;
    const push = async (from, to) => { const [x, z] = from, [u, v] = to, th = Math.atan2(u - x, -(v - z)); Object.assign(car, { x, z, th, ph: th, v: 0, steer: 0, crashes: 0 });
      const t0 = performance.now(); while (performance.now() - t0 < 7000 && !car.crashes && Math.hypot(car.x - u, car.z - v) > 2) { car.v = 8; car.th = car.ph = th; await new Promise((r) => setTimeout(r, 30)); }
      return { crashes: car.crashes, touch: car.touch, left: +Math.hypot(car.x - u, car.z - v).toFixed(1) }; };
    const stop = { gate: await push(w(0, 62), w(0, 44)), garden: await push(w(-52, 34), w(-36, 28)), pier: await push(w(21, 3.6), w(8, 3.6)), steps: await push(w(0, 0), w(0, -10)), west: await push(w(-24, -30), w(-10, -30)), east: await push(w(24, -66), w(10, -66)), rear: await push(w(9, -96), w(5, -80)) };
    const pass = { eastwards: await push(w(-24, 0), w(24, 0)), westwards: await push(w(24, 0), w(-24, 0)) };
    const P = route.filter(([x, z]) => Math.hypot(x - 1580, z + 107) < 150); let hits = 0, legs = 0;
    for (let i = 0; i + 1 < P.length; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); if (l < 4 || l > 60) continue; legs++; const r = await push(P[i], P[i + 1]); if (r.crashes) { hits++; pass["leg" + i] = { ...r, from: P[i].map(Math.round) }; } }
    return { stop, pass, legs, hits };
  });
  console.log(JSON.stringify(out));
  for (const [k, r] of Object.entries(out.stop)) assert.ok(r.crashes > 0, k + " did not stop the car");
  for (const [k, r] of Object.entries(out.pass)) assert.equal(r.crashes, 0, k + " is blocked");
  assert.ok(out.legs > 3, "no route legs tested");
});
