// Frame time from the Carrousel garden to Place de la Concorde, with a finish-the-drawing readback. Run alone, on mains power.
import { offlineGame } from "./offline.mjs";
await offlineGame("high", async (page) => {
  await page.click("[data-mode=free]");
  await page.waitForFunction(() => window.__rdv.game.state === "drive");
  console.log(JSON.stringify(await page.evaluate(async () => {
    const { R, W, world, lookFrom, unproject } = window.__rdv, mats = (W || world).mats, gl = R.renderer ? R.renderer.getContext() : document.querySelector("canvas").getContext("webgl2");
    const o = [1896.66, 1666.79], uvw = (u, v) => [o[0] + 0.9322 * u - 0.362 * v, o[1] + 0.362 * u + 0.9322 * v]; R.lockResolution = true; const w = (s, t) => uvw(-523.8 - 0.99693 * s - 0.0783 * t, -18.7 - 0.0783 * s + 0.99693 * t);
    const px = new Uint8Array(4), out = {};
    for (const [k, u, v, hd, h] of [["arch west", -330, 3, 291, 1.2], ["arch east", -200, 3, 111, 1.2], ["basin", -40, 3, 291, 1.2], ["avenue", 80, 0, 291, 1.2], ["octagon back", 500, -4, 111, 1.2], ["Concorde", 600, 10, 111, 1.2]]) {
      const [lat, lon] = unproject(...w(u, v)); lookFrom(lat, lon, h, hd, h > 10 ? -20 : 4); await new Promise((r) => setTimeout(r, 1500));
      const fps = await new Promise((r) => { let n = 0, a = performance.now(); const f = () => { n++; const d = performance.now() - a; if (d > 2000) r(Math.round((n * 1000) / d)); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
      const t = []; for (let i = 0; i < 40; i++) { const a = performance.now(); R.render(0.016, 0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - a); }
      t.sort((x, y) => x - y); out[k] = { fps, median: +t[20].toFixed(1), slow: +t[36].toFixed(1), Mtri: +(R.tris / 1e6).toFixed(2), calls: R.calls };
    }
    return out;
  }), null, 1));
});
