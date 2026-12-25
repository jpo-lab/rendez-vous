// The Caulaincourt bridge, the mill's terrace, Le Passe-Muraille and the Tzara house must stop a car, and leave the timed route and the bridge clear. Run alone.
import assert from "node:assert/strict";
import { offlineGame } from "./offline.mjs";
await offlineGame("low", async (page) => {
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  const out = await page.evaluate(async () => {
    const { car, traffic, route } = window.__rdv, B = (q, p) => [1522.2 + q * 0.7146 + p * 0.6995, -1045 - q * 0.6995 + p * 0.7146];
    for (const c of traffic.cars.splice(0)) c.mesh.visible = false;
    const push = async (from, to) => { const [x, z] = from, [u, v] = to, th = Math.atan2(u - x, -(v - z)); Object.assign(car, { x, z, th, ph: th, v: 0, steer: 0, crashes: 0 });
      const t0 = performance.now(); while (performance.now() - t0 < 5000 && !car.crashes && Math.hypot(car.x - u, car.z - v) > 2) { car.v = 9; car.th = car.ph = th; await new Promise((r) => setTimeout(r, 25)); }
      return { crashes: car.crashes, touch: car.touch, left: +Math.hypot(car.x - u, car.z - v).toFixed(1) }; };
    const stop = { bridgeRight: await push(B(90, 0), B(96, 9)), bridgeLeft: await push(B(110, 0), B(116, -11)), arch: await push([1996.5, -1252.5], [1990, -1264]), shop: await push([2004, -1264], [1993, -1269]), passe: await push([2050, -1286], [2062, -1281.4]), tzara: await push([1893.5, -1354.5], [1886, -1343.2]) };
    const pass = { bridgeAlong: await push(B(12, 0), B(168, 0)) }; for (const q of [12, 50, 90, 130]) pass["bridgeRightLane" + q] = await push(B(q, 2.6), B(q + 36, 2.6));
    const P = route.filter(([x, z]) => Math.hypot(x - 1888, z + 1370) < 75 || Math.hypot(x - 2030, z + 1285) < 75); let legs = 0;
    for (let i = 0; i + 1 < P.length; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); if (l < 3 || l > 60) continue; legs++; const r = await push(P[i], P[i + 1]); if (r.crashes) pass["leg" + i] = { ...r, from: P[i].map(Math.round) }; }
    return { stop, pass, legs };
  });
  console.log(JSON.stringify(out));
  for (const [k, r] of Object.entries(out.stop)) assert.ok(r.crashes > 0, k + " did not stop the car");
  for (const [k, r] of Object.entries(out.pass)) assert.equal(r.crashes, 0, k + " is blocked");
  assert.ok(out.legs > 8, "too few route legs tested: " + out.legs);
});
