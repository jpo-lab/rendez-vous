// The damp avenue while driving. Usage: PAGE=_road.html node test/road.mjs <label> <bumper|chase>. Pictures in shots/road/<label>/.
// Also "shimmer": how much the road changes between pictures taken 10 cm apart (0 to 255); compare with the same line for another page.
import { mkdirSync } from "node:fs"; import { offlineGame } from "./offline.mjs";
const [label = "now", view = "bumper"] = process.argv.slice(2), dir = `shots/road/${label}/`, wait = (ms) => new Promise((r) => setTimeout(r, ms)); mkdirSync(dir, { recursive: true });
await offlineGame("high", async (page) => {
  await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1.5 }); await page.addStyleTag({ content: "#mute,#flyhelp,#revhint{display:none!important}" });
  if (view === "chase") await page.click("[data-view=chase]");
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive"); await page.evaluate(() => (window.__rdv.R.lockResolution = true));
  const put = (lat, lon, deg) => page.evaluate((lat, lon, deg) => { const { car, project } = window.__rdv, [x, z] = project(lat, lon), th = (deg * Math.PI) / 180; Object.assign(car, { x, z, th, ph: th, v: 0, steer: 0 }); }, lat, lon, deg);
  await put(48.86563, 2.33447, 340); await wait(1500); await page.screenshot({ path: `${dir}${view}-still.png` });
  await page.keyboard.down("ArrowUp"); for (const n of [1, 2, 3]) { await wait(1300); await page.screenshot({ path: `${dir}${view}-drive${n}.png` }); } await page.keyboard.up("ArrowUp");
  if (view === "bumper") for (const v of [[48.8667, 2.3341, 350], [48.868, 2.33347, 160], [48.867465, 2.33371, 311]]) console.log("shimmer", await page.evaluate(async ([lat, lon, head]) => {
    const { R, lookFrom } = window.__rdv, c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true }), dl = 0.9e-6 * Math.cos((head * Math.PI) / 180), dg = 1.36e-6 * Math.sin((head * Math.PI) / 180); const W = R.renderer.domElement.width, H = R.renderer.domElement.height, y = Math.round(H * 0.64), h = H - y; c.width = W; c.height = h; R.film.uniforms.grain.value = 0; let was, out = [];
    lookFrom(lat, lon, 0.75, head, 4); await new Promise((r) => setTimeout(r, 1500));
    for (let i = 0; i < 12; i++) { lookFrom(lat + dl * i, lon + dg * i, 0.75, head, 4); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); R.render(0, 0); g.drawImage(R.renderer.domElement, 0, y, W, h, 0, 0, W, h); const d = g.getImageData(0, 0, W, h).data; if (was) { let s = 0; for (let k = 0; k < d.length; k += 4) s += Math.abs(d[k + 1] - was[k + 1]); out.push(s / (d.length / 4)); } was = d; }
    return (out.reduce((a, b) => a + b) / out.length).toFixed(2); }, v));
});
