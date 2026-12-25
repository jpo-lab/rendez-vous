// The buildings and bridges of the far bank must stop a car; the quay and both road bridges must stay clear. Run alone.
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
    const stop = {}, pass = {}; let legs = 0;
    for (const [k, a, b] of [["statue", [1684, 1772], [1685.7, 1784]], ["orsay", [1219.5, 1744.4], [1216, 1752.2]], ["salm", [1082, 1679], [1079, 1690]], ["institut", [1991, 2052], [1983, 2070]], ["deposits", [1375, 1812], [1370, 1824]], ["royalWest", [1470, 1744], [1455, 1737]], ["royalEast", [1455, 1777], [1470, 1785]], ["carrouselWest", [1682, 1845], [1660, 1837]], ["carrouselEast", [1684, 1848], [1706, 1856]]]) stop[k] = await push(a, b);
    const over = { royalA: [[1484, 1719.5], [1461, 1766]], royalB: [[1461, 1766], [1439, 1810]], carrA: [[1704, 1791], [1682, 1850]], carrB: [[1682, 1850], [1660, 1910]], carrC: [[1660, 1910], [1653, 1931]] }; // both bridges can be driven end to end
    for (const [k, [a, b]] of Object.entries(over)) { let c = a; const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 25); for (let i = 1; i <= n; i++) { const d = [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]; const r = await push(c, d); if (r.crashes) pass[k + i] = r; c = d; } }
    const P = route.filter(([x, z]) => x > 700 && x < 1760 && z > 1280 && z < 1790);
    for (let i = 0; i + 1 < P.length; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); if (l < 3 || l > 60) continue; legs++; const r = await push(P[i], P[i + 1]); if (r.crashes) pass["leg" + i] = { ...r, from: P[i].map(Math.round) }; }
    return { stop, pass, legs };
  });
  console.log(JSON.stringify(out));
  for (const [k, r] of Object.entries(out.stop)) assert.ok(r.crashes > 0, k + " did not stop the car"), assert.ok(!/^(car|t) /.test(r.touch), k + ": stopped by something else, " + r.touch);
  for (const [k, r] of Object.entries(out.pass)) assert.equal(r.crashes, 0, k + " is blocked");
  assert.ok(out.legs > 3, "too few route legs tested: " + out.legs);
});
