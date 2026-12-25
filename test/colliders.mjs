// Lists what the car can bump into around a place, and the road there: node test/colliders.mjs lat lon [radius]
import puppeteer from "puppeteer-core";
import { fileURLToPath } from "url";
const root = fileURLToPath(new URL("..", import.meta.url));
const [lat, lon, rad = 40] = process.argv.slice(2).map(Number);
const browser = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: "new", args: ["--no-sandbox", "--use-angle=metal", "--enable-gpu"] });
const page = await browser.newPage();
page.on("pageerror", (e) => console.log("pageerror: " + e.message));
await page.goto("file://" + root + "dist/rendez-vous.html?q=low");
await page.waitForFunction(() => document.body.classList.contains("ready"), { timeout: 180000 });
const out = await page.evaluate(([lat, lon, rad]) => {
  const R = window.__rdv, [x, z] = R.project(lat, lon), W = R.world, list = [];
  for (const s of W.colliders.query(x, z, rad)) { const mx = (s.ax + s.bx) / 2, mz = (s.az + s.bz) / 2; if (Math.hypot(mx - x, mz - z) > rad) continue; list.push({ what: s.data, r: s.r, len: +Math.hypot(s.bx - s.ax, s.bz - s.az).toFixed(1), at: R.unproject(mx, mz).map((v) => +v.toFixed(6)), dx: +(mx - x).toFixed(1), dz: +(mz - z).toFixed(1) }); }
  const road = W.nearestRoad(x, z, 60);
  return { road: road && { label: road.road.label, heading: +road.heading.toFixed(2) }, list };
}, [lat, lon, rad]);
console.log(JSON.stringify(out.road)); for (const c of out.list) console.log(JSON.stringify(c));
await browser.close(); process.exit(0);
