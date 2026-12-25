// Place Vendôme: the railing and the fronts must stop a car, the way through on both sides of the column must be clear.
import assert from "node:assert/strict";
import { offlineGame } from "./offline.mjs";
await offlineGame("low", async (page) => {
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  const out = await page.evaluate(async () => {
    const { car, traffic } = window.__rdv, C = [1425.8, 948.25]; for (const c of traffic.cars.splice(0)) c.mesh.visible = false;
    const push = async (from, to, speed = 9) => { const [x, z] = [C[0] + from[0], C[1] + from[1]], [u, v] = [C[0] + to[0], C[1] + to[1]], th = Math.atan2(u - x, -(v - z)); Object.assign(car, { x, z, th, ph: th, v: 0, steer: 0, crashes: 0 });
      const t0 = performance.now(); while (performance.now() - t0 < 14000 && !car.crashes && Math.hypot(car.x - u, car.z - v) > 2) { car.v = speed; car.th = car.ph = th; await new Promise((r) => setTimeout(r, 30)); }
      return { crashes: car.crashes, touch: car.touch, left: +Math.hypot(car.x - u, car.z - v).toFixed(1), at: [car.x - C[0], car.z - C[1]].map((n) => +n.toFixed(1)) }; };
    await new Promise((r) => setTimeout(r, 1500));
    const stop = { south: await push([-13, 20], [0, 0]), north: await push([12, -20], [0, 0]), west: await push([-20, -13], [0, 0]), "west front": await push([-55, -8], [-75, -21]), "north corner": await push([-9, -70], [-12, -92]), "east front": await push([52, 8], [75, 23]), "side street": await push([44, -72], [62, -60]) };
    // the axis of the square runs at (0.55, -0.835); lanes at 14 m on both sides of the column
    const lane = (o, a, b) => push([0.835 * o + 0.55 * a, 0.55 * o - 0.835 * a], [0.835 * o + 0.55 * b, 0.55 * o - 0.835 * b], 16), clear = {}; for (const o of [-15.5, 15.5]) { clear["lane " + o] = await lane(o, -48, 48); } clear.paix = await push([33, -50], [48, -73], 12); clear.castiglione = await push([-49, 74], [-33, 50], 12);
    return { stop, clear };
  });
  console.log(JSON.stringify(out));
  for (const [k, r] of Object.entries(out.stop)) assert.ok(r.crashes > 0, k + " did not stop the car");
  for (const [k, r] of Object.entries(out.clear)) assert.equal(r.crashes, 0, "something stands in the way: " + k);
});
