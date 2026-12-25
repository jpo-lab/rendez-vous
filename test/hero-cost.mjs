// What the player's Mercedes costs: the view from behind with and without it, taken in turns. Run alone. node test/hero-cost.mjs
import { offlineGame } from "./offline.mjs";
await offlineGame("high", async (page) => {
  await page.setViewport({ width: 1512, height: 860, deviceScaleFactor: 1.5 }); await page.click("[data-view=chase]"); await page.evaluate(() => window.__rdv.start("Avenue de l’Opéra")); await page.waitForFunction(() => window.__rdv.game.state === "drive"); await new Promise((r) => setTimeout(r, 1500));
  console.log(await page.evaluate(() => {
    const { R, hero } = window.__rdv; R.lockResolution = true; R.renderer.setPixelRatio(1.5); R.composer.setPixelRatio(1.5); R.resize();
    const gl = R.renderer.getContext(), px = new Uint8Array(4), sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), t = { with: [], without: [] };
    for (let k = 0; k < 14; k++) for (const on of [true, false]) { hero.group.visible = on; for (let i = 0; i < 8; i++) R.render(0.001, 0); sync(); const s = performance.now(); for (let i = 0; i < 24; i++) R.render(0.001, 0); sync(); t[on ? "with" : "without"].push((performance.now() - s) / 24); }
    const med = (a) => +a.sort((p, q) => p - q)[a.length >> 1].toFixed(2); return JSON.stringify({ with: med(t.with), without: med(t.without) }) + " ms a frame";
  }));
});
