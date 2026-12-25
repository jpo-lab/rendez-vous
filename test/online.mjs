// The game as an online visitor gets it: served from a web address over a slowed line. Checks the download count, the bar and the message
// when the line breaks. node test/online.mjs [megabytes a second]; PAGE=_name.html for a trial page.
import puppeteer from "puppeteer-core";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createReadStream, existsSync, mkdirSync, statSync } from "node:fs";
import { basename } from "node:path";
const speed = +(process.argv[2] || 5), name = process.env.PAGE || "rendez-vous.html"; let broken = "";
const server = createServer((q, r) => {
  const f = "dist/" + basename(new URL(q.url, "http://x").pathname);
  if (!existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": f.endsWith(".html") ? "text/html; charset=utf-8" : "text/javascript", "content-length": statSync(f).size });
  if (broken && f.endsWith(broken)) { r.write(" "); return setTimeout(() => r.destroy(), 300); }
  createReadStream(f).pipe(r);
}).listen(0, "127.0.0.1"); await new Promise((r) => server.once("listening", r));
const url = `http://127.0.0.1:${server.address().port}/${name}?q=low`;
const b = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true, protocolTimeout: 120000, args: ["--use-angle=metal", "--enable-gpu"] });
try {
  mkdirSync("shots", { recursive: true });
  const page = await b.newPage(), faults = []; page.on("pageerror", (e) => faults.push(e.message)); await page.setViewport({ width: 1280, height: 720 });
  await page.evaluateOnNewDocument(() => { window.__steps = []; addEventListener("DOMContentLoaded", () => { const el = document.querySelector("#prep"), bar = document.querySelector("#title .bar i"); new MutationObserver(() => setTimeout(() => __steps.push([Math.round(performance.now()), el.textContent, +(/scaleX\((.*?)\)/.exec(bar.style.transform)?.[1] ?? 0)]), 0)).observe(el, { childList: true, characterData: true, subtree: true }); }); });
  const line = await page.createCDPSession(); await line.send("Network.enable"); await line.send("Network.emulateNetworkConditions", { offline: false, latency: 40, downloadThroughput: speed * 1048576, uploadThroughput: 1048576 });
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForFunction(() => /^Downloading Paris… (1\d|[5-9]) of/.test(document.querySelector("#prep").textContent), { timeout: 60000, polling: 50 }); await page.screenshot({ path: "shots/online-download.png" });
  await page.waitForFunction(() => document.body.classList.contains("ready"), { timeout: 90000 }); await page.screenshot({ path: "shots/online-ready.png" });
  const steps = await page.evaluate(() => __steps), counts = steps.filter((s) => s[1].startsWith("Downloading"));
  console.log(`${counts.length} download steps: ${counts[0][1]} (${counts[0][0]} ms) to ${counts.at(-1)[1]} (${counts.at(-1)[0]} ms), ready at ${steps.at(-1)[0]} ms`);
  console.log(steps.filter((s) => !s[1].startsWith("Downloading")).map((s) => `${s[2].toFixed(2)} ${s[1]}`).join("\n"));
  assert(counts.length >= 8, "the download shows progress"); assert.equal(steps.at(-1)[1], "Paris is ready."); assert.equal(steps.at(-1)[2], 1);
  for (let i = 1; i < steps.length; i++) assert(steps[i][2] >= steps[i - 1][2] - 1e-9, `the bar went back at "${steps[i][1]}"`);
  assert.deepEqual(faults, []); await page.close();
  broken = "paris-data.js"; const cut = await b.newPage(); await cut.goto(url, { waitUntil: "domcontentloaded" });
  await cut.waitForFunction(() => document.querySelector("#prep").textContent.includes("Could not"), { timeout: 30000 });
  console.log("line broken:", await cut.$eval("#prep", (e) => e.textContent)); console.log("PASS");
} finally { await Promise.race([b.close(), new Promise((r) => setTimeout(r, 3000))]); server.close(); }
process.exit(process.exitCode || 0);
