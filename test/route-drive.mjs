// The built-in test driver ignores moving traffic and stops short of parking.
// Check each run separately from a low-speed stop in the actual finish bay.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { offlineGame } from "./offline.mjs";

mkdirSync("shots/check", { recursive: true });
await offlineGame("low", async page => {
  await page.click("[data-mode=guided]");
  await page.waitForFunction(() => window.__rdv.game.state === "drive");
  const results = [];
  for (const speed of process.argv.includes("--parking") ? [] : (process.argv.find((a) => a.startsWith("--speeds="))?.slice(9).split(",").map(Number) ?? [17, 21, 23, 25])) {
    await page.evaluate(speed => {
      const { auto, car, route, game } = window.__rdv;
      const [x, z] = route[0], [u, v] = route[4], th = Math.atan2(u - x, z - v);
      Object.assign(car, { x, z, th, ph: th, prog: 0, v: 0, steer: 0, crashes: 0, lift: 0, shake: 0 });
      Object.assign(auto, { on: true, speed, scale: 240, done: false, log: [], stuckAt: -1, stuckT: 0 });
      game.t = 0;
    }, speed);
    await page.waitForFunction(() => window.__rdv.auto.done || window.__rdv.game.t > 1200, { timeout: 120000 });
    const result = await page.evaluate(() => {
      const { car, auto, spot } = window.__rdv;
      return { speed: auto.speed, done: auto.done, metresToBay: Math.round(Math.hypot(car.x - spot.x, car.z - spot.z)), log: auto.log };
    });
    console.log(JSON.stringify(result));
    results.push(result);
  }

  // Start on the parvis street centreline, 4.4 m back, roll south, then brake to a halt on the approach.
  await page.evaluate(() => {
    const { car, spot, auto, game } = window.__rdv;
    auto.on = false;
    Object.assign(car, { x: spot.x, z: spot.z - 4.4, th: spot.th, ph: spot.th, v: 3.5, steer: 0, crashes: 0 });
    game.t = 0;
  });
  const status = () => page.evaluate(() => {
    const { car, spot, game } = window.__rdv;
    return { x: car.x - spot.x, z: car.z - spot.z, speed: car.v, touch: car.touch, state: game.state };
  });
  await page.waitForFunction(() => {
    const { car, spot } = window.__rdv;
    return spot.z - car.z < 1.65;
  }, { timeout: 6000 }).catch(async e => { console.error(await status()); throw e; });
  await page.keyboard.down("Space");
  await page.waitForFunction(() => window.__rdv.game.state === "done", { timeout: 6000 }).catch(async e => { console.error(await status()); throw e; });
  await page.keyboard.up("Space");
  const parked = await page.evaluate(() => {
    const { car, spot } = window.__rdv;
    return { metres: Math.hypot(car.x - spot.x, car.z - spot.z), speed: car.v, crashes: car.crashes,
      verdict: document.querySelector("#fverdict").textContent };
  });
  console.log("Parking in isolation", parked);
  assert.ok(parked.metres < 2.2 && Math.abs(parked.speed) < 1.2 && !parked.crashes);
  assert.match(parked.verdict, /Parked facing/);
  await page.screenshot({ path: "shots/check/parking.png" });
  for (const run of results) {
    assert.ok(run.done && run.metresToBay < 30 && !run.log.some(e => e.what.startsWith("STUCK")));
    assert.ok(!run.log.some(e => Math.abs(e.at[0] - 48.886648) < 0.00012 && Math.abs(e.at[1] - 2.332624) < 0.00018));
  }
});
