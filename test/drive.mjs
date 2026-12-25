// Drives straight from a place with the throttle held and reports any crash: node test/drive.mjs lat lon headingDeg [seconds] [kmh-cap]
import puppeteer from "puppeteer-core";
import { fileURLToPath } from "url";
const root = fileURLToPath(new URL("..", import.meta.url));
const [lat, lon, hd, secs = 6, cap = 60] = process.argv.slice(2).map(Number);
const browser = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: "new", args: ["--no-sandbox", "--use-angle=metal", "--enable-gpu"] });
const page = await browser.newPage(); await page.setViewport({ width: 960, height: 540 });
page.on("pageerror", (e) => console.log("pageerror: " + e.message));
await page.goto("file://" + root + "dist/rendez-vous.html?q=low");
await page.waitForFunction(() => document.body.classList.contains("ready"), { timeout: 180000 });
await page.click('[data-mode="free"]');
await page.waitForFunction(() => window.__rdv.game.state === "drive", { timeout: 30000 });
const res = await page.evaluate(async ([lat, lon, hd, secs, cap]) => {
  const R = window.__rdv, car = R.car, [x, z] = R.project(lat, lon), th = (hd * Math.PI) / 180;
  Object.assign(car, { x, z, th, ph: th, v: cap / 3.6, crashes: 0 });
  const t0 = performance.now(), log = []; let last = 0;
  while (performance.now() - t0 < secs * 1000) {
    car.v = Math.min(car.v, cap / 3.6) || cap / 3.6 * 0.3; if (car.v < cap / 3.6) car.v += 0.5; // hold the speed
    car.th = th; car.ph = th; // keep straight
    await new Promise((r) => setTimeout(r, 50));
    if (car.crashes > last) { last = car.crashes; log.push({ at: R.unproject(car.x, car.z).map((v) => +v.toFixed(6)), touch: car.touch }); }
  }
  return { crashes: car.crashes, end: R.unproject(car.x, car.z).map((v) => +v.toFixed(6)), log };
}, [lat, lon, hd, secs, cap]);
console.log(JSON.stringify(res, null, 1));
await browser.close(); process.exit(0);
