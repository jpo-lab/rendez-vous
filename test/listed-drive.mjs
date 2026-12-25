// The listed buildings must stop a car; the route past them must stay clear. Run alone.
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
    for (const [k, a, b] of [["hotelLouvre", [1870, 1441], [1882, 1450]], ["galeries", [1630, 312], [1626, 295]], ["grandHotel", [1604, 578], [1592, 572]], ["pathe", [1766, 556], [1748, 541]], ["fesch", [1603, 10], [1588, 4]], ["busPalladium", [1818, -534.2], [1830, -529]], ["deuxAnes", [1581, -907], [1587, -924]], ["saintRoch", [1624, 1239], [1632, 1226]], ["printempsEast", [1403, 268], [1405, 250]], ["printempsWest", [1318, 252], [1321, 234]], ["wepler", [1300, -862], [1300, -876]], ["ennery", [-2099, 474], [-2097, 486]], ["monpelas", [-1491, 372], [-1488, 384]], ["breteuil", [-1364, 230], [-1359, 217]], ["pavillonDauphine", [-2700, 473], [-2716, 466]], ["madeleine", [1028, 734], [1036, 716]]]) { stop[k] = await push(a, b); }
    const near = [[1880, 1455], [1684, 306], [1597, 575], [1748, 541], [1588, 4], [1830, -529], [1587, -924], [1523, -294], [1890, -540], [1797, -830]], P = route; // only the legs that pass one of the buildings
    for (let i = 0; i + 1 < P.length; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); if (l < 3 || l > 60 || !near.some(([x, z]) => Math.hypot(P[i][0] - x, P[i][1] - z) < 75)) continue; legs++; const r = await push(P[i], P[i + 1]); if (r.crashes) pass["leg" + i] = { ...r, from: P[i].map(Math.round) }; }
    return { stop, pass, legs };
  });
  console.log(JSON.stringify(out));
  for (const [k, r] of Object.entries(out.stop)) assert.ok(r.crashes > 0, k + " did not stop the car"), assert.ok(!/^(car|t) /.test(r.touch), k + ": stopped by something else, " + r.touch);
  for (const [k, r] of Object.entries(out.pass)) assert.equal(r.crashes, 0, k + " is blocked");
  assert.ok(out.legs > 3, "too few route legs tested: " + out.legs);
});
