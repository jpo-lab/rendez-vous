// What the headlights cost: the same view with and without them, taken in turns. Run alone. node test/headlights-cost.mjs
import { offlineGame } from "./offline.mjs";
await offlineGame("high", async (page) => {
  await page.setViewport({ width: 1512, height: 860, deviceScaleFactor: 1.5 }); await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  for (const [n, at] of Object.entries({ avenue: [48.8676, 2.33365, 340], rivoli: [48.8619, 2.3378, 296] })) console.log(n, await page.evaluate(async (lat, lon, deg) => {
    const { R, car, project, lights } = window.__rdv, [x, z] = project(lat, lon), th = (deg * Math.PI) / 180, wait = (ms) => new Promise((r) => setTimeout(r, ms)); R.lockResolution = true; R.renderer.setPixelRatio(1.5); R.composer.setPixelRatio(1.5); R.resize(); Object.assign(car, { x, z, th, ph: th, v: 0 }); await wait(1500);
    let spot; R.scene.traverse((o) => { if (o.isSpotLight) spot = o; }); const gl = R.renderer.getContext(), px = new Uint8Array(4), sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), t = { with: [], without: [] };
    for (let k = 0; k < 6; k++) for (const on of [true, false]) { spot.visible = on; for (let i = 0; i < 8; i++) R.render(0.001, 0); sync(); const s = performance.now(); for (let i = 0; i < 18; i++) R.render(0.001, 0); sync(); t[on ? "with" : "without"].push((performance.now() - s) / 18); }
    spot.visible = true; const med = (a) => +a.sort((p, q) => p - q)[a.length >> 1].toFixed(2); return JSON.stringify({ with: med(t.with), without: med(t.without) }) + " ms a frame";
  }, ...at));
});
