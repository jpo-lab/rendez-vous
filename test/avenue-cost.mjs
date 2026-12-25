// Real cost of a frame on Avenue de l'Opéra, High. Run alone: nothing else may use the graphics chip. BIG=1 measures at 2268 x 1290.
// `ms` = 24 frames drawn back to back, then waited for, so the screen's 60 Hz does not hide the cost (a single timed frame reads about 16.7 whatever it does).
import { offlineGame } from "./offline.mjs";
const V = { south: [48.864461, 2.335004, 0.75, 339, 6], boutiques: [48.865654, 2.334442, 0.75, 36, 6], kerb: [48.8667, 2.3341, 0.75, 350, 4], corner: [48.867465, 2.33371, 0.75, 311, 8], garnier: [48.869244, 2.33294, 0.75, 344, 5], back: [48.868, 2.33347, 0.75, 160, 5] };
await offlineGame("high", async (page) => {
  if (process.env.BIG) await page.setViewport({ width: 1512, height: 860, deviceScaleFactor: 1.5 });
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  const out = {};
  for (const n in V) out[n] = await page.evaluate(async (v, big) => {
    const { R, lookFrom } = window.__rdv; R.lockResolution = true; if (big) { R.renderer.setPixelRatio(1.5); R.composer?.setPixelRatio?.(1.5); R.resize(); } lookFrom(...v); await new Promise((r) => setTimeout(r, 1500));
    const gl = R.renderer.getContext(), px = new Uint8Array(4), sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), t = [], tri = [];
    for (let k = 0; k < 24; k++) R.render(0.001, 0); sync();
    for (let r = 0; r < 7; r++) { const s = performance.now(); for (let i = 0; i < 24; i++) { R.render(0.001, 0); if (r === 0) tri.push([R.calls, R.tris]); } sync(); t.push((performance.now() - s) / 24); }
    t.sort((a, b) => a - b); const mean = (k) => tri.reduce((a, b) => a + b[k], 0) / tri.length;
    return { ms: +t[3].toFixed(1), calls: Math.round(mean(0)), mtris: +(mean(1) / 1e6).toFixed(2), size: gl.drawingBufferWidth + "x" + gl.drawingBufferHeight };
  }, V[n], !!process.env.BIG);
  for (const n in out) console.log(n.padEnd(10), JSON.stringify(out[n]));
});
