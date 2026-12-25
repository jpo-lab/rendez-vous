// Fountains, statues, theatres and pavilions of the Champs-Élysées gardens must stop a car, and leave the avenue clear. Run alone.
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
    const stop = { crystal: await push([-10, 771], [-28.4, 788.9]), gaulle: await push([274, 931], [264.5, 943.1]), tiger: await push([305, 1001], [315, 1001]), cirque: await push([206, 795], [216.2, 782.6]), ambassadeurs: await push([599, 972], [587, 961.8]), marigny: await push([236, 806], [262, 810]), terrace: await push([262, 848], [265, 828]), rondPoint: await push([92, 900], [76, 916]), portico: await push([106, 938], [88, 930]), ledoyen: await push([446, 1090], [470, 1100]), elysee: await push([414, 905], [392, 893]), gabriel: await push([558, 955], [565, 930]), cardin: await push([630, 978], [640, 955]), kiosk: await push([590, 1140], [579, 1153]) };
    const pass = {};
    const P = route.filter(([x, z]) => x > -90 && x < 720 && z > 700 && z < 1170); let legs = 0;
    for (let i = 0; i + 1 < P.length; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); if (l < 3 || l > 60) continue; legs++; const r = await push(P[i], P[i + 1]); if (r.crashes) pass["leg" + i] = { ...r, from: P[i].map(Math.round) }; }
    return { stop, pass, legs };
  });
  console.log(JSON.stringify(out));
  for (const [k, r] of Object.entries(out.stop)) assert.ok(r.crashes > 0, k + " did not stop the car");
  for (const [k, r] of Object.entries(out.pass)) assert.equal(r.crashes, 0, k + " is blocked");
  assert.ok(out.legs > 8, "too few route legs tested: " + out.legs);
});
