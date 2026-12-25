// Lets the autopilot drive the whole of Lelouch's route and lists every crash or place where it got stuck.
// Usage: node test/auto.mjs [speed m/s]
import puppeteer from "puppeteer-core";
import { fileURLToPath } from "url";
const root = fileURLToPath(new URL("..", import.meta.url));
const speed = parseFloat(process.argv[2] || "17");
const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new", protocolTimeout: 900000, args: ["--no-sandbox", "--window-size=960,540", "--ignore-gpu-blocklist", "--use-angle=metal", "--enable-gpu"] });
const page = await browser.newPage();
await page.setViewport({ width: 960, height: 540 });
page.on("pageerror", (e) => console.log("pageerror: " + e.message));
await page.goto("file://" + root + "dist/" + (process.env.PAGE || "rendez-vous.html") + "?q=low");
await page.waitForFunction(() => document.body.classList.contains("ready"), { timeout: 180000 });
await page.click('[data-mode="guided"]');
await page.waitForFunction(() => window.__rdv.game.state === "drive", { timeout: 30000 });
await page.evaluate((speed) => { const a = window.__rdv.auto; a.speed = speed; a.scale = 10; a.on = true; }, speed);
const t0 = Date.now();
while (Date.now() - t0 < 600000) {
  await new Promise((r) => setTimeout(r, 5000));
  const s = await page.evaluate(() => ({ done: !!window.__rdv.auto.done, state: window.__rdv.game.state, prog: window.__rdv.car.prog, n: window.__rdv.route.length, t: window.__rdv.game.t }));
  if (s.done || s.state === "done") break;
}
const res = await page.evaluate(() => ({ log: window.__rdv.auto.log, t: window.__rdv.game.t, prog: window.__rdv.car.prog, n: window.__rdv.route.length, state: window.__rdv.game.state, crashes: window.__rdv.car.crashes }));
console.log(`autopilot at ${speed} m/s: reached point ${res.prog} of ${res.n}, game time ${res.t.toFixed(0)} s, state ${res.state}, ${res.log.length} incidents`);
for (const e of res.log) console.log(String(e.t).padStart(7), "s ", String(e.prog).padStart(4), e.what.padEnd(8), e.at.join(", "), " ", e.street);
await browser.close();
process.exit(0);
