// The named buildings of the Champs-Élysées must stop a car, and leave the avenue clear. Run alone.
import assert from "node:assert/strict";
import { offlineGame } from "./offline.mjs";
await offlineGame("low", async (page) => {
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  const out = await page.evaluate(async () => {
    const { car, traffic, route } = window.__rdv;
    for (const c of traffic.cars.splice(0)) c.mesh.visible = false;
    const push = async (from, to) => { const [x, z] = from, [u, v] = to, th = Math.atan2(u - x, -(v - z)); Object.assign(car, { x, z, th, ph: th, v: 0, steer: 0, crashes: 0 });
      const t0 = performance.now(); while (performance.now() - t0 < 5000 && !car.crashes && Math.hypot(car.x - u, car.z - v) > 2) { car.v = 9; car.th = car.ph = th; await new Promise((r) => setTimeout(r, 25)); }
      return { crashes: car.crashes, touch: car.touch, left: +Math.hypot(car.x - u, car.z - v).toFixed(1) }; };
    const w = (q, p) => [-1097.28 + 0.4344 * q + 0.9007 * p, 247.17 - 0.9007 * q + 0.4343 * p], at = (a, b, c, d) => push(w(a, b), w(c, d));
    const stop = { qatar: await at(30, 139, 40, 139), publicis: await at(-29, 190, -40, 190), danemark: await at(30, 288, 40, 288), lido: await at(30, 448, 40, 448), castillo: await at(30, 379.5, 40, 379.5), brasserie: await at(19.8, 374, 19.8, 386), palace: await at(-29, 398, -40, 398), corner: await at(-30, 438, -42, 427), fouquets: await at(-30.5, 541, -42, 541), terrace: await at(-26, 524, -36, 524), lafayette: await at(30, 906, 42, 906), paiva: await at(-29, 1048, -40, 1048) };
    const pass = {};
    const P = route.filter(([x, z]) => x > -1010 && x < -130 && z > 250 && z < 730); let legs = 0;
    for (let i = 0; i + 1 < P.length; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); if (l < 3 || l > 60) continue; legs++; const r = await push(P[i], P[i + 1]); if (r.crashes) pass["leg" + i] = { ...r, from: P[i].map(Math.round) }; }
    return { stop, pass, legs };
  });
  console.log(JSON.stringify(out));
  for (const [k, r] of Object.entries(out.stop)) assert.ok(r.crashes > 0, k + " did not stop the car"), assert.ok(!/^(car|t) /.test(r.touch), k + ": stopped by something else, " + r.touch);
  for (const [k, r] of Object.entries(out.pass)) assert.equal(r.crashes, 0, k + " is blocked");
  assert.ok(out.legs > 3, "too few route legs tested: " + out.legs);
});
