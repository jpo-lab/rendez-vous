// Frame time from the tunnel start to Avenue Foch, with a finish-the-drawing readback. About 35 s. Run alone, on mains power.
import { offlineGame } from "./offline.mjs";
await offlineGame("high", async (page) => {
  await page.click("[data-mode=guided]");
  await page.waitForFunction(() => window.__rdv.game.state === "drive");
  console.log(JSON.stringify(await page.evaluate(async () => {
    const { R, car, traffic } = window.__rdv, gl = R.renderer ? R.renderer.getContext() : document.querySelector("canvas").getContext("webgl2"), px = new Uint8Array(4), out = {}; R.lockResolution = true; for (const c of traffic.cars.splice(0)) c.mesh.visible = false;
    for (const [k, x, z, d] of [["start", -2893, 805, 35], ["mouth", -2843, 734.7, 36], ["slip road", -2787, 677, 36], ["underpass", -2690, 528, 35], ["square", -2632, 538, 49], ["Avenue Foch", -2498, 474, 80]]) {
      const th = (d * Math.PI) / 180; Object.assign(car, { x, z, th, ph: th, v: 0, yx: 1e9 }); await new Promise((r) => setTimeout(r, 1500));
      const fps = await new Promise((r) => { let n = 0, a = performance.now(); const f = () => { n++; const t = performance.now() - a; if (t > 2000) r(Math.round((n * 1000) / t)); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
      const t = []; for (let i = 0; i < 40; i++) { const a = performance.now(); R.render(0.016, 0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - a); }
      t.sort((a, b) => a - b); out[k] = { fps, median: +t[20].toFixed(1), slow: +t[36].toFixed(1), Mtri: +(R.tris / 1e6).toFixed(2), calls: R.calls };
    }
    return out;
  }), null, 1).replace(/\n\s{2,}/g, " "));
});
