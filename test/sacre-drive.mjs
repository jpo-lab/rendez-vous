// The hilltop must stop a car at its buildings and leave the streets and the finish bay clear. Run alone.
import assert from "node:assert/strict";
import { offlineGame } from "./offline.mjs";
await offlineGame("low", async (page) => {
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  const out = await page.evaluate(async () => {
    const { car, traffic, route } = window.__rdv, C = Math.cos(4.47 / 57.2958), S = Math.sin(4.47 / 57.2958), w = (q, p) => [2423 + C * q + S * p, -1187 - S * q + C * p];
    for (const c of traffic.cars.splice(0)) c.mesh.visible = false;
    const push = async (from, to) => { const [x, z] = from, [u, v] = to, th = Math.atan2(u - x, -(v - z)); Object.assign(car, { x, z, th, ph: th, v: 0, steer: 0, crashes: 0 });
      const t0 = performance.now(); while (performance.now() - t0 < 7000 && !car.crashes && Math.hypot(car.x - u, car.z - v) > 2) { car.v = 8; car.th = car.ph = th; await new Promise((r) => setTimeout(r, 30)); }
      return { crashes: car.crashes, touch: car.touch, left: +Math.hypot(car.x - u, car.z - v).toFixed(1), at: [car.x, car.z].map((n) => +n.toFixed(1)) }; };
    const stop = { portico: await push(w(1, 60), w(1, 20)), west: await push(w(-37, 5), w(0, 5)), pierre: await push([2303, -1190], [2340, -1189]), house: await push([2303, -1170], [2316, -1170]), catherine: await push([2257, -1187], [2261, -1200]), eugene: await push([2247, -1179], [2236, -1181]), carette: await push([2268, -1150.5], [2270, -1139]), clairon: await push([2272, -1163], [2285, -1165]) };
    const pass = {}; const P = route.filter(([x, z]) => x > 2215 && x < 2470 && z > -1235 && z < -1080), pts = P.map((q) => q.map(Math.round)); // the last stretch of the timed route
    let hits = 0; Object.assign(car, { crashes: 0 }); for (let i = 0; i + 1 < P.length; i++) { const r = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]) > 4 ? await push(P[i], P[i + 1]) : null; if (r?.crashes) { hits++; pass["leg" + i] = r; } }
    return { stop, hits, pass, pts };
  });
  console.log(JSON.stringify(out));
  for (const [k, r] of Object.entries(out.stop)) assert.ok(r.crashes > 0, k + " did not stop the car");
  assert.equal(out.hits, 0, "something stands on the route");
});
