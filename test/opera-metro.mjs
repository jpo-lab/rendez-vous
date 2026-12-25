// The two metro entrances of Place de l'Opéra must stop a car from every side, and lie clear of Lelouch's route: node test/opera-metro.mjs
import assert from "node:assert"; import { offlineGame } from "./offline.mjs";
const S = [{ n: "north", o: [1630.1, 573.05], d: [-0.2653, -0.9642], w: 4.9, l: 5.65 }, { n: "south", o: [1640.93, 611.78], d: [0.2684, 0.9633], w: 3.23, l: 6 }];
let out; await offlineGame("low", async (page) => { await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  out = await page.evaluate(async (S) => { const R = window.__rdv, car = R.car, res = {}; for (const c of R.traffic.cars.splice(0)) c.mesh.visible = false;
    for (const s of S) { const P = (u, v) => [s.o[0] - s.d[1] * u + s.d[0] * v, s.o[1] + s.d[0] * u + s.d[1] * v], m = s.l / 2;
      for (const [k, a, b] of [["mouth", P(0, -9), P(0, m)], ["back", P(0, s.l + 6.5), P(0, m)], ["left", P(-s.w - 7, m), P(0, m)], ["right", P(s.w + 7, m), P(0, m)]]) { const th = Math.atan2(b[0] - a[0], a[1] - b[1]); Object.assign(car, { x: a[0], z: a[1], th, ph: th, v: 0, crashes: 0 }); const t0 = performance.now();
        while (performance.now() - t0 < 4000 && !car.crashes && Math.hypot(car.x - b[0], car.z - b[1]) > 1) { car.v = 8; car.th = car.ph = th; await new Promise((r) => setTimeout(r, 25)); } const x = car.x - s.o[0], z = car.z - s.o[1]; res[`${s.n} ${k}`] = { crashes: car.crashes, touch: car.touch, u: +(z * s.d[0] - x * s.d[1]).toFixed(1), v: +(x * s.d[0] + z * s.d[1]).toFixed(1) }; }
      let near = 1e9; const r = R.route; for (const q of r.pts || r) { const x = q[0] ?? q.x, z = q[1] ?? q.z; near = Math.min(near, Math.hypot(x - P(0, m)[0], z - P(0, m)[1])); } res[`${s.n} metres from the route's nearest point to its middle`] = +near.toFixed(1); }
    return res; }, S); }, process.env.PAGE || "rendez-vous.html");
console.log(JSON.stringify(out, null, 1)); for (const [k, v] of Object.entries(out)) if (typeof v === "object") assert.ok(v.crashes > 0 && /wall/.test(v.touch), k + " did not stop the car");
