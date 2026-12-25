// Takes about a minute; the way back is driven only at the two ends, where the gates are.
// Drive from Place du Carrousel through the arch and the whole garden to Place de la Concorde and back in at the gate. Run alone.
// Trees, walls, basins, statues and buildings must still stop the car. Garden axes (s, t), see references/tuileries.md.
import assert from "node:assert/strict";
import { offlineGame } from "./offline.mjs";
await offlineGame("low", async (page) => {
  await page.click("[data-mode=free]");
  await page.waitForFunction(() => window.__rdv.game.state === "drive");
  const out = await page.evaluate(async () => {
    const { car, traffic } = window.__rdv, O = [1896.66, 1666.79], C = 0.99693, N = 0.0783;
    const w = ([s, t]) => { const u = -523.8 - C * s - N * t, v = -18.7 - N * s + C * t; return [O[0] + u * 0.9322 - v * 0.362, O[1] + u * 0.362 + v * 0.9322]; };
    const l = (x, z) => { const dx = x - O[0], dz = z - O[1], a = dx * 0.9322 + dz * 0.362 + 523.8, b = -dx * 0.362 + dz * 0.9322 + 18.7; return [-a * C - b * N, -a * N + b * C].map((q) => +q.toFixed(1)); };
    for (const c of traffic.cars.splice(0)) c.mesh.visible = false;
    const push = async (from, to, speed, limit = 6000) => { const [x, z] = w(from), [u, v] = w(to), th = Math.atan2(u - x, -(v - z)); Object.assign(car, { x, z, th, ph: th, v: 0, steer: 0, crashes: 0 });
      const t0 = performance.now(); let y0 = car.y, jump = 0; while (performance.now() - t0 < limit && !car.crashes && (u - car.x) * (u - x) + (v - car.z) * (v - z) > 0) { car.v = speed; car.th = car.ph = Math.atan2(u - car.x, -(v - car.z)); await new Promise((r) => setTimeout(r, 25)); if (Number.isFinite(car.y)) { jump = Math.max(jump, Math.abs(car.y - y0)); y0 = car.y; } }
      return { hits: car.crashes, touch: car.touch, at: l(car.x, car.z), arrived: (u - car.x) * (u - x) + (v - car.z) * (v - z) <= 0, step: +jump.toFixed(2) }; };
    const ring = (c, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [c + r * Math.cos(a), r * Math.sin(a)]; });
    const path = [[-345, 0], [-306, -0.25], [-282, -0.25], [-160, 0], [-125, 0], [-31, 0], ...ring(0, 31, 180, 360, 6).slice(1), [90, 0], [230, 0], [372, 0], ...ring(417, 41, 195, 345, 5), [500, -1.5], [545, -1.5], [572, -1.5]];
    const legs = []; for (const dir of [1, -1]) { const p = dir > 0 ? path : [...path].reverse(); for (let i = 0; i + 1 < p.length; i++) { if (dir < 0 && Math.abs(p[i][0]) < 330 && p[i][0] > -270) continue; const long = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]); legs.push({ from: p[i].map(Math.round), ...(await push(p[i], p[i + 1], long > 60 ? 40 : 16, 9000)) }); } }
    const stops = {}; for (const [k, [a, b]] of Object.entries({ grandBassin: [[-28, 0], [0, 0]], octagon: [[375, 3], [417, 3]], archPier: [[-310, 3], [-294, 3]], horsePier: [[540, -17], [556, -17]], gateRailing: [[575, 7], [550, 7]], orangerie: [[480, 107], [480, 121]], terraceWall: [[-20, 118], [-20, 150]], southTrees: [[200, 5], [200, 70]] })) stops[k] = await push(a, b, 8);
    return { legs, stops };
  });
  for (const x of out.legs) console.log(JSON.stringify(x)); console.log(JSON.stringify(out.stops, null, 1).replace(/\n\s{2,}/g, " "));
  assert.deepEqual(out.legs.filter((x) => x.hits || !x.arrived), [], "the way through the garden is blocked");
  for (const [k, v] of Object.entries(out.stops)) assert.ok(v.hits > 0, k + " did not stop the car");
});
