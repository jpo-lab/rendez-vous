// Check the two menu starts with real keyboard input and ordinary traffic.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { offlineGame } from "./offline.mjs";

mkdirSync("shots/check", { recursive: true });
for (const [query, label, heading, distance] of [
  ["Rohan", "Rue de Rohan", 23, 37],
  ["Opera", "Avenue de l’Opéra", 344, 125],
]) {
  await offlineGame("medium", async page => {
    await page.evaluate(n => window.__rdv.start(n), label);
    await page.waitForFunction(() => window.__rdv.game.state === "drive");
    const start = await page.evaluate(() => {
      const { game, car } = window.__rdv;
      return [game.mode, game.startAt.label, Math.round(car.th*180/Math.PI), car.crashes];
    });
    assert.deepEqual(start, ["free", label, heading, 0]);
    await page.keyboard.down("ArrowUp");
    await page.waitForFunction(m => {
      const { car, game } = window.__rdv;
      return car.crashes || Math.hypot(car.x-game.startAt.x, car.z-game.startAt.z) >= m;
    }, { timeout: 20000 }, distance);
    await page.keyboard.up("ArrowUp");
    const result = await page.evaluate(() => {
      const { car, game } = window.__rdv;
      return { metres: Math.round(Math.hypot(car.x-game.startAt.x, car.z-game.startAt.z)),
        crashes: car.crashes, lastContact: car.touch };
    });
    console.log(label, result);
    assert.equal(result.crashes, 0);
    assert.ok(result.metres >= distance);
    if (query === "Opera") {
      // Detail checks above bumper level, plus the two bespoke businesses.
      for (const [name, ...view] of [
        ["balconies",48.86429,2.33509,2.8,306,17],
        ["cafe",48.86315,2.33548,2.3,248,13],
        ["royal",48.86651,2.33414,2.8,205,16],
        ["st-roch",48.865406,2.332305,2,293,2],
        ["bread",48.847068,2.33147,2,191,3],
      ]) {
        await page.evaluate(args => {
          window.__rdv.lookFrom(...args);
          document.querySelector("#flyhelp").style.display = "none";
        }, view);
        await new Promise(resolve => setTimeout(resolve,1200));
        await page.screenshot({ path: "shots/check/front-" + name + ".png" });
      }
    }
  });
}
