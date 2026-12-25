// The pyramid, basins, statue, hedge and arcades must stop a car; the lanes to Rue de Rivoli and the route must stay clear. Run alone.
import assert from "node:assert/strict";
import { offlineGame } from "./offline.mjs";
await offlineGame("low", async (page) => {
  await page.click("[data-mode=free]");
  await page.waitForFunction(() => window.__rdv.game.state === "drive");
  const out = await page.evaluate(async () => {
    const { car, route, traffic, unproject } = window.__rdv, O = [1896.66, 1666.79], X = [0.9322, 0.362], Z = [-0.362, 0.9322];
    const w = (a, b) => [O[0] + X[0] * a + Z[0] * b, O[1] + X[1] * a + Z[1] * b], l = (x, z) => { const a = x - O[0], b = z - O[1]; return [a * X[0] + b * X[1], a * Z[0] + b * Z[1]]; };
    for (const c of traffic.cars.splice(0)) c.mesh.visible = false;
    const push = async (from, to, stop) => { const [x, z] = w(...from), [u, v] = w(...to), th = Math.atan2(u - x, -(v - z)); Object.assign(car, { x, z, th, ph: th, v: 0, steer: 0, crashes: 0 });
      const t0 = performance.now(); while (performance.now() - t0 < 15000 && !car.crashes && Math.hypot(car.x - u, car.z - v) > 2) { car.v = 8; car.th = car.ph = th; await new Promise((r) => setTimeout(r, 30)); }
      return { crashes: car.crashes, touch: car.touch, at: l(car.x, car.z).map((q) => +q.toFixed(1)) }; };
    const r = {}, tests = { pyramid: [[-45, 0], [0, 0]], basin: [[-22, 55], [-22, 30]], small: [[0, 64], [0, 46]], statue: [[-82, 17.5], [-60, 17.5]], hedge: [[-176, 0], [-137, 1]], pier: [[-59.5, -45], [-59.5, -70]], sully: [[105, 0], [135, 0]], gate: [[-116, -108], [-122.5, -140]] };
    for (const [k, [a, b]] of Object.entries(tests)) r[k] = await push(a, b);
    const lane = {}; for (const [k, p] of [["pavilion", [1839.44, 1510.19, 1850.53, 1487.18]], ["link", [1848.42, 1513.07, 1857.84, 1491.9]], ["wingEast", [1832.4, 1504.64, 1843.72, 1484.11]], ["wing", [1825.56, 1501, 1834.89, 1481.26]]]) { const n = Math.hypot(p[2] - p[0], p[3] - p[1]), d = [(p[2] - p[0]) / n, (p[3] - p[1]) / n]; lane[k] = await push(l(p[0] - d[0] * 7, p[1] - d[1] * 7), l(p[2] + d[0] * 1, p[3] + d[1] * 1)); }
    let gap = 1e9; for (let i = 0; i + 1 < route.length; i++) { const [ax, az] = route[i], [bx, bz] = route[i + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az)); for (let k = 0; k <= n; k++) gap = Math.min(gap, Math.hypot(ax + ((bx - ax) * k) / (n || 1) - 1768.9, az + ((bz - az) * k) / (n || 1) - 1618.5) - 26.4); }
    return { r, lane, routeToHedge: +gap.toFixed(1) };
  });
  console.log(JSON.stringify(out, null, 1).replace(/\n\s+(-?\d)/g, " $1"));
  for (const [k, v] of Object.entries(out.r)) assert.ok(v.crashes > 0, k + " did not stop the car");
  for (const [k, v] of Object.entries(out.lane)) assert.equal(v.crashes, 0, "lane blocked: " + k);
  assert.ok(out.routeToHedge > 2, "the hedge is too close to the route");
});
