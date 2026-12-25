// Frame times on High at Place Vendôme and behind the Opéra. Run alone: nothing else may use the graphics chip.
import { offlineGame } from "./offline.mjs";
await offlineGame("high", async (page) => {
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  console.log(JSON.stringify(await page.evaluate(async () => {
    const { R, lookFrom, unproject } = window.__rdv, out = {}; R.lockResolution = true;
    const C = [1425.8, 948.25], P = (x, z) => [C[0] + x, C[1] + z]; for (const [name, a, b, pitch] of [["square from Rue de Castiglione", P(-26, 44), P(0, 0), 6], ["square from Rue de la Paix", P(27, -43), P(0, 0), 6], ["west corner", P(-48, 6), P(-80, 20), 8], ["down Rue de la Paix", P(66, -92), P(0, 0), 4], ["back of the Opéra", [1555.3, 311], [1578.2, 390.4], 8]]) {
      lookFrom(...unproject(...a), 1.2, (Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180) / Math.PI, pitch); await new Promise((r) => setTimeout(r, 2500));
      const t = []; await new Promise((done) => { let last = 0; const f = (now) => { if (last) t.push(now - last); last = now; t.length < 300 ? requestAnimationFrame(f) : done(); }; requestAnimationFrame(f); }); t.sort((x, y) => x - y);
      const gl = R.renderer ? R.renderer.getContext() : document.querySelector("canvas").getContext("webgl2"), px = new Uint8Array(4), g = []; for (let i = 0; i < 40; i++) { const s = performance.now(); R.render(0.016, 0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); g.push(performance.now() - s); } g.sort((x, y) => x - y);
      out[name] = { fps: +(1000 / t[150]).toFixed(0), slowest5pc: +t[285].toFixed(1), frameMs: +g[20].toFixed(1), calls: R.calls, mtris: +(R.tris / 1e6).toFixed(2) }; } return out;
  }), null, 1));
});
