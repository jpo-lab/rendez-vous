// Is the drive smooth? Real Chrome window on the real screen (headless Chrome always runs at 60 Hz and hides uneven frames).
// node test/pace.mjs [query] [seconds] [chase|bumper] [page]. Records every frame while accelerating with the keyboard.
import puppeteer from "puppeteer-core";
const [query = "Opera", secs = "9", view = "chase", file = "rendez-vous.html"] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: !!process.env.HEADLESS, defaultViewport: null, protocolTimeout: 120000,
  args: ["--window-size=1512,945", "--window-position=0,0", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--no-first-run", "--mute-audio"] });
const kill = setTimeout(() => { console.log("gave up"); b.process()?.kill(); process.exit(1); }, 100000);
const page = (await b.pages())[0]; page.on("pageerror", (e) => console.log("error", e.message));
await page.goto(new URL("../dist/" + file + "?q=high", import.meta.url).href); await page.waitForFunction(() => document.body.classList.contains("ready"), { timeout: 90000 });
await page.click(`[data-view=${view}]`); await page.evaluate((n) => window.__rdv.start(n), query);
await page.waitForFunction(() => window.__rdv.game.state === "drive"); await new Promise((r) => setTimeout(r, 2500));
await page.evaluate(() => {
  const { R, car } = window.__rdv, log = window.__log = []; let drawn = 0, prev = performance.now(), js = 0;
  const raf = window.requestAnimationFrame.bind(window); // time the game's whole step, not only the drawing
  window.requestAnimationFrame = (f) => raf((n) => { const t = performance.now(); f(n); js = performance.now() - t; });
  const own = R.render; R.render = (dt, s) => { const t = performance.now(); own(dt, s); drawn = performance.now() - t; const c = R.camera.position; log.push({ t: performance.timeOrigin ? performance.now() : 0, raf: document.timeline.currentTime, dt, draw: drawn, calls: R.calls, tris: R.tris / 1e6, v: car.v * 3.6, gap: Math.hypot(c.x - car.x, c.z - car.z), pr: R.renderer.getPixelRatio(), js }); };
});
if (process.env.TRY) { await page.evaluate(process.env.TRY); await new Promise((r) => setTimeout(r, 1500)); } // TRY="..." runs a line of script first, to switch something off and compare
let hz = await page.evaluate(() => new Promise((r) => { const a = []; const f = (n) => { a.push(n); a.length < 60 ? requestAnimationFrame(f) : r(a); }; requestAnimationFrame(f); })); hz = hz.slice(1).map((x, i) => x - hz[i]).sort((a, c) => a - c);
await page.evaluate(() => (window.__log.length = 0)); await page.keyboard.down("ArrowUp"); await new Promise((r) => setTimeout(r, +secs * 1000)); await page.keyboard.up("ArrowUp");
const { log, size, crashes } = await page.evaluate(() => ({ log: window.__log, crashes: window.__rdv.car.crashes, size: [innerWidth, innerHeight, devicePixelRatio, window.__rdv.R.renderer.domElement.width] }));
const gaps = log.slice(1).map((l, i) => l.raf - log[i].raf), s = [...gaps].sort((a, c) => a - c), q = (a, p) => +a[Math.floor(p * (a.length - 1))].toFixed(1), n = {}; for (const g of gaps) { const k = Math.round(g / 8.333) * 8; n[k] = (n[k] || 0) + 1; }
const draw = log.map((l) => l.draw).sort((a, c) => a - c), js = log.map((l) => l.js).sort((a, c) => a - c);
let uneven = 0; for (let i = 1; i < gaps.length; i++) if (Math.abs(gaps[i] - gaps[i - 1]) > 5) uneven++;
let jump = 0; for (let i = 2; i < log.length; i++) jump += Math.abs(log[i].gap - 2 * log[i - 1].gap + log[i - 2].gap); // the car hopping to and fro in the picture
console.log(query, view, size.join(" "), "screen ms", q(hz, 0.1), q(hz, 0.5), "| fps", (gaps.length / ((log.at(-1).raf - log[0].raf) / 1000)).toFixed(1), "median", q(s, 0.5), "p95", q(s, 0.95), "p99", q(s, 0.99), "max", q(s, 1), "| uneven", Math.round((uneven / gaps.length) * 100) + "%", "lengths", JSON.stringify(n));
console.log("  draw", q(draw, 0.5), q(draw, 0.95), "whole step", q(js, 0.5), q(js, 0.95), "| car hop, mm per frame", ((jump / log.length) * 1000).toFixed(1), "| pixel ratio", [...new Set(log.map((l) => l.pr.toFixed(2)))].join(">"), "| top", Math.round(Math.max(...log.map((l) => l.v))), "km/h crashes", crashes);
for (const [i, g] of gaps.map((g, i) => [i, g]).filter((x) => x[1] > 34).slice(0, 8)) console.log("  hitch", g.toFixed(0) + "ms at", ((log[i].raf - log[0].raf) / 1000).toFixed(1) + "s", Math.round(log[i].v) + "km/h draw", log[i].draw.toFixed(1), log[i + 1].draw.toFixed(1), "step", log[i + 1].js.toFixed(1));
clearTimeout(kill); await Promise.race([b.close(), new Promise((r) => setTimeout(r, 4000))]); process.exit(0);
