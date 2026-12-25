// Rue de Rivoli: the arcades and the Louvre must stop a car at every metre, the road between them must be clear, and the
// passages under the Rohan pavilion open. s = metres along the street from Concorde, t = metres across it (towards the Seine).
import assert from "node:assert/strict";
import { offlineGame } from "./offline.mjs";
await offlineGame("low", async (page) => {
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  const out = await page.evaluate(async () => {
    const { car, traffic, world: W } = window.__rdv, P = (s, t) => [1104 + 0.8985 * s - 0.439 * t, 1107 + 0.439 * s + 0.8985 * t]; for (const c of traffic.cars.splice(0)) c.mesh.visible = false; for (const [k, a] of W.colliders.m) W.colliders.m.set(k, a.filter((g) => g.data !== "car")); // parked cars would stop it first
    const cross = (a, b) => { const [ax, az] = a, [bx, bz] = b; for (const g of W.colliders.query((ax + bx) / 2, (az + bz) / 2, 12)) { if (g.data !== "b" && g.data !== "wall") continue; const dx = bx - ax, dz = bz - az, ex = g.bx - g.ax, ez = g.bz - g.az, d = dx * ez - dz * ex; if (Math.abs(d) < 1e-9) continue; const u = ((g.ax - ax) * ez - (g.az - az) * ex) / d, v = ((g.ax - ax) * dz - (g.az - az) * dx) / d; if (u >= 0 && u <= 1 && v >= 0 && v <= 1) return true; } return false; };
    const blocks = [[-68, -5.5], [4.6, 73.2], [85.1, 172.4], [194.9, 342.9], [352.8, 408.9], [418.9, 508.8], [520.4, 555.3], [598.2, 658.1], [680.7, 703.4], [724.5, 824.1], [986.9, 1137], [1162.5, 1204.5], [1215.5, 1278.1]], north = [], south = [], road = [];
    for (const [a, b] of blocks) for (let s = a + 0.5; s < b; s += 1) if (!cross(P(s, -4), P(s, -13))) north.push(+s.toFixed(1));
    for (let s = 621; s < 1060; s += 1) if (!cross(P(s, 12), P(s, 24))) south.push(s);
    for (let s = -100; s < 1290; s += 1) if (cross(P(s, 0.5), P(s, 5.5)) || cross(P(s, 3), P(s + 1, 3))) road.push(s);
    const push = async (from, to) => { const [x, z] = P(...from), [u, v] = P(...to), th = Math.atan2(u - x, z - v); Object.assign(car, { x, z, th, ph: th, v: 0, steer: 0, crashes: 0 });
      const t0 = performance.now(); while (performance.now() - t0 < 5000 && !car.crashes && Math.hypot(car.x - u, car.z - v) > 2) { car.v = 8; car.th = car.ph = th; await new Promise((r) => setTimeout(r, 30)); } return { crashes: car.crashes, touch: car.touch, left: +Math.hypot(car.x - u, car.z - v).toFixed(1) }; };
    const stop = {}, clear = {}; for (const [k, a, b] of [["arcade", [760, 0], [760, -14]], ["corner", [824, 2], [819, -12]], ["square", [592, -18], [592, -36]], ["regina", [570, -20], [548, -20]], ["museum", [700, 10], [700, 24]], ["gate", [813.9, 10], [813.9, 24]], ["richelieu", [901, 10], [901, 24]], ["court lobby", [945.5, 10], [945.5, 24]], ["last pavilion", [1043, 10], [1043, 24]]]) stop[k] = await push(a, b);
    for (const s of [821.4, 829.3, 836.9, 844.8]) clear[s] = await push([s, 9], [s, 30]);
    return { north, south, road, stop, clear };
  });
  console.log(JSON.stringify(out, null, 1).replace(/\n\s+(-?\d)/g, " $1").replace(/\{\s+/g, "{ ").replace(/,\n\s+"(touch|left)/g, ', "$1'));
  assert.deepEqual(out.north, [], "gaps in the arcades"); assert.ok(out.south.every((s) => [821.4, 829.3, 836.9, 844.8].some((c) => Math.abs(s - c) < 2.6) && out.south.length < 25), "gap in the Louvre front"); assert.deepEqual(out.road, [], "something stands in the road");
  for (const [k, v] of Object.entries(out.stop)) assert.ok(v.crashes > 0 && /^b /.test(v.touch), k + " did not stop the car"); for (const [k, v] of Object.entries(out.clear)) assert.equal(v.crashes, 0, "passage blocked at " + k);
});
