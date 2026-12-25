// Looks all the way round from given places, six pictures laid on one sheet each. Made for the list the author wrote on 23 December 2026.
// Usage: [PAGE=_page.html] node test/spots.mjs <label> [name ...]      the places are in test/spots.json: name: [lat, lon, height, note]
//        node test/spots.mjs <label> --at "name lat lon height heading pitch" ...      single pictures, 1280 x 800
// Writes shots/night/<label>/NAME.jpg
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"; import { spawnSync } from "node:child_process"; import { offlineGame } from "./offline.mjs";
const [label = "look", ...rest] = process.argv.slice(2), all = JSON.parse(readFileSync(new URL("./spots.json", import.meta.url), "utf8")), out = `shots/night/${label}/`, single = rest[0] === "--at";
mkdirSync(out + "tmp", { recursive: true }); const names = single ? [] : rest.length ? rest : Object.keys(all);
await offlineGame("high", async (page) => {
  await page.setViewport(single ? { width: 1280, height: 800, deviceScaleFactor: 1 } : { width: 800, height: 500, deviceScaleFactor: 1 });
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  await page.addStyleTag({ content: "#hud,#flyhelp,#credits,.credits{display:none!important}" });
  await page.evaluate(() => { for (const c of window.__rdv.traffic.cars.splice(0)) c.mesh.visible = false; window.__rdv.R.lockResolution = true; });
  const shot = async (a, file) => { await page.evaluate((a) => window.__rdv.lookFrom(...a), a); await page.evaluate(() => new Promise((r) => { let n = 0; const f = () => (++n < 9 ? requestAnimationFrame(f) : r()); f(); })); /* nine drawn pictures: shadows and nearby detail have settled */ await page.screenshot({ path: file, type: "jpeg", quality: 88, optimizeForSpeed: true }); };
  if (single) for (const v of rest.slice(1)) { const [n, ...a] = v.split(" "); await shot(a.map(Number), out + n + ".jpg"); }
  for (const n of names) { if (!all[n]) { console.log("unknown place", n); continue; } const [lat, lon, h, note] = all[n]; for (let i = 0; i < 6; i++) await shot([lat, lon, h, i * 60, 8], `${out}tmp/${n}-${i}.jpg`); }
}, process.env.PAGE || "rendez-vous.html");
if (names.length) { const r = spawnSync("python3", ["-c", `
import sys, json, os
from PIL import Image, ImageDraw
out, names, allp = sys.argv[1], sys.argv[2].split(), json.load(open('test/spots.json'))
for n in names:
    if n not in allp: continue
    s = Image.new('RGB', (2400, 1030), 'white'); d = ImageDraw.Draw(s); d.text((8, 8), f"{n}  {allp[n][0]}, {allp[n][1]}  {allp[n][3]}", fill='black')
    for i in range(6):
        im = Image.open(f"{out}tmp/{n}-{i}.jpg"); x, y = (i % 3) * 800, 30 + (i // 3) * 500; s.paste(im, (x, y)); d.text((x + 8, y + 6), f"heading {i * 60}", fill='yellow')
    s.save(f"{out}{n}.jpg", quality=86)
`, out, names.join(" ")], { encoding: "utf8" }); console.log(r.stdout + r.stderr); }
console.log("pictures in", out);
