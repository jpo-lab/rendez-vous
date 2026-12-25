// Frame times on High on the Caulaincourt bridge, Avenue Junot and at the Moulin de la Galette. Run alone: nothing else may use the graphics chip.
import { offlineGame } from "./offline.mjs";
await offlineGame("high", async (page) => {
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  console.log(JSON.stringify(await page.evaluate(async () => {
    const { R, lookFrom, unproject } = window.__rdv, w = (x, z) => [x, z], out = {}; R.lockResolution = true;
    for (const [name, a, b, pitch] of [["bridge", w(1545, -1067), w(1640, -1160), 1], ["Avenue Junot", w(1873, -1390), w(1884, -1356), 4], ["Place Marcel-Aymé", w(2010, -1301), w(2050, -1283), 2], ["mill", w(1998, -1250), w(1990, -1266), 12]]) {
      lookFrom(...unproject(...a), 1.2, (Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180) / Math.PI, pitch); await new Promise((r) => setTimeout(r, 2500));
      const t = []; await new Promise((done) => { let last = 0; const f = (now) => { if (last) t.push(now - last); last = now; t.length < 300 ? requestAnimationFrame(f) : done(); }; requestAnimationFrame(f); }); t.sort((x, y) => x - y);
      const gl = R.renderer ? R.renderer.getContext() : document.querySelector("canvas").getContext("webgl2"), px = new Uint8Array(4), g = []; for (let i = 0; i < 40; i++) { const s = performance.now(); R.render(0.016, 0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); g.push(performance.now() - s); } g.sort((x, y) => x - y);
      out[name] = { fps: +(1000 / t[150]).toFixed(0), slowest5pc: +t[285].toFixed(1), frameMs: +g[20].toFixed(1), calls: R.calls, mtris: +(R.tris / 1e6).toFixed(2) }; } return out;
  }), null, 1));
});
