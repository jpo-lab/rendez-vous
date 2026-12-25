// What the damp avenue costs, part by part, High at 2268 x 1290. Run alone. Usage: PAGE=_road.html node test/road-cost.mjs
import { offlineGame } from "./offline.mjs";
const V = { kerb: [48.8667, 2.3341, 0.75, 350, 4], garnier: [48.869244, 2.33294, 0.75, 344, 5], back: [48.868, 2.33347, 0.75, 160, 5] };
await offlineGame("high", async (page) => {
  await page.setViewport({ width: 1512, height: 860, deviceScaleFactor: 1.5 });
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  for (const n in V) console.log(n.padEnd(8), JSON.stringify(await page.evaluate(async (v) => {
    const { R, lookFrom } = window.__rdv; R.lockResolution = true; R.renderer.setPixelRatio(1.5); R.composer.setPixelRatio(1.5); R.resize(); lookFrom(...v); await new Promise((r) => setTimeout(r, 1500));
    const gl = R.renderer.getContext(), px = new Uint8Array(4), sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const set = { all: () => {}, dry: () => (R.wet = false), noShade: () => (R.ao.enabled = false) }, t = {};
    for (let r = 0; r < 9; r++) for (const k in set) { R.wet = true; R.ao.enabled = true; set[k](); R.render(0.001, 0); sync(); const s = performance.now(); for (let i = 0; i < 24; i++) R.render(0.001, 0); sync(); (t[k] ||= []).push((performance.now() - s) / 24); }
    R.wet = true; R.ao.enabled = true; return Object.fromEntries(Object.entries(t).map(([k, a]) => [k, +a.sort((x, y) => x - y)[4].toFixed(2)]));
  }, V[n])));
});
