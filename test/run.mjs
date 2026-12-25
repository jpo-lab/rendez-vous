// Opens the built game in headless Chrome, drives a little, and saves screenshots along the route.
// Usage: node test/run.mjs [quality] [--software]        (screenshots go to shots/)
import puppeteer from "puppeteer-core";
import { mkdirSync } from "fs";
import { fileURLToPath } from "url";
const root = fileURLToPath(new URL("..", import.meta.url));
const shots = root + "shots";
mkdirSync(shots, { recursive: true });
const quality = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "high";
const software = process.argv.includes("--software");
const CHROME = process.env.CHROME_PATH || (process.platform === "darwin" ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" : "/usr/bin/google-chrome");
const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new", protocolTimeout: 240000,
  args: ["--no-sandbox", "--window-size=1280,720", "--ignore-gpu-blocklist", ...(software ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : ["--use-angle=metal", "--enable-gpu"])] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 720 });
const errs = [];
page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errs.push(m.type() + ": " + m.text().slice(0, 300)); });
page.on("pageerror", (e) => errs.push("pageerror: " + e.message));
const t0 = Date.now();
await page.goto("file://" + root + "dist/rendez-vous.html?q=" + quality);
let fail = null;
try { await page.waitForFunction(() => document.body.classList.contains("ready") || /Could not/.test(document.getElementById("prep").textContent), { timeout: 180000 }); } catch (e) { fail = "timeout while preparing: " + (await page.evaluate(() => document.getElementById("prep").textContent)); }
const prep = await page.evaluate(() => document.getElementById("prep").textContent);
if (!fail && /Could not/.test(prep)) fail = prep;
if (fail) { console.log("FAIL", fail, JSON.stringify(errs.slice(0, 12), null, 1)); await page.screenshot({ path: shots + "/fail.png" }); await browser.close(); process.exit(1); }
console.log("ready in", ((Date.now() - t0) / 1000).toFixed(1), "s");
const info = await page.evaluate(() => { const r = window.__rdv, gl = r.R.renderer.getContext(), ext = gl.getExtension("WEBGL_debug_renderer_info");
  return { gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "?", routePoints: r.route.length, triangles: r.world.triangles, junctions: r.world.junctions.length, heapMB: Math.round((performance.memory?.usedJSHeapSize || 0) / 1048576) }; });
console.log("info", JSON.stringify(info));
await new Promise((r) => setTimeout(r, 1500));
await page.screenshot({ path: shots + "/0-title.png" });
await page.click('[data-mode="guided"]');
await page.waitForFunction(() => window.__rdv.game.state === "drive", { timeout: 30000 });
await page.screenshot({ path: shots + "/1-start.png" });
await page.keyboard.down("KeyW");
await new Promise((r) => setTimeout(r, 7000));
await page.screenshot({ path: shots + "/2-driving.png" });
console.log("after 7 s of throttle", JSON.stringify(await page.evaluate(() => { const c = window.__rdv.car, r = window.__rdv; return { kmh: Math.round(c.v * 3.6), prog: c.prog, crashes: c.crashes, fps: Math.round(r.R.fps || 0), drawn: r.props.counts(), calls: r.R.calls, tris: r.R.tris, pixelRatio: r.R.renderer.getPixelRatio() }; })));
await page.keyboard.up("KeyW");
// stops along the route: fraction of the route, and a name for the file
const stops = [[0.06, "foch"], [0.125, "etoile"], [0.2, "champs"], [0.345, "concorde"], [0.42, "quai"], [0.488, "louvre-guichets"], [0.505, "carrousel"], [0.56, "opera-avenue"], [0.615, "opera"], [0.7, "blanche"], [0.77, "clichy"], [0.86, "caulaincourt"], [0.955, "norvins"], [0.985, "tertre"], [0.997, "sacre-coeur"]];
for (const [f, name] of stops) {
  await page.evaluate((f) => { const r = window.__rdv.route, c = window.__rdv.car, i = Math.min(r.length - 3, Math.floor(f * r.length)), p = r[i], q = r[i + 2];
    c.x = p[0]; c.z = p[1]; c.th = c.ph = Math.atan2(q[0] - p[0], -(q[1] - p[1])); c.v = 0; c.prog = i; }, f);
  await new Promise((r) => setTimeout(r, 900));
  await page.screenshot({ path: `${shots}/r-${name}.png` });
}
// views of landmarks with the free camera: [name, lat, lon, height above ground, heading in degrees from north, pitch]
if (!process.argv.includes('--nolook')) for (const [name, lat, lon, h, yaw, pitch] of [['arc-from-foch', 48.87355, 2.2915, 1.6, 78, 6], ['arc-from-champs', 48.8725, 2.2985, 1.6, 296, 8], ['sacre-coeur-front', 48.8853, 2.3431, 1.7, 0, 14], ['opera-front', 48.8703, 2.3320, 1.6, 0, 8], ['madeleine', 48.8688, 2.3238, 1.6, 12, 8], ['concorde', 48.8662, 2.3200, 1.6, 115, 3], ['roofs-montmartre', 48.8862, 2.3408, 60, 200, -18], ['overview', 48.8700, 2.3100, 420, 70, -28], ['tertre', 48.88655, 2.34055, 1.6, 100, 4], ['louvre-guichet-south', 48.85965, 2.33325, 1.5, 350, 4], ['caulaincourt-bridge', 48.8851, 2.3301, 1.5, 20, 2]]) {
  await page.evaluate((lat, lon, h, yaw, pitch) => window.__rdv.lookFrom(lat, lon, h, yaw, pitch), lat, lon, h, yaw, pitch);
  await new Promise((r) => setTimeout(r, 1300));
  await page.screenshot({ path: `${shots}/v-${name}.png` });
}
await page.evaluate(() => { window.__rdv.game.state = 'drive'; document.getElementById('hud').style.display = ''; document.getElementById('flyhelp').style.display = 'none'; });
await page.evaluate(() => { const c = window.__rdv.car, s = window.__rdv.spot; c.x = s.x; c.z = s.z - 14; c.th = c.ph = Math.PI; c.v = 0; });
await new Promise((r) => setTimeout(r, 400));
await page.screenshot({ path: shots + "/8-parking-bay.png" });
await page.evaluate(() => { const c = window.__rdv.car, s = window.__rdv.spot; c.x = s.x; c.z = s.z; c.th = c.ph = s.th; c.v = 0; });
await new Promise((r) => setTimeout(r, 600));
console.log("state at the end of the route:", await page.evaluate(() => window.__rdv.game.state));
await page.screenshot({ path: shots + "/9-finish.png" });
console.log("errors", JSON.stringify(errs.slice(0, 12), null, 1));
await browser.close();
process.exit(0);
