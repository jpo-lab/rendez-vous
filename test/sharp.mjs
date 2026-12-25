// How sharp is the picture on a Retina screen? Full-size screenshot at a given sharpness: node test/sharp.mjs out.png [sharpness, 0.6 to 2] [page url]
import puppeteer from "puppeteer-core";
const [out, pr, url = new URL("../dist/rendez-vous.html?q=high", import.meta.url).href] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true, protocolTimeout: 120000, args: ["--use-angle=metal", "--enable-gpu"] });
const page = await b.newPage(); await page.setViewport({ width: 1512, height: 802, deviceScaleFactor: 2 }); page.on("pageerror", (e) => console.log("error", e.message));
await page.goto(url); await page.waitForFunction(() => document.body.classList.contains("ready") || document.querySelector("#prep").textContent.includes("Could not"), { timeout: 60000 }); if (!(await page.evaluate(() => document.body.classList.contains("ready")))) { console.log("did not load:", await page.$eval("#prep", (e) => e.textContent)); await b.close(); process.exit(1); }
await page.evaluate(() => window.__rdv.start("Avenue de l’Opéra")); await page.waitForFunction(() => window.__rdv.game.state === "drive"); await new Promise((r) => setTimeout(r, 1500));
if (pr) await page.evaluate((p) => { const { R } = window.__rdv; R.lockResolution = true; R.renderer.setPixelRatio(p); R.composer.setPixelRatio(p); }, +pr);
await new Promise((r) => setTimeout(r, 1200)); console.log(await page.evaluate(() => [window.__rdv.R.renderer.getPixelRatio(), window.__rdv.R.fps]));
await page.screenshot({ path: out }); await b.close(); process.exit(0);
