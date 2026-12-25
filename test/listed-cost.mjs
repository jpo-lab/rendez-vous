// Frame times on High in front of the listed buildings. Run alone: nothing else may use the graphics chip.
import { offlineGame } from "./offline.mjs";
await offlineGame("high", async (page) => {
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  console.log(JSON.stringify(await page.evaluate(async () => {
    const { R, lookFrom, unproject } = window.__rdv, w = (x, z) => [x, z], out = {}; R.lockResolution = true;
    for (const [name, a, b, pitch] of [["Hôtel du Louvre", w(1858, 1465), w(1881, 1447), 8], ["Up Avenue de l'Opéra", w(1790, 1180), w(1660, 620), 2], ["Place de l'Opéra", w(1652, 560), w(1690, 306), 4], ["Galeries Lafayette", w(1691, 352), w(1684, 306), 8], ["Rue Royale and La Madeleine", w(888, 1040), w(1036, 716), 2], ["Place de la Madeleine", w(1022, 748), w(1038, 712), 8], ["Boulevard de Clichy", w(1604, -902), w(1585, -917), 3]]) {
      lookFrom(...unproject(...a), 1.2, (Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180) / Math.PI, pitch); await new Promise((r) => setTimeout(r, 2500));
      const t = []; await new Promise((done) => { let last = 0; const f = (now) => { if (last) t.push(now - last); last = now; t.length < 300 ? requestAnimationFrame(f) : done(); }; requestAnimationFrame(f); }); t.sort((x, y) => x - y);
      const gl = R.renderer ? R.renderer.getContext() : document.querySelector("canvas").getContext("webgl2"), px = new Uint8Array(4), g = []; for (let i = 0; i < 40; i++) { const s = performance.now(); R.render(0.016, 0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); g.push(performance.now() - s); } g.sort((x, y) => x - y);
      out[name] = { fps: +(1000 / t[150]).toFixed(0), slowest5pc: +t[285].toFixed(1), frameMs: +g[20].toFixed(1), calls: R.calls, mtris: +(R.tris / 1e6).toFixed(2) }; } return out;
  }), null, 1));
});
