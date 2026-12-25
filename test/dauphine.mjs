// The start in the périphérique tunnel, from the driver's eye and from above. Usage: node test/dauphine.mjs <label> [view ...]
// Saves shots/check/dauphine-<label>/. Views: x, z, heading in degrees from north, or an aerial camera [lat lon height heading pitch].
import { mkdirSync } from "node:fs";
import { offlineGame } from "./offline.mjs";
const [label = "latest", ...only] = process.argv.slice(2), dir = "shots/check/dauphine-" + label + "/"; mkdirSync(dir, { recursive: true });
const cars = { start: [-2893, 805, 35], near: [-2868, 770, 36], corner: [-2851, 742, 12], cornerB: [-2855, 746, 25], still4: [-2860, 758, 32], exit: [-2843, 734.7, 36], out: [-2832, 719, 38], still5: [-2787, 677, 36], ramp: [-2800, 690, 44], rampUp: [-2745, 627, 41], mouths: [-2752, 616, 34], north: [-2690, 528, 35], northOut: [-2622, 408, 28], south: [-2645, 419, 206], behind: [-2880, 787, 215], back: [-2815, 696, 216],
  square: [-2632, 538, 49], squareB: [-2589, 540, 95], foch: [-2512, 478, 62], fochB: [-2498, 474, 80] };
const air = { air: [48.8688, 2.2700, 40, 45, -28], airRamp: [48.8697, 2.2738, 35, 235, -25], airMouth: [48.8703, 2.2718, 30, 40, -20], rampSide: [48.87051, 2.27238, 9, 120, -18], rampEnd: [48.87062, 2.27300, 5, 150, -15], roof: [48.86915, 2.2705, 6, 60, -12] };
await offlineGame("high", async (page) => {
  await page.screenshot({ path: dir + "title.jpg", type: "jpeg", quality: 90 });
  await page.click("[data-mode=guided]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  await page.evaluate(() => { for (const c of window.__rdv.traffic.cars.splice(0)) c.mesh.visible = false; });
  await page.addStyleTag({ content: "#hud,#flyhelp{display:none!important}" });
  for (const [n, v] of Object.entries(cars)) { if (only.length && !only.includes(n)) continue;
    const o = await page.evaluate(async ([x, z, d]) => { const { car } = window.__rdv; Object.assign(car, { x, z, th: (d * Math.PI) / 180, ph: (d * Math.PI) / 180, v: 0, yx: 1e9 }); await new Promise((r) => setTimeout(r, 1800)); return { y: +car.y.toFixed(2), under: car.under }; }, v);
    await page.screenshot({ path: dir + n + ".jpg", type: "jpeg", quality: 90 }); console.log(n, JSON.stringify(o)); }
  for (const [n, v] of Object.entries(air)) { if (only.length && !only.includes(n)) continue;
    await page.evaluate(async (v) => { window.__rdv.lookFrom(...v); await new Promise((r) => setTimeout(r, 1500)); }, v); await page.screenshot({ path: dir + n + ".jpg", type: "jpeg", quality: 90 }); }
});
