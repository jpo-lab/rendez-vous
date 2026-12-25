// The piers of the Arc de Triomphe must stop a car; the great arch, both side passages and the Place de l'Étoile must stay open. Run alone.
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
    const w = (q, p) => [-1097.28 + 0.4344 * q + 0.9007 * p, 247.17 - 0.9007 * q + 0.4343 * p];
    const stop = { depart: await push(w(14.9, 24), w(14.9, 8)), triomphe: await push(w(-14.9, 24), w(-14.9, 8)), resistance: await push(w(-14.9, -24), w(-14.9, -8)), paix: await push(w(14.9, -24), w(14.9, -8)), north: await push(w(34, 8), w(18, 8)) };
    const pass = { greatArch: await push(w(0, 24), w(0, -24)), across: await push(w(33, 0), w(9, 0)), across2: await push(w(9, 0), w(-33, 0)) };
    const P = route.filter(([x, z]) => Math.hypot(x + 1097, z - 247) < 110); let legs = 0;
    for (let i = 0; i + 1 < P.length; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); if (l < 3 || l > 60) continue; legs++; const r = await push(P[i], P[i + 1]); if (r.crashes) pass["leg" + i] = { ...r, from: P[i].map(Math.round) }; }
    return { stop, pass, legs };
  });
  console.log(JSON.stringify(out));
  for (const [k, r] of Object.entries(out.stop)) assert.ok(r.crashes > 0, k + " did not stop the car");
  for (const [k, r] of Object.entries(out.pass)) assert.equal(r.crashes, 0, k + " is blocked");
  assert.ok(out.legs > 8, "too few route legs tested: " + out.legs);
});
