// What the Opera's weathered stone costs on screen: whole frame, with and without it. Run alone.
import { offlineGame } from "./offline.mjs";
await offlineGame("high", async (page) => {
  await page.click("[data-mode=free]");
  await page.waitForFunction(() => window.__rdv.game.state === "drive");
  console.log(JSON.stringify(await page.evaluate(async () => {
    const { R, W, world, lookFrom, unproject } = window.__rdv, mats = (W || world).mats, gl = R.renderer ? R.renderer.getContext() : document.querySelector("canvas").getContext("webgl2");
    const [lat, lon] = unproject(1613.65 + 0.2728 * 40, 515.5 + 0.9621 * 40); lookFrom(lat, lon, 1.7, -15.8, 15); R.lockResolution = true;
    await new Promise((r) => setTimeout(r, 1500));
    const px = new Uint8Array(4), time = (n) => { const t = []; for (let i = 0; i < n; i++) { const a = performance.now(); R.render(0.016, 0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - a); } return +t.sort((x, y) => x - y)[n >> 1].toFixed(1); };
    const set = (on) => { for (const k of ["opStone", "opPlain"]) { mats[k].defines = { ...mats[k].defines }; if (on) delete mats[k].defines.CLEAN; else mats[k].defines.CLEAN = 1; mats[k].needsUpdate = true; } time(8); };
    const out = []; for (const on of [true, false, true, false]) { set(on); out.push([on ? "weathered" : "clean", time(25)]); } return out;
  })));
});
