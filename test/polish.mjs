// Cobbles, headlights and tyre marks: node test/polish.mjs <label> [cobbles|lights|marks|chase ...]. Pictures in shots/polish/<label>/
import { offlineGame } from "./offline.mjs"; import { mkdirSync } from "node:fs";
const [label = "now", ...want] = process.argv.slice(2), dir = `shots/polish/${label}/`, wait = (ms) => new Promise((r) => setTimeout(r, ms)), on = (k) => !want.length || want.includes(k); mkdirSync(dir, { recursive: true });
const V = { champs: [48.87055, 2.3056, 1.2, 117, -8], concorde: [48.86625, 2.31985, 1.2, 100, -8], carrousel: [48.8617, 2.3332, 1.6, 340, -8], norvins: [48.88655, 2.3396, 1.2, 90, -8], lepic: [48.885, 2.334, 1.2, 20, -8], etoile: [48.8733, 2.295, 1.2, 45, -8], tertre: [48.8865, 2.3407, 1.5, 0, -12], junot: [48.8877, 2.3373, 1.5, 320, -8] };
await offlineGame("high", async (page) => {
  await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1.5 }); const shot = (n) => page.screenshot({ path: dir + n + ".png" });
  const drive = async (mode) => { await page.click(mode); await page.waitForFunction(() => window.__rdv.game.state === "drive"); };
  await page.addStyleTag({ content: "#mute,#flyhelp,#revhint{display:none!important}" });
  if (want.includes("chase")) await page.click("[data-view=chase]"); // the same from behind the car
  await drive("[data-mode=guided]"); await page.evaluate(() => (window.__rdv.R.lockResolution = true));
  const put = (lat, lon, deg) => page.evaluate((lat, lon, deg) => { const { car, project } = window.__rdv, [x, z] = project(lat, lon), th = (deg * Math.PI) / 180; Object.assign(car, { x, z, th, ph: th, v: 0, steer: 0 }); }, lat, lon, deg);
  if (on("lights")) { // at the start in the tunnel, then in a shaded street and on cobbles; off and on
    for (const [n, at] of [["tunnel", null], ["opera", [48.8676, 2.33365, 340]], ["rivoli", [48.8619, 2.3378, 296]]]) { if (at) { await put(...at); await wait(1500); } for (const lit of [false, true]) { await page.evaluate((l) => (window.__rdv.lights.on = l), lit); await wait(700); await shot(`light-${n}-${lit ? "on" : "off"}`); } }
  }
  if (want.includes("chase")) { await wait(800); await shot("chase-tunnel"); await put(48.86563, 2.33447, 340); await wait(500); await page.keyboard.down("ArrowUp"); await wait(3300); await page.keyboard.up("ArrowUp"); await page.keyboard.down("Space"); await page.keyboard.down("ArrowLeft"); await wait(1100); await shot("chase-slide"); await page.keyboard.up("ArrowLeft"); await wait(1500); await shot("chase-stopped"); await page.keyboard.up("Space"); }
  if (on("marks")) { // speed up, throw the car round on the handbrake, then look back at the marks
    await put(48.86563, 2.33447, 340); await wait(500); await page.keyboard.down("ArrowUp"); await wait(3300); await page.keyboard.up("ArrowUp"); await page.keyboard.down("Space"); await page.keyboard.down("ArrowLeft"); await wait(1500); await shot("marks-bumper"); await page.keyboard.up("ArrowLeft"); await wait(1200); await page.keyboard.up("Space");
    const m = await page.evaluate(() => { const { car, skids, unproject } = window.__rdv; return { stretches: skids.count, at: unproject(car.x, car.z), th: car.th, crashes: car.crashes }; }); console.log("marks", JSON.stringify(m)); if (!m.stretches) throw new Error("no tyre marks");
    await page.evaluate(() => { const { car, lookFrom, unproject } = window.__rdv; const b = [car.x + Math.sin(car.ph) * 6, car.z - Math.cos(car.ph) * 6]; lookFrom(...unproject(...b), 2.6, ((car.ph * 180) / Math.PI + 180) % 360, -14); document.getElementById("hud").style.display = "none"; }); await wait(1000); await shot("marks-back");
  }
  if (on("cobbles")) for (const n in V) { await page.evaluate((v) => { window.__rdv.lookFrom(...v); }, V[n]); await wait(1200); await shot(n); }
});
