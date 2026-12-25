// Place de la Concorde, its bridge and the Assembly must stop a car, and leave the route and the bridge clear. Run alone.
import assert from "node:assert/strict";
import { offlineGame } from "./offline.mjs";
await offlineGame("low", async (page) => {
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  const out = await page.evaluate(async () => {
    const { car, traffic, route } = window.__rdv;
    for (const c of traffic.cars.splice(0)) c.mesh.visible = false;
    const push = async (from, to, speed = 8) => { const [x, z] = from, [u, v] = to, th = Math.atan2(u - x, -(v - z)); Object.assign(car, { x, z, th, ph: th, v: 0, steer: 0, crashes: 0 });
      const t0 = performance.now(); while (performance.now() - t0 < 14000 && !car.crashes && Math.hypot(car.x - u, car.z - v) > 2) { car.v = speed; car.th = car.ph = th; await new Promise((r) => setTimeout(r, 30)); }
      return { crashes: car.crashes, touch: car.touch, left: +Math.hypot(car.x - u, car.z - v).toFixed(1), at: [car.x, car.z].map((n) => +n.toFixed(1)) }; };
    await new Promise((r) => setTimeout(r, 2000)); const stop = { obelisk: await push([800, 1163], [816, 1170]), fleuves: await push([830, 1125], [844, 1113]), mers: await push([775, 1240], [788, 1228]), lyon: await push([845, 1275], [855, 1286]), rostral: await push([738, 1172], [726.3, 1160.5]), crillon: await push([807, 977], [811, 966]), marine: await push([938, 1050], [947, 1032]),
      east: await push([714, 1402], [729, 1409]), west: await push([699, 1395], [684, 1388]), statue: await push([669, 1520], [661, 1536]), stair: await push([649, 1517], [642, 1532]) };
    const bridge = {}; for (const o of [-7, -3, 3, 7]) bridge[o] = await push([746 + 0.9 * o, 1317 + 0.436 * o], [670 + 0.9 * o, 1473 + 0.436 * o], 16);
    const pass = {}; const P = route.filter(([x, z]) => x > 640 && x < 1010 && z > 960 && z < 1340), pts = P.map((q) => q.map(Math.round)); // the timed route across the square
    let hits = 0; Object.assign(car, { crashes: 0 }); for (let i = 0; i + 1 < P.length; i++) { const r = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]) > 4 ? await push(P[i], P[i + 1], 14) : null; if (r?.crashes) { hits++; pass["leg" + i] = r; } }
    return { stop, bridge, hits, pass, pts };
  });
  console.log(JSON.stringify(out));
  for (const [k, r] of Object.entries(out.stop)) assert.ok(r.crashes > 0, k + " did not stop the car");
  for (const [k, r] of Object.entries(out.bridge)) assert.equal(r.crashes, 0, "something stands on the bridge at " + k);
  assert.equal(out.hits, 0, "something stands on the route");
});
