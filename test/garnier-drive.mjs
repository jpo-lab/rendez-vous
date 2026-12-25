// The Opera must stop a car at its steps and balustrade, and leave the route clear. Run alone.
import assert from "node:assert/strict";
import { offlineGame } from "./offline.mjs";
await offlineGame("low", async (page) => {
  await page.click("[data-mode=free]");
  await page.waitForFunction(() => window.__rdv.game.state === "drive");
  const out = await page.evaluate(async () => {
    const { car, route, traffic, unproject } = window.__rdv, O = [1613.65, 515.5], X = [0.9621, -0.2728], Z = [0.2728, 0.9621];
    const w = (a, b) => [O[0] + X[0] * a + Z[0] * b, O[1] + X[1] * a + Z[1] * b], l = (x, z) => { const a = x - O[0], b = z - O[1]; return [a * X[0] + b * X[1], a * Z[0] + b * Z[1]]; };
    for (const c of traffic.cars.splice(0)) c.mesh.visible = false;
    const push = async (from, to, stop) => { const [x, z] = w(...from), [u, v] = w(...to), th = Math.atan2(u - x, -(v - z)); Object.assign(car, { x, z, th, ph: th, v: 0, steer: 0, crashes: 0 });
      const t0 = performance.now(); while (performance.now() - t0 < 6000 && !car.crashes && Math.hypot(car.x - u, car.z - v) > 2) { car.v = 8; car.th = car.ph = th; await new Promise((r) => setTimeout(r, 30)); }
      return { crashes: car.crashes, touch: car.touch, at: l(car.x, car.z).map((q) => +q.toFixed(1)) }; };
    const steps = await push([5, 26], [5, -4]), door = await push([-23.35, 22], [-23.35, -8]), rail = await push([66, -80], [50, -80]), west = await push([-68, -92], [-48, -90]), gate = await push([0, -182], [0, -150]), wing = await push([-17, -176], [-17, -148]), corner = await push([38, -160], [20, -141]);
    const near = route.map(([x, z]) => l(x, z)).filter(([a, b]) => Math.abs(a) < 75 && b < 60 && b > -170);
    return { steps, door, rail, west, gate, wing, corner, route: near.map((q) => q.map(Math.round)) };
  });
  console.log(JSON.stringify(out, null, 1).replace(/\n\s+(-?\d)/g, " $1"));
  for (const k of ["steps", "door", "rail", "west", "gate", "wing", "corner"]) assert.ok(out[k].crashes > 0, k + " did not stop the car");
});
