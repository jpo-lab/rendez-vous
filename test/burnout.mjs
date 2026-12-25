// Handbrake and accelerator together: smoke, steam, spinning rear wheels, black marks; neither key alone may smoke. Pictures from behind and from the bumper.
// node test/burnout.mjs [label] [chase|bumper]  -> shots/check/burnout-<label>/*.jpg
import assert from "node:assert/strict"; import { mkdirSync } from "node:fs"; import { offlineGame } from "./offline.mjs"; import { project } from "../src/data.js";
const dir = new URL("../shots/check/burnout-" + (process.argv[2] || "now") + "/", import.meta.url).pathname; mkdirSync(dir, { recursive: true });
await offlineGame("high", async (page) => {
  const wait = (s) => new Promise((r) => setTimeout(r, s * 1000)), snap = (n) => page.screenshot({ path: dir + n + ".jpg", type: "jpeg", quality: 88 }), now = () => page.evaluate(() => { const { car, smoke, skids } = window.__rdv; return { v: +car.v.toFixed(2), spin: +(car.spin || 0).toFixed(2), puffs: smoke.count, heat: +smoke.heat.toFixed(2), marks: skids.count, x: car.x, z: car.z, wheel: car.wheel, rear: car.wheelR || 0 }; });
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive", { timeout: 30000 }); await wait(0.5);
  const [x, z] = project(48.86752, 2.33352), th = (322 * Math.PI) / 180; await page.evaluate((o) => Object.assign(window.__rdv.car, o), { x, z, th, ph: th, v: 0 }); await wait(2.5); // Avenue de l'Opéra, in daylight
  const down = (k) => page.keyboard.down(k), up = (k) => page.keyboard.up(k);
  await down("ArrowUp"); await wait(1.5); let a = await now(); assert.equal(a.puffs, 0, "smoke from the accelerator alone"); await up("ArrowUp"); // 1. accelerator alone
  await down("Space"); await wait(2.5); a = await now(); assert.equal(a.puffs, 0, "smoke from the handbrake alone"); assert.ok(Math.abs(a.v) < 0.1, "still moving " + JSON.stringify(a)); // 2. handbrake alone
  for (const view of process.argv[3] ? [process.argv[3]] : ["chase", "bumper"]) { // 3. both
await page.evaluate((v) => document.querySelector(`[data-view=${v}]`).click(), view); await wait(1.2);
    const b = await now(); await down("ArrowUp"); await wait(0.5); await snap(view + "-1-start"); await wait(1.6); await snap(view + "-2-full"); const c = await now(); console.log(view, JSON.stringify(b), JSON.stringify(c));
    assert.ok(c.spin > 0.9 && c.puffs > 50 && c.heat > 0.5, "no smoke"); assert.ok(c.v < 4 && c.v > 0, "should creep"); assert.ok(c.rear - b.rear > (c.wheel - b.wheel) + 15, "rear wheels should spin");
    await up("ArrowUp"); await wait(1.3); await snap(view + "-3-steam"); const e = await now(); console.log(" after letting go", JSON.stringify(e)); assert.ok(e.spin < 0.05 && e.puffs > 0, "steam should stay a while"); await wait(7.5); assert.equal((await now()).puffs, 0, "never clears"); }
  await up("Space"); console.log("burnout: all fine");
});
