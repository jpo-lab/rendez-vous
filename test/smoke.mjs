import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { offlineGame } from "./offline.mjs";

mkdirSync("shots/check", { recursive: true });
await offlineGame("medium", async page => {
  const shot = name => page.screenshot({ path: "shots/check/" + name + ".png" });
  const drive = () => page.waitForFunction(() => window.__rdv.game.state === "drive");
  const view = () => page.evaluate(() => {
    const { car, R, hero } = window.__rdv;
    const p = R.camera.position;
    return { mercedes: hero.group.visible, offset: (p.x - car.x) * Math.sin(car.th) - (p.z - car.z) * Math.cos(car.th) };
  });
  await page.waitForSelector("[data-view=bumper].on");
  await shot("menu");
  await page.click("[data-gb=manual]");
  await page.click("[data-mode=guided]");
  await drive();
  const front = await view();
  assert.ok(!front.mercedes && front.offset > 2);
  await page.keyboard.down("ArrowUp");
  await page.waitForFunction(() => window.__rdv.car.v > 5);
  await page.keyboard.up("ArrowUp");
  for (const [key, gear] of [["ControlLeft", 1], ["ShiftLeft", 2], ["KeyE", 3], ["ControlLeft", 2], ["KeyQ", 1]]) {
    await page.keyboard.press(key);
    await page.waitForFunction(g => window.__rdv.car.gear + 1 === g && window.__rdv.car.shiftT === 0, {}, gear);
    assert.equal(await page.evaluate(() => window.__rdv.car.steer), 0);
  }
  console.log("Guided bumper, rolling start in 2nd, manual 1-2-3-2-1 passed");
  await page.keyboard.down("ArrowDown");
  await page.waitForFunction(() => window.__rdv.car.v < -2 && document.querySelector("#gear").textContent === "R");
  await page.keyboard.up("ArrowDown");
  assert.ok((await view()).offset < -2);
  await shot("reverse");
  console.log("Bumper reverse passed");
  await page.reload();
  await page.waitForSelector("body.ready", { timeout: 180000 });
  await page.click("[data-view=chase]");
  await page.click("[data-gb=auto]");
  await page.evaluate(() => window.__rdv.start("Rue Madame"));
  await drive();
  const start = await page.evaluate(() => {
    const { game, car, world } = window.__rdv;
    return [game.mode, game.startAt.label, world.nearestRoad(car.x, car.z).road.label];
  });
  assert.deepEqual(start, ["free", "Rue Madame", "Rue Madame"]);
  await page.keyboard.down("ArrowUp");
  await page.waitForFunction(() => window.__rdv.car.v > 3);
  await page.keyboard.up("ArrowUp");
  const rear = await view();
  assert.ok(rear.mercedes && rear.offset < -3);
  await shot("mercedes");
  console.log("Named start, free drive and Mercedes passed", start, rear);
  const heading = () => page.$eval("#heading", el => el.textContent);
  const forward = await heading();
  await page.keyboard.down("ArrowDown");
  await page.waitForFunction(() => window.__rdv.car.v < -2);
  await page.keyboard.up("ArrowDown");
  assert.equal(await heading(), forward);
  assert.equal(await page.$eval("#revhint", el => el.textContent), "REVERSE");
  assert.ok((await view()).offset < -3);
  console.log("Chase reverse and compass passed");
});
