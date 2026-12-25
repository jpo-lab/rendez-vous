// Real cost of a frame on Rue de Rivoli, High. Run alone: nothing else may use the graphics chip. Usage: node test/rivoli-cost.mjs [other built page, or "" for this one] [view ...]
// `ms` = 24 frames drawn back to back, then waited for, so the screen's 60 Hz does not hide the cost.
import { offlineGame } from "./offline.mjs";
const V = { guichet: [852, 9, 296, 4], "looking west": [838, 0, 292, 4], "looking east": [838, 0, 118, 4], "from Rohan": [838, -30, 206, 6], palace: [790, -3, 165, 8], pyramides: [590, -3, 116, 4], tuileries: [200, 0, 296, 4], "from the court": [838, 60, 26, 5] };
await offlineGame("high", async (page) => {
  if (process.argv[2]) { await page.goto("file://" + process.argv[2] + "?q=high"); await page.waitForFunction(() => document.body.classList.contains("ready"), { timeout: 120000 }); }
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  const only = process.argv.slice(3); for (const n in V) if (!only.length || only.includes(n)) console.log(n.padEnd(15), JSON.stringify(await page.evaluate(async ([s, t, head, pitch]) => {
    const { R, lookFrom, project } = window.__rdv; R.lockResolution = true; const x = 1104 + 0.8985 * s - 0.439 * t, z = 1107 + 0.439 * s + 0.8985 * t, o = project(48.862, 2.333), a = project(48.863, 2.333), b = project(48.862, 2.334), A = [a[0] - o[0], a[1] - o[1]], B = [b[0] - o[0], b[1] - o[1]], d = A[0] * B[1] - A[1] * B[0], X = x - o[0], Z = z - o[1];
    lookFrom(48.862 + ((X * B[1] - Z * B[0]) / d) * 0.001, 2.333 + ((A[0] * Z - A[1] * X) / d) * 0.001, 0.8, head, pitch); await new Promise((r) => setTimeout(r, 1200));
    const gl = R.renderer.getContext(), px = new Uint8Array(4), sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), t0 = [], tri = [];
    for (let k = 0; k < 24; k++) R.render(0.001, 0); sync();
    for (let r = 0; r < 5; r++) { const s = performance.now(); for (let i = 0; i < 24; i++) { R.render(0.001, 0); if (r === 0) tri.push([R.calls, R.tris]); } sync(); t0.push((performance.now() - s) / 24); }
    t0.sort((a, b) => a - b); const mean = (k) => tri.reduce((a, b) => a + b[k], 0) / tri.length; return { ms: +t0[2].toFixed(1), calls: Math.round(mean(0)), mtris: +(mean(1) / 1e6).toFixed(2) };
  }, V[n])));
});
