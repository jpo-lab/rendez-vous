// Leaving out hidden city blocks (render.js, world.js) must never change the picture. Draws each view with and without that
// saving, in the same instant, and compares every pixel, shadows included. Usage: node test/same-picture.mjs [name ...]
import { offlineGame } from "./offline.mjs"; import assert from "node:assert/strict"; import { mkdirSync, writeFileSync } from "node:fs";
const VIEWS = [ // name, lat, lon, eye height (m), heading, pitch
  ["opera", 48.864461, 2.335004, 0.75, 339, 6], ["garnier", 48.869244, 2.33294, 0.75, 344, 5], ["rivoli", 48.86278, 2.33513, 8, 100, 4], ["carrousel", 48.8620, 2.3335, 1.5, 290, 5], ["concorde", 48.8655, 2.3212, 1.2, 290, 3], ["concorde-river", 48.8652, 2.3212, 1.2, 190, 3],
  ["champs", 48.8695, 2.3085, 1.2, 299, 3], ["arc", 48.8725, 2.2985, 1.2, 299, 6], ["foch", 48.8722, 2.2850, 1.2, 110, 4], ["quays", 48.8600, 2.3270, 1.5, 300, 3], ["trinite", 48.8748, 2.3322, 1.2, 0, 6], ["pigalle", 48.8822, 2.3372, 1.2, 270, 4], ["moulin", 48.8839, 2.3325, 1.2, 20, 5],
  ["junot", 48.8880, 2.3352, 1.2, 120, 4], ["sacre", 48.8860, 2.3429, 1.6, 10, 10], ["hill", 48.8862, 2.3431, 6, 190, -6], ["above", 48.8680, 2.3330, 140, 200, -25],
].filter(([n]) => process.argv.length < 3 || process.argv.includes(n));
await offlineGame("high", async (page) => {
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive"); let bad = 0; mkdirSync("shots/same", { recursive: true });
  for (const [name, ...v] of VIEWS) {
    const r = await page.evaluate(async (v) => {
      const { R, lookFrom } = window.__rdv; R.lockResolution = true; lookFrom(...v); await new Promise((r) => setTimeout(r, 900));
      const W = R.blocks, all = { intersectsBox: () => true }, cv = R.renderer.domElement, c = document.createElement("canvas"); c.width = cv.width; c.height = cv.height; const g = c.getContext("2d", { willReadFrequently: true });
      const take = (blocks) => { R.blocks = blocks; let calls = 0; for (let i = 0; i < 12; i++) { R.render(0, 0); if (i > 5) calls += R.calls / 6; } calls = Math.round(calls); g.drawImage(cv, 0, 0); return [g.getImageData(0, 0, c.width, c.height).data, calls]; };
      const full = { forView: () => W.forView(all), forShadows: () => W.forView(all) }, [a, ca] = take(W), [b, cb] = take(full), [d] = take(full);
      // proof that this test can fail: without any block the picture must be another one
      R.blocks = { forView: () => W.forView({ intersectsBox: () => false }), forShadows: () => W.forView({ intersectsBox: () => false }) }; const [e0] = take(R.blocks); R.blocks = W;
      let light = 0, wouldNotice = 0; for (let i = 0; i < a.length; i += 4) { light += a[i + 1]; if (Math.abs(a[i + 1] - e0[i + 1]) > 6) wouldNotice++; }
      let n = 0, m = 0, noise = 0; for (let i = 0; i < a.length; i += 4) { const e = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])), z = Math.max(Math.abs(d[i] - b[i]), Math.abs(d[i + 1] - b[i + 1]), Math.abs(d[i + 2] - b[i + 2])); if (e > 6) n++; if (z > 6) noise++; m = Math.max(m, e); }
      return { light: Math.round(light / (a.length / 4)), withoutBlocks: wouldNotice, different: n, sameTwice: noise, most: m, calls: ca, without: cb };
    }, v);
    console.log(name.padEnd(15), JSON.stringify(r)); if (r.different > r.sameTwice + 40 || r.light < 5 || r.withoutBlocks < 1000) { bad++; await page.screenshot({ path: `shots/same/${name}.png` }); }
  }
  assert.equal(bad, 0, `${bad} views change`);
});
