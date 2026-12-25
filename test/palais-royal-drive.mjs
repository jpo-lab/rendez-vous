// The Comédie-Française, the Palais-Royal, its arcade, the fountains, kiosk and news stand must stop a car, and leave the streets clear. Run alone.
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
    const stop = { west: await push([1884, 1372], [1900, 1377.5]), south: await push([1906, 1423], [1910, 1406]), link: await push([1888.5, 1400.5], [1899, 1401]), colette: await push([1932, 1424], [1947, 1428]), royalWest: await push([1948, 1462], [1953, 1446]), arcade: await push([1980, 1447.5], [1975.6, 1459.4]), royalEast: await push([2001, 1479], [2006, 1463]), marine: await push([1845, 1376], [1834.2, 1371.3]), fluviale: await push([1865, 1364], [1875.4, 1359.7]), kiosk: await push([1908, 1431], [1915.5, 1434]), stand: await push([1906.5, 1424], [1903.3, 1432]) };
    const pass = {};
    const P = route.filter(([x, z]) => x > 1780 && x < 1960 && z > 1280 && z < 1530); let legs = 0;
    for (let i = 0; i + 1 < P.length; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); if (l < 3 || l > 60) continue; legs++; const r = await push(P[i], P[i + 1]); if (r.crashes) pass["leg" + i] = { ...r, from: P[i].map(Math.round) }; }
    return { stop, pass, legs };
  });
  console.log(JSON.stringify(out));
  for (const [k, r] of Object.entries(out.stop)) assert.ok(r.crashes > 0, k + " did not stop the car"), assert.ok(!/^(car|t) /.test(r.touch), k + ": stopped by something else, " + r.touch);
  for (const [k, r] of Object.entries(out.pass)) assert.equal(r.crashes, 0, k + " is blocked");
  assert.ok(out.legs > 3, "too few route legs tested: " + out.legs);
});
