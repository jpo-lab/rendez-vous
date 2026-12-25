// What a full cloud of tyre smoke costs, in both views. Run alone: nothing else may use the graphics chip.
import { offlineGame } from "./offline.mjs"; import { project } from "../src/data.js";
await offlineGame("high", async (page) => {
  const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
  const measure = () => page.evaluate(async () => { const { R, smoke } = window.__rdv, t = [], g = []; await new Promise((done) => { let last = 0; const f = (now) => { if (last) t.push(now - last); last = now; t.length < 120 ? requestAnimationFrame(f) : done(); }; requestAnimationFrame(f); }); t.sort((a, b) => a - b);
    const gl = R.renderer ? R.renderer.getContext() : document.querySelector("canvas").getContext("webgl2"), px = new Uint8Array(4); for (let i = 0; i < 40; i++) { const s = performance.now(); R.render(0.016, 0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); g.push(performance.now() - s); } g.sort((a, b) => a - b);
    return { fps: +(1000 / t[60]).toFixed(0), slowest5pc: +t[114].toFixed(1), frameMs: +g[20].toFixed(1), puffs: smoke.count }; });
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive", { timeout: 30000 }); await page.evaluate(() => { window.__rdv.R.lockResolution = true; });
  const [x, z] = project(48.86752, 2.33352), th = (322 * Math.PI) / 180; await page.evaluate((o) => Object.assign(window.__rdv.car, o), { x, z, th, ph: th, v: 0 }); await wait(2.5); // Avenue de l'Opéra
  for (const view of ["chase", "bumper"]) { await page.evaluate((v) => document.querySelector(`[data-view=${v}]`).click(), view); await page.keyboard.down("Space"); await wait(1.5); const clear = await measure();
    await page.keyboard.down("ArrowUp"); await wait(3); const smoke = await measure(); await page.keyboard.up("ArrowUp"); await page.keyboard.up("Space"); console.log(view, "clear", JSON.stringify(clear), "smoke", JSON.stringify(smoke)); await wait(8); }
});
