// Manual gearbox check: from the rolling start in 2nd down to 1st: stays there, then shifts up, prints speed and gear
import puppeteer from "puppeteer-core";
const root = process.cwd() + "/";
const browser = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: "new", args: ["--no-sandbox", "--use-angle=metal", "--enable-gpu"] });
const page = await browser.newPage(); await page.setViewport({ width: 960, height: 540 });
page.on("pageerror", (e) => console.log("pageerror: " + e.message));
await page.goto("file://" + root + "dist/rendez-vous.html?q=low");
await page.evaluate(() => localStorage.setItem("rdv-gearbox", "manual"));
await page.reload();
await page.waitForFunction(() => document.body.classList.contains("ready"), { timeout: 180000 });
await page.click('[data-mode="free"]');
await page.waitForFunction(() => window.__rdv.game.state === "drive", { timeout: 30000 });
const st = () => page.evaluate(() => ({ kmh: Math.round(window.__rdv.car.v * 3.6), gear: window.__rdv.car.gear + 1, txt: document.getElementById("gear").textContent }));
console.log("rolling start", JSON.stringify(await st())); await page.keyboard.press("KeyQ");
await page.keyboard.down("KeyW");
for (let i = 0; i < 4; i++) { await new Promise((r) => setTimeout(r, 1000)); console.log("1st", JSON.stringify(await st())); }
await page.keyboard.press("KeyE"); for (let i = 0; i < 3; i++) { await new Promise((r) => setTimeout(r, 1000)); console.log("2nd", JSON.stringify(await st())); }
await page.keyboard.press("KeyE"); await new Promise((r) => setTimeout(r, 800)); console.log("3rd (E)", JSON.stringify(await st()));
await page.keyboard.press("ControlLeft"); await new Promise((r) => setTimeout(r, 300)); console.log("after Ctrl", JSON.stringify(await st()));
await page.keyboard.up("KeyW"); await new Promise((r) => setTimeout(r, 2500)); console.log("coasting", JSON.stringify(await st()));
await page.keyboard.press("KeyQ"); await new Promise((r) => setTimeout(r, 300)); console.log("after Q", JSON.stringify(await st()), await page.$eval("#msg", (e) => e.textContent));
await page.screenshot({ path: root + "shots/m-hud.png" });
console.log("steer after shifting (should be 0):", await page.evaluate(() => window.__rdv.car.steer.toFixed(3)));
await browser.close(); process.exit(0);
