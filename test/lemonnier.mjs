// The underpass of Avenue du Général Lemonnier below the Tuileries, from the driver's eye and from above. Usage: node test/lemonnier.mjs <label> [view ...]
// Saves shots/check/lemonnier-<label>/. Views: x, z, heading in degrees from north, "u" = below ground; or an aerial camera [lat lon height heading pitch].
import { mkdirSync } from "node:fs";
import { offlineGame } from "./offline.mjs";
const [label = "latest", ...only] = process.argv.slice(2), dir = "shots/check/lemonnier-" + label + "/"; mkdirSync(dir, { recursive: true });
const cars = { quay: [1468, 1684, 22], south: [1483, 1656, 25], southRamp: [1492, 1636, 25], southMouth: [1500, 1619, 25], northIn: [1577, 1455, 25], northOut: [1587, 1434, 25],
  north: [1610, 1384, 205], northRamp: [1601, 1404, 205], northMouth: [1591, 1426, 205], southOut: [1503, 1613, 205], southUp: [1492, 1636, 205], rivoli: [1634, 1364, 292], quayPast: [1452, 1672, 114],
  in1: [1508, 1597, 25, "u"], in2: [1518, 1583, 25, "u"], in3: [1531, 1552, 25, "u"], in4: [1546, 1517, 25, "u"], in5: [1570, 1467, 25, "u"], back1: [1578, 1458, 205, "u"], back2: [1562, 1493, 205, "u"], back3: [1548, 1556, 205, "u"], park: [1541, 1530, 120, "u"],
  above: [1548, 1530, 298], aboveB: [1520, 1512, 118], aboveS: [1530, 1570, 205], aboveN: [1566, 1480, 25] };
const air = { airS: [48.86092, 2.32975, 16, 25, -22], airN: [48.86355, 2.33205, 14, 205, -22], topS: [48.86107, 2.33040, 60, 25, -89], topN: [48.86345, 2.33160, 60, 25, -89], topM: [48.8622, 2.3311, 130, 25, -89], wallW: [48.86135, 2.33085, 7, 260, -25], wallE: [48.86130, 2.33035, 7, 80, -25], headN: [48.86320, 2.33135, 4, 25, -15], headS: [48.86165, 2.33085, 4, 205, -15] };
await offlineGame("high", async (page) => {
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  await page.evaluate(() => { for (const c of window.__rdv.traffic.cars.splice(0)) c.mesh.visible = false; });
  await page.addStyleTag({ content: "#hud,#flyhelp{display:none!important}" });
  for (const [n, v] of Object.entries(cars)) { if (only.length && !only.includes(n)) continue;
    const o = await page.evaluate(async ([x, z, d, u]) => { const { car } = window.__rdv, th = (d * Math.PI) / 180; Object.assign(car, { x, z, th, ph: th, v: 0, steer: 0, lift: 0, ...(u ? { y: 29, yx: x, yz: z } : { yx: 1e9, y: 60 }) }); await new Promise((r) => setTimeout(r, 1800)); return { y: +car.y.toFixed(2), under: car.under, at: [+car.x.toFixed(1), +car.z.toFixed(1)] }; }, v);
    await page.screenshot({ path: dir + n + ".jpg", type: "jpeg", quality: 90 }); console.log(n, JSON.stringify(o)); }
  for (const [n, v] of Object.entries(air)) { if (only.length && !only.includes(n)) continue;
    await page.evaluate(async (v) => { window.__rdv.lookFrom(...v); await new Promise((r) => setTimeout(r, 1500)); }, v); await page.screenshot({ path: dir + n + ".jpg", type: "jpeg", quality: 90 }); }
});
