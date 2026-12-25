// Measures how long a frame takes at a few places, with features switched off one by one.
// Usage: node test/perf.mjs [quality]
import puppeteer from "puppeteer-core";
import { fileURLToPath } from "url";
const root = fileURLToPath(new URL("..", import.meta.url));
const quality = process.argv[2] || "high";
const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new", protocolTimeout: 240000, args: ["--no-sandbox", "--window-size=1600,900", "--ignore-gpu-blocklist", "--use-angle=metal", "--enable-gpu"] });
const page = await browser.newPage();
await page.setViewport({ width: 1600, height: 900 });
page.on("pageerror", (e) => console.log("pageerror: " + e.message));
await page.goto("file://" + root + "dist/rendez-vous.html?q=" + quality);
await page.waitForFunction(() => document.body.classList.contains("ready"), { timeout: 180000 });
await page.click('[data-mode="guided"]');
await page.waitForFunction(() => window.__rdv.game.state === "drive", { timeout: 30000 });
const measure = (label, setup) => page.evaluate(async (label, setup) => {
  const r = window.__rdv, R = r.R, gl = R.renderer.getContext();
  R.lockResolution = true;
  if (setup) new Function("r", "R", setup)(r, R);
  await new Promise((res) => setTimeout(res, 700));
  const orig = R.render; let n = 0, cpu = 0, full = 0, calls = 0, tris = 0;
  R.render = (dt, s) => { const t0 = performance.now(); orig(dt, s); const t1 = performance.now(); gl.finish(); const t2 = performance.now(); n++; cpu += t1 - t0; full += t2 - t0; calls += R.calls; tris += R.tris; };
  const t0 = performance.now(); await new Promise((res) => setTimeout(res, 3000)); const el = performance.now() - t0;
  R.render = orig;
  return `${label.padEnd(34)} fps ${(n * 1000 / el).toFixed(0).padStart(3)}   js ${(cpu / n).toFixed(1).padStart(5)} ms   js+gpu ${(full / n).toFixed(1).padStart(5)} ms   calls ${Math.round(calls / n)}   tris ${(tris / n / 1e6).toFixed(2)}M   pixel ratio ${R.renderer.getPixelRatio().toFixed(2)}`;
}, label, setup);
const goto = (f) => page.evaluate((f) => { const r = window.__rdv.route, c = window.__rdv.car, i = Math.floor(f * r.length), p = r[i], q = r[i + 2]; c.x = p[0]; c.z = p[1]; c.th = c.ph = Math.atan2(q[0] - p[0], -(q[1] - p[1])); c.v = 0; c.prog = i; }, f);
for (const [f, name] of [[0.2, "Champs-Élysées"], [0.56, "Avenue de l'Opéra"], [0.955, "Rue Norvins"]]) {
  await goto(f); console.log("== " + name);
  console.log(await measure("everything on", ""));
  for (let k = 0; k < 1; k++) { console.log(await measure("everything on, no dawn life", "r.life.hide(true);")); console.log(await measure("everything on, with dawn life", "r.life.hide(false);")); }
  console.log(await measure("no shadows", "R.renderer.shadowMap.enabled = false; if (R.csm) R.csm.lights.forEach(l => l.castShadow = false);"));
  console.log(await measure("no shadows, no bloom", "R.bloom.enabled = false;"));
  console.log(await measure("... and no props (trees, cars)", "r.props.hide(true);"));
  console.log(await measure("... and city drawn to 600 m only", "r.setFar(600);"));
  await page.evaluate(() => { const r = window.__rdv, R = r.R; R.renderer.shadowMap.enabled = true; if (R.csm) R.csm.lights.forEach(l => l.castShadow = true); R.bloom.enabled = true; r.props.hide(false); r.setFar(0); });
}
await browser.close();
process.exit(0);
