// The film's start: out of the périphérique tunnel, up the slip road, to Avenue Foch. Then the tunnel walls, the two underpasses,
// the ground above them, and the reset key. About 40 s. Run alone.
import assert from "node:assert/strict";
import { offlineGame } from "./offline.mjs"; import { cruise } from "../src/peripherique.js";
const back = [30, 20, 10, -4].map((s) => { const c = cruise(s); return [c.x, c.z]; }); // to the closed end, behind the menu's endless stretch
await offlineGame("low", async (page) => {
  await page.click("[data-mode=guided]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  const start = await page.evaluate(() => { const { car, game } = window.__rdv; return { y: +car.y.toFixed(2), under: car.under, startAt: !!game.startAt }; });
  assert.ok(start.under, "the race does not start in the tunnel");
  await page.keyboard.down("KeyW"); await page.waitForFunction(() => window.__rdv.car.v > 8, { timeout: 8000 }); await page.keyboard.up("KeyW"); // the player's own keys work down here
  const out = await page.evaluate(async (back) => {
    const { car, auto, traffic, route, game } = window.__rdv; for (const c of traffic.cars.splice(0)) c.mesh.visible = false; const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const place = (x, z, th, v = 0) => Object.assign(car, { x, z, th, ph: th, v, steer: 0, crashes: 0, yx: 1e9, touch: "", lift: 0 }), head = (a, b) => Math.atan2(b[0] - a[0], -(b[1] - a[1]));
    const legs = []; for (const speed of [12, 17, 23]) { place(...route[0], head(route[0], route[1])); Object.assign(auto, { on: true, speed, scale: 8, done: false, log: [], stuckAt: -1, stuckT: 0 }); Object.assign(car, { prog: 0 });
      const t0 = performance.now(); let step = 0, y0 = null; while (performance.now() - t0 < 12000 && !(car.x > -2440)) { await wait(4); if (y0) { const d = Math.hypot(car.x - y0[0], car.z - y0[1]); if (d > 0.3 && d < 12) step = Math.max(step, Math.abs(car.y - y0[2]) / d); } y0 = [car.x, car.z, car.y]; }
      auto.on = false; legs.push({ speed, arrived: car.x > -2440, log: [...auto.log], steepest: +step.toFixed(2), y: +car.y.toFixed(1) }); }
    const push = async (pts, speed, up) => { place(...pts[0], head(pts[0], pts[1])); if (up) Object.assign(car, { y: 47, yx: pts[0][0], yz: pts[0][1] }); let ymin = 1e9, ymax = -1e9; for (let i = 1; i < pts.length; i++) { const [u, v] = pts[i], a = pts[i - 1], t0 = performance.now(); while (performance.now() - t0 < 7000 && !car.crashes && (u - car.x) * (u - a[0]) + (v - car.z) * (v - a[1]) > 0) { car.v = speed; car.th = car.ph = head([car.x, car.z], [u, v]); await wait(16); ymin = Math.min(ymin, car.y); ymax = Math.max(ymax, car.y); } } return { hits: car.crashes, touch: car.touch, ymin: +ymin.toFixed(1), ymax: +ymax.toFixed(1), at: [Math.round(car.x), Math.round(car.z)] }; };
    const through = { north: await push([[-2745, 608], [-2718, 569], [-2665, 493], [-2642, 452], [-2600, 365], [-2585, 335]], 28), south: await push([[-2608, 340], [-2616, 356], [-2653, 434], [-2683, 488], [-2734, 560], [-2756, 591]], 28), backIn: await push([[-2826, 712], [-2843, 734.7], [-2868, 770], [-2893, 805]], 14) };
    const above = { roof: await push([[-2905, 812], [-2880, 775], [-2862, 750]], 10, true), square: await push([[-2700, 545], [-2688, 541], [-2672, 536]], 8, true) }; // over the tunnels at street level: must stay up there
    const stops = { leftWall: await push([[-2893, 805], [-2906, 790]], 9), rightWall: await push([[-2893, 805], [-2879, 818]], 9), endWall: await push(back, 12), tallWall: await push([[-2800, 692], [-2780, 712]], 9), parapet: await push([[-2858, 755], [-2836, 724]], 9, true), pier: await push([[-2735, 592], [-2719, 553]], 10) };
    place(-2870, 772, 1); await wait(100); const reset = { under: car.under }; return { legs, through, above, stops, reset };
  }, back);
  await page.keyboard.press("KeyR"); await new Promise((r) => setTimeout(r, 200)); out.reset.after = await page.evaluate(() => { const { car } = window.__rdv; return { y: +car.y.toFixed(1), under: car.under }; });
  for (const [k, v] of Object.entries(out)) for (const [n, x] of Object.entries(v)) console.log(k, n, JSON.stringify(x));
  for (const l of out.legs) { assert.ok(l.arrived && !l.log.length, "start to Avenue Foch blocked at " + l.speed); /* bumps: test/profile.mjs measures them exactly */ }
  for (const [k, t] of Object.entries(out.through)) { assert.equal(t.hits, 0, k); assert.ok(t.ymax < 43, k + " jumped to the street"); }
  for (const [k, t] of Object.entries(out.above)) { assert.equal(t.hits, 0, k); assert.ok(t.ymin > 44.5, k + " fell into the tunnel"); }
  for (const [k, t] of Object.entries(out.stops)) assert.ok(t.hits > 0, k + " did not stop the car");
  assert.ok(out.reset.after.under, "R does not keep the car in the tunnel");
});
