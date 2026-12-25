// Does the picture stay sharp when the computer cannot keep up? Tells the game that its frames are late, then on time, and follows
// the sharpness and the frame rate it chooses: node test/sharpness.mjs
import assert from "node:assert/strict"; import { offlineGame } from "./offline.mjs";
await offlineGame("high", async (page) => {
  await page.setViewport({ width: 640, height: 360, deviceScaleFactor: 2 }); await page.reload(); await page.waitForFunction(() => document.body.classList.contains("ready"), { timeout: 60000 }); // the game reads the screen when it starts
  const run = (work, dt, n) => page.evaluate((work, dt, n) => { const { R } = window.__rdv, seen = []; for (let i = 0; i < n; i++) { R.work = work; R.render(dt, 0); const s = R.renderer.getPixelRatio().toFixed(2) + (R.gap > 12 ? " slow and even" : ""); if (seen.at(-1) !== s) seen.push(s); } return seen; }, work, dt, n);
  const late = await run(5, 0.03, 700), worse = await run(5, 0.05, 400), fine = await run(5, 0.016, 5200);
  console.log("frames late:", late.join(" > ")); console.log("later still:", worse.join(" > ")); console.log("on time again:", fine.join(" > "));
  assert(late.every((s) => parseFloat(s) >= 1.2), "too soft while the lower rate would do"); assert(late.at(-1).includes("even")); assert.equal(fine.at(-1), "1.50");
});
