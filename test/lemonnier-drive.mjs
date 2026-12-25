// The underpass of Avenue du Général Lemonnier below the Tuileries: through it both ways at three speeds, stopping, reversing and turning
// inside, its walls, portals and parapets, the garden above and the streets past both mouths. Run alone.
// Usage: node test/lemonnier-drive.mjs [through|slow|inside|walls|above|parapets] (one part, about a minute each on a quiet Mac; without a word all of them)
import assert from "node:assert/strict";
import { offlineGame } from "./offline.mjs";
import { LEMONNIER, LEN, RAMPS, at, rampAt, west, east, road } from "../src/lemonnier.js";
assert.ok(LEMONNIER, "the tunnel is switched off in src/lemonnier.js");
const only = process.argv[2], S = (u, v) => rampAt(RAMPS[0], u, v), N = (u, v) => rampAt(RAMPS[1], u, v), tab = (o) => { for (const [k, v] of Object.entries(o)) console.log(k.padEnd(26), JSON.stringify(v)); };
const lane = (o) => [[1472, 1678], S(62, o), S(40, o), S(4, o), at(4, o), at(LEN / 2, Math.min(o, 1)), at(LEN - 4, o), N(4, o), N(40, o), N(58, o)];
const south = [N(58, 4.5), N(40, 4.5), N(4, 4.6), at(LEN - 6, 4.6), at(128, 6.5), at(94, 7.8), at(80, 10), at(67, 15), at(55, 14.3), at(42, 9.8), at(24, 6.6), at(4, 4.6), S(4, 4.6), S(40, 4.5), S(62, 4)];
await offlineGame("low", async (page) => {
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  await page.evaluate(() => {
    const { car, traffic } = window.__rdv; for (const c of traffic.cars.splice(0)) c.mesh.visible = false; const head = (a, b) => Math.atan2(b[0] - a[0], -(b[1] - a[1])), frame = () => new Promise(requestAnimationFrame);
    // the lane south passes east of the traffic island (IGN)
    // drives through the points at one speed and watches every picture: hits, heights, and the worst jump beyond what an 11 per cent slope explains
    window.push = async (pts, speed, { y = null, back = false, keep = false } = {}) => {
      const th = head(pts[0], pts[1]) + (back ? Math.PI : 0); if (!keep) { Object.assign(car, { x: pts[0][0], z: pts[0][1], th, ph: th, v: 0, steer: 0, crashes: 0, yx: 1e9, touch: "", lift: 0 }); if (y !== null) Object.assign(car, { y, yx: pts[0][0], yz: pts[0][1] }); } car.crashes = 0; await frame(); await frame();
      let ymin = 1e9, ymax = -1e9, jump = 0, where = null, levels = car.under ? "u" : "s", p = [car.x, car.z, car.y], done = true;
      for (let i = 1; i < pts.length; i++) { const [u, v] = pts[i], a = pts[i - 1], t0 = performance.now(), far = Math.hypot(u - a[0], v - a[1]); let gone = false;
        while (performance.now() - t0 < 2500 + (far / speed) * 1300 && !car.crashes && !(gone = (u - car.x) * (u - a[0]) + (v - car.z) * (v - a[1]) <= 0)) { car.v = back ? -speed : speed; car.th = car.ph = head([car.x, car.z], [u, v]) + (back ? Math.PI : 0); await frame();
          const d = Math.hypot(car.x - p[0], car.z - p[1]), j = Math.abs(car.y - p[2]) - 0.11 * d; if (d < 15 && j > jump) { jump = j; where = [Math.round(car.x), Math.round(car.z)]; } p = [car.x, car.z, car.y]; ymin = Math.min(ymin, car.y); ymax = Math.max(ymax, car.y); const l = car.under ? "u" : "s"; if (levels.at(-1) !== l) levels += l; }
        if (!gone) { done = false; break; } }
      return { arrived: done, hits: car.crashes, touch: car.touch || undefined, ymin: +ymin.toFixed(2), ymax: +ymax.toFixed(2), jump: +jump.toFixed(3), where: jump > 0.05 ? where : undefined, levels, at: [+car.x.toFixed(1), +car.z.toFixed(1)] }; };
  });
  const push = (pts, v, o) => page.evaluate((p, v, o) => window.push(p, v, o), pts, v, o), car = () => page.evaluate(() => { const { car } = window.__rdv; return { x: +car.x.toFixed(1), z: +car.z.toFixed(1), y: +car.y.toFixed(2), v: +car.v.toFixed(1), under: car.under, hits: car.crashes }; }), key = async (k, ms) => { await page.keyboard.down(k); await new Promise((r) => setTimeout(r, ms)); await page.keyboard.up(k); };
  if (!only || only === "through" || only === "slow") { const t = {}, all = !only || only === "through";
    if (only !== "through") { t["north at 6, down"] = await push([S(47, -1.7), S(4, -1.7), at(16, -1.7)], 6); t["north at 6, up"] = await push([at(LEN - 16, -1.7), N(4, -1.7), N(48, -1.7)], 6, { y: 29.3 }); t["south at 6, down"] = await push([N(48, 4.5), N(4, 4.6), at(LEN - 16, 4.6)], 6); t["south at 6, up"] = await push([at(16, 5), S(4, 4.6), S(47, 4.5)], 6, { y: 29.3 }); }
    if (all) for (const v of [14, 33]) { t["north at " + v] = await push(lane(-1.7), v); t["south at " + v] = await push(south, v); }
    if (all) {
    t["north, left lane"] = await push(lane(-4.7), 20); t["north, right lane"] = await push(lane(1.3), 20);
    t["north, along the kerb W"] = await push([S(30, -5.4), S(2, -5.4), at(3, -5.3), at(25, -5)], 12); t["south, along the kerb E"] = await push([N(30, 5.4), N(2, 5.4), at(LEN - 3, 5.3), at(LEN - 25, 6)], 12);
    t["north, slanting in"] = await push([S(26, 5), S(1, 0.5), at(14, -4)], 16); t["south, slanting in"] = await push([N(26, -5), N(1, 0), at(LEN - 14, 3.5)], 16); }
    tab(t); for (const [k, x] of Object.entries(t)) { assert.ok(x.arrived && !x.hits, k + ": blocked"); assert.ok(x.jump <= 0.05, k + ": jump of " + x.jump + " m"); assert.ok(x.ymax < 35.6 && x.ymin < 31, k + ": wrong level"); assert.ok(["sus", "su", "us"].includes(x.levels), k + ": changed level " + x.levels); } }
  const low = { y: 29.2 };
  if (!only || only === "inside") { const t = {};
    t["reverse out south"] = await push([at(60, -1.7), at(3, -1.7), S(4, -1.7), S(44, -1.7)], 7, { ...low, back: true }); t["reverse out north"] = await push([at(110, 1), at(LEN - 3, 1), N(4, 1), N(44, 1)], 7, { ...low, back: true });
    t["turn round, to the south"] = await push([at(20, -3), at(80, -3), at(88, -2), at(92, 1.5), at(92, 6), at(88, 9), at(80, 11), at(67, 15), at(55, 14.3), at(42, 9.8), at(24, 6.6), at(4, 4.6), S(20, 4.6)], 7, low);
    t["round the island"] = await push([at(40, 5.5), at(47, 9), at(54, 18), at(62, 21), at(70, 17), at(76, 11), at(84, 8), at(100, 6)], 7, low);
    tab(t); for (const [k, x] of Object.entries(t)) { assert.ok(x.arrived && !x.hits, k + ": blocked"); assert.ok(x.jump <= 0.05, k + ": jump"); }
    // with the player's own keys: brake to a stop, reverse, and the reset key
    await push([at(20, -1.7), at(40, -1.7)], 12, low); await key("KeyS", 2600); const rev = await car(); await key("KeyR", 60); await new Promise((r) => setTimeout(r, 300)); const reset = await car(); await key("KeyW", 1200); const go = await car(); tab({ "keys: brake, reverse": rev, "keys: reset inside": reset, "keys: off again": go });
    assert.ok(rev.v < 0 && rev.under && reset.under && go.under && go.v > 2, "the keys inside the tunnel"); }
  if (!only || only === "walls") {
    const hit = { west: [at(30, 0), at(33, -12)], east: [at(30, 0), at(33, 18)], "west, fast": [at(100, 0), at(125, -14)], "east, fast": [at(100, 0), at(125, 24)], "hall, end": [at(76, 12), at(64, 36)], "hall, south": [at(56, 17), at(38, 24)], pillar: [at(76, 9.5), at(48, 11.3)], "south portal, west corner": [S(10, -3), at(6, -10)], "south portal, east corner": [S(10, 3), at(6, 10)], "north portal, west corner": [N(10, -3), at(LEN - 6, -10)], "north portal, east corner": [N(10, 3), at(LEN - 6, 10)],
      "south ramp, west wall": [S(25, 0), S(20, -12)], "south ramp, east wall": [S(25, 0), S(20, 12)], "north ramp, west wall": [N(25, 0), N(20, -12)], "north ramp, east wall": [N(25, 0), N(20, 12)], "ramp wall, top end": [S(38, 0), S(37, 12)] };
    const h = {}; for (const [k, p] of Object.entries(hit)) h[k] = await push(p, k.includes("fast") ? 28 : 9, /portal|ramp/.test(k) ? {} : low);
    tab(h); for (const [k, x] of Object.entries(h)) assert.ok(x.hits > 0 && x.ymax < 33.7, k + " did not stop the car"); }
  if (!only || only === "above") { const a = {};
    for (const s of [32, 45, 60, 84, 100, 140]) { a["over it east, s " + s] = await push([at(s, -11), at(s, 14)], 9); a["over it west, s " + s] = await push([at(s, 14), at(s, -11)], 9); }
    a["along its line"] = await push([at(LEN - 8, 5), at(8, 5)], 22); a["along its line, slowly"] = await push([at(60, -3), at(100, -3)], 5);
    const past = { "quay westwards": await push([[1484, 1691], [1477, 1685], [1469, 1679], [1435, 1661], [1405, 1650]], 14), "quay eastwards": await push([[1477, 1685], [1486, 1692], [1505, 1699], [1518, 1704]], 14), "Rivoli westwards": await push([[1662, 1383], [1625, 1366], [1585, 1346]], 14), "across its south end": await push([S(62, 7), S(62, -8)], 7), "across its north end": await push([N(54, 6), N(54, -7)], 7) };
    tab(a); tab(past); for (const [k, x] of Object.entries({ ...a, ...past })) { assert.ok(x.arrived && !x.hits, k + ": blocked"); assert.ok(x.jump <= 0.05, k + ": jump of " + x.jump); assert.equal(x.levels, "s", k + ": went below"); } for (const [k, x] of Object.entries(a)) assert.ok(x.ymin > 34.6, k + ": sank to " + x.ymin); }
  if (!only || only === "parapets") {
    const stop = { "parapet S, west": [S(20, -15), S(18, 0)], "parapet S, east": [S(20, 15), S(18, 0)], "parapet N, west": [N(20, -15), N(18, 0)], "parapet N, east": [N(20, 15), N(18, 0)], "parapet S, west, fast": [S(12, -18), S(9, 0)], "parapet N, east, fast": [N(14, 26), N(11, 0)], "over the south portal": [at(16, 0), S(12, 0)], "over the north portal": [at(LEN - 16, 3), N(12, 3)], "south portal, corner": [at(9, -10), S(6, -4)], "north portal, corner": [at(LEN - 9, 10), N(6, 4)] };
    const h = {}; for (const [k, p] of Object.entries(stop)) h[k] = await push(p, k.includes("fast") ? 30 : 9);
    tab(h); for (const [k, x] of Object.entries(h)) assert.ok(x.hits > 0 && x.ymin > 33.4 && x.levels === "s", k + " did not stop the car");
    const r = {}; for (const [k, p] of Object.entries({ "start over it": at(84, 0), "start at the mouth": at(1, 0), "start on the ramp": S(20, 0) })) { await page.evaluate(([x, z]) => Object.assign(window.__rdv.car, { x, z, v: 0, yx: 1e9 }), p); await new Promise((q) => setTimeout(q, 200)); r[k] = await car(); await key("KeyR", 60); await new Promise((q) => setTimeout(q, 300)); r[k + ", then reset"] = await car(); }
    tab(r); assert.ok(r["start over it"].y > 34.8 && r["start at the mouth"].y > 34.6, "a start over the tunnel lands in it"); for (const [k, x] of Object.entries(r)) if (/reset/.test(k)) assert.ok(!x.under, k); }
});
console.log("passed", only || "all parts");
