// The flags move in the wind: two pictures of each, a moment apart, and how much changed between them.
// node test/flags.mjs [label] [name ...]  -> shots/check/flags-<label>/*.jpg
import assert from "node:assert/strict"; import { mkdirSync } from "node:fs"; import { offlineGame } from "./offline.mjs"; import { unproject } from "../src/data.js"; import { WIND } from "../src/flags.js";
const [label = "now", ...only] = process.argv.slice(2), dir = new URL("../shots/check/flags-" + label + "/", import.meta.url).pathname; mkdirSync(dir, { recursive: true });
await offlineGame("high", async (page) => {
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive", { timeout: 30000 }); await page.evaluate(() => (document.getElementById("flyhelp").style.display = "none"));
  const all = await page.evaluate(() => window.__rdv.flags); console.log(all.length, "flags"); assert.ok(all.length >= 15, "flags missing"); let n = 0;
  for (const [i, { id, foot, top }] of all.entries()) { const d = top.map((v, k) => v - foot[k]), H = Math.hypot(...d), lean = Math.hypot(d[0], d[2]) / H, mid = top.map((v, k) => (v + foot[k]) / 2), name = i + "-" + id; if (only.length && !only.includes(String(i))) continue;
    // stand off to the side: along the front for a slanting pole, across the wind for an upright one
    const o = lean > 0.2 ? [d[0] / lean / H, d[2] / lean / H] : [WIND[1], -WIND[0]], t = lean > 0.2 ? [o[1] * 0.6 + o[0] * 0.8, -o[0] * 0.6 + o[1] * 0.8] : o, R = 5 * H, x = mid[0] + t[0] * R, z = mid[2] + t[1] * R, [lat, lon] = unproject(x, z);
    await page.evaluate((lat, lon, x, y, z, yaw) => window.__rdv.lookFrom(lat, lon, y - window.__rdv.terrain(x, z), yaw), lat, lon, x, mid[1] - H * 0.4, z, (Math.atan2(-t[0], t[1]) * 180) / Math.PI); await new Promise((r) => setTimeout(r, 900));
    const shot = async (k) => Buffer.from(await page.screenshot({ path: `${dir}${name}-${k}.jpg`, type: "jpeg", quality: 90, clip: { x: 400, y: 120, width: 480, height: 480 } })); const a = await shot(1); await new Promise((r) => setTimeout(r, 450)); const b = await shot(2); n++; if (a.equals(b)) throw new Error(name + " stands still"); }
  console.log("flags: all", n, "move");
});
