// Screenshots from given places with the free camera.
// Usage: node test/views.mjs "name lat lon height heading pitch" ...   (heading in degrees from north)
import puppeteer from "puppeteer-core";
import { fileURLToPath } from "url";
const root = fileURLToPath(new URL("..", import.meta.url));
const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new", protocolTimeout: 240000, args: ["--no-sandbox", "--window-size=1280,720", "--ignore-gpu-blocklist", "--use-angle=metal", "--enable-gpu"] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 720 });
page.on("pageerror", (e) => console.log("pageerror: " + e.message)); page.on("console", (m) => { if (/^\[rdv\]/.test(m.text())) console.log(m.text()); });
await page.goto("file://" + root + "dist/rendez-vous.html?q=high");
await page.waitForFunction(() => document.body.classList.contains("ready"), { timeout: 180000 });
await page.click('[data-mode="guided"]');
await page.waitForFunction(() => window.__rdv.game.state === "drive", { timeout: 30000 });
for (const v of process.argv.slice(2)) {
  const [name, lat, lon, h, yaw, pitch] = v.split(" ");
  await page.evaluate((a) => window.__rdv.lookFrom(...a), [lat, lon, h, yaw, pitch].map(Number));
  await page.evaluate(() => (document.getElementById("flyhelp").style.display = "none"));
  await new Promise((r) => setTimeout(r, 1400));
  await page.screenshot({ path: `${root}shots/v-${name}.png` });
  console.log("shots/v-" + name + ".png");
}
await browser.close();
process.exit(0);
