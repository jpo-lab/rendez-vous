// Launch an isolated Chrome profile, offline: the game needs no connection.
import puppeteer from "puppeteer-core";
import assert from "node:assert/strict";

let quit; // some runs finish, close Chrome, and then never exit: leave 5 s after the last browser is gone
export async function offlineGame(quality, check, file = process.env.PAGE || "rendez-vous.html", before) { // before: runs in the page ahead of the game
  clearTimeout(quit);
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || (process.platform === "darwin"
      ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" : "/usr/bin/google-chrome"),
    headless: true, protocolTimeout: 240000,
    args: process.platform === "darwin" ? ["--use-angle=metal", "--enable-gpu"] : [],
  });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", e => { errors.push(e.message); console.error(e.message); });
    page.on("console", m => {
      if (m.type() === "error" && /shader|WebGL/i.test(m.text())) {
        errors.push(m.text()); console.error(m.text());
      }
    });
    await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
    await page.setOfflineMode(true); if (before) await page.evaluateOnNewDocument(before);
    const t0 = performance.now();
    await page.goto(new URL("../dist/" + file + "?q=" + quality, import.meta.url).href);
    await page.waitForFunction(() => document.body.classList.contains("ready") ||
      document.querySelector("#prep").textContent.includes("Could not"), { timeout: 180000 });
    await page.addStyleTag({ content: "#still,#veil,#title.leaving{display:none!important}" }); // nothing half faded in the pictures
    const readyMs = Math.round(performance.now() - t0);
    assert.equal(await page.$eval("#prep", el => el.textContent), "Paris is ready.");
    console.log("Ready offline", quality, readyMs, "ms");
    await check(page, readyMs);
    assert.deepEqual(errors, []);
  } finally {
    // Closing sometimes never returns, although Chrome is gone. Give it 10 s, then end this test's own Chrome and carry on.
    const closed = await Promise.race([browser.close().then(() => true, () => false), new Promise((r) => setTimeout(r, 10000, false))]);
    if (!closed) { console.warn("Chrome did not close properly; ended it"); const own = browser.process(); own?.kill("SIGKILL"); own?.unref(); await browser.disconnect(); }
    quit = setTimeout(() => process.exit(process.exitCode), 5000); quit.unref();
  }
}
