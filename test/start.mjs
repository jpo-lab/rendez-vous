// The menu over the moving tunnel and the rolling start. Usage: node test/start.mjs [look] ; node test/start.mjs still   makes assets/start.jpg, the picture shown while loading
// Pictures in shots/check/start/. "look" adds the menu in other window sizes and the drive up to the exit.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { offlineGame } from "./offline.mjs";
const arg = process.argv[2] || "", dir = "shots/check/start/"; mkdirSync(dir, { recursive: true });
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000)), browser = async (page, f, ...a) => page.evaluate(f, ...a);
const jpg = (page, n) => page.screenshot({ path: dir + n + ".jpg", type: "jpeg", quality: 90 });
const state = (page) => browser(page, () => { const { game, car, world } = window.__rdv; return { state: game.state, mode: game.mode, on: game.on, t: +game.t.toFixed(2), kmh: +(car.v * 3.6).toFixed(1), gear: car.gear, under: car.under, x: car.x, z: car.z, crashes: car.crashes, line: world.startLine.visible, title: getComputedStyle(document.querySelector("#title")).display, time: document.querySelector("#time").textContent, target: document.querySelector("#target").textContent }; });

if (arg === "still") await offlineGame("high", async (page) => {
  await page.setViewport({ width: 1920, height: 1080 }); await page.addStyleTag({ content: "#title,#mute,.credit,#still{display:none!important}" }); await wait(3);
  await page.screenshot({ path: "assets/start.jpg", type: "jpeg", quality: 74 }); console.log("assets/start.jpg made: run node build.mjs");
});
else await offlineGame("high", async (page) => {
  const go = async (sel) => { await page.click(sel); };
  // ---- the menu: moving, silent, no jump ----
  await wait(2.2); let s = await state(page); console.log("menu", JSON.stringify(s)); assert.equal(s.state, "menu"); assert.ok(s.under && !s.line); assert.equal(await browser(page, () => getComputedStyle(document.querySelector("#hud")).display), "none");
  await jpg(page, "menu");
  const steps = await browser(page, async () => { // the largest and smallest way made in a frame against the time it took, and how often the car was set back
    const { car } = window.__rdv; let px = car.x, pz = car.z, t0 = performance.now(), n = 0, back = 0; const kmh = [];
    await new Promise((done) => { const f = () => { const t = performance.now(), d = Math.hypot(car.x - px, car.z - pz); if (t - t0 > 4) { if (d > 6) back++; else if (d) kmh.push((d / (t - t0)) * 3600); } px = car.x; pz = car.z; t0 = t; if (++n < 400) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); });
    kmh.sort((a, b) => a - b); return { median: Math.round(kmh[kmh.length >> 1]), back };
  }); console.log("menu speed", JSON.stringify(steps)); assert.ok(steps.median >= 25 && steps.median <= 35 && steps.back >= 2);
  // the same picture one step further on: the car held just before and just after it is set back
  await page.addStyleTag({ content: "#title,#mute,.credit{visibility:hidden}" });
  for (const v of ["bumper", "chase"]) {
    const d = await browser(page, async (v) => {
      document.querySelector(`[data-view=${v}]`).click(); const { R } = window.__rdv, out = [], wait = (n) => new Promise((r) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : r()); f(); });
      await wait(60); const cv = document.createElement("canvas"), g = cv.getContext("2d", { willReadFrequently: true }); cv.width = 640; cv.height = 360; const grab = () => { g.drawImage(R.renderer.domElement, 0, 0, 640, 360); return g.getImageData(0, 0, 640, 360).data; }, draw = R.render; let shot = null;
      R.render = (dt, k) => { draw(dt, k); shot = grab(); }; const { car } = window.__rdv; let last = null, px = car.x, pz = car.z, ordinary = [], jump = [];
      for (let i = 0; i < 260; i++) { await wait(1); const d = Math.hypot(car.x - px, car.z - pz); px = car.x; pz = car.z; if (last && shot) { let e = 0, worst = 0; for (let k = 0; k < shot.length; k += 4) { const q = Math.abs(shot[k] - last[k]) + Math.abs(shot[k + 1] - last[k + 1]); e += q; if (q > worst) worst = q; } (d > 6 ? jump : ordinary).push(e / (shot.length / 4)); } last = shot; }
      R.render = draw; ordinary.sort((a, b) => a - b); return { usual: +ordinary[ordinary.length >> 1].toFixed(2), usualMost: +ordinary.at(-1).toFixed(2), atTheStep: jump.map((q) => +q.toFixed(2)) };
    }, v); console.log("change from one frame to the next,", v, JSON.stringify(d)); assert.ok(d.atTheStep.length && Math.max(...d.atTheStep) <= d.usualMost * 1.15, "the step of the tunnel shows");
  }
  const cost = await browser(page, async () => { const { R } = window.__rdv; await new Promise((r) => setTimeout(r, 1500)); return { calls: R.calls, triangles: R.tris, script: +R.work.toFixed(2) }; }); console.log("menu, drawn per frame", JSON.stringify(cost));
  // ---- taking the wheel: both modes, both gearboxes, both views, early and late in the loop ----
  for (const [mode, gb, view, late] of [["guided", "auto", "bumper", 0], ["guided", "manual", "chase", 1], ["free", "manual", "bumper", 0], ["free", "auto", "chase", 1]]) {
    if ((await state(page)).state !== "menu") { await page.keyboard.press("Escape"); await go("#pmenu"); await wait(0.4); s = await state(page); assert.equal(s.state, "menu"); assert.notEqual(s.title, "none"); }
    await browser(page, (gb, view) => { for (const q of [`[data-gb=${gb}]`, `[data-view=${view}]`]) document.querySelector(q).click(); }, gb, view); await wait(0.3);
    const o = await browser(page, async (mode, late) => {
      const G = window.__rdv, { car, game } = G, frame = () => new Promise((r) => requestAnimationFrame(r)), at = () => G.startMetres(car.x, car.z);
      for (let i = 0; i < 400 && !(late ? at() > 26.5 : at() < 18); i++) await frame();
      const a = { s: at(), x: car.x, z: car.z, th: car.th }, cam = G.R.camera.position.clone(); document.querySelector(`[data-mode=${mode}]`).click(); let t = performance.now(); await frame(); await frame(); const ms = performance.now() - t;
      const b = { s: +at().toFixed(1), moved: Math.hypot(car.x - a.x, car.z - a.z), camera: G.R.camera.position.distanceTo(cam), state: game.state, on: game.on, kmh: car.v * 3.6, gear: car.gear, longest: 0 };
      let cross = null; const t0 = performance.now(); let was = t0; while (performance.now() - t0 < 9000 && !cross) { await frame(); const n = performance.now(); b.longest = Math.max(b.longest, n - was); was = n; if (n - t0 > 700) dispatchEvent(new KeyboardEvent("keydown", { code: "KeyW" })); if (game.on) cross = { s: +at().toFixed(1), t: +game.t.toFixed(2), kmh: Math.round(car.v * 3.6) }; }
      const until = performance.now() + 9000; while (performance.now() < until && !(at() > 172)) await frame(); dispatchEvent(new KeyboardEvent("keyup", { code: "KeyW" })); return { clicked: +a.s.toFixed(1), twoFrames: Math.round(ms), ...b, moved: +b.moved.toFixed(2), camera: +b.camera.toFixed(2), kmh: +b.kmh.toFixed(1), longest: Math.round(b.longest), cross, end: +(at() ?? -1).toFixed(1), crashes: car.crashes, gearThen: car.gear, focus: document.activeElement.tagName };
    }, mode, late); console.log(mode, gb, view, JSON.stringify(o));
    assert.equal(o.state, "drive"); assert.ok(!o.on && o.moved < 2.5 && o.camera < 2.5, "a jump at the click"); assert.ok(o.kmh > 27 && o.kmh < 31); assert.equal(o.gear, gb === "manual" ? 1 : 0); assert.ok(o.cross && o.cross.s >= 50 && o.cross.s < 51.5, "the clock does not start at the line"); assert.equal(o.crashes, 0, "following the bend without steering hits the wall"); assert.ok(o.end > 160, "does not get out of the bend"); assert.equal(o.focus, "BODY");
    await jpg(page, `go-${mode}-${gb}-${view}`); s = await state(page); assert.equal(s.title, "none"); assert.equal(s.target, mode === "free" ? "left" : "/ 8:39");
  }
  // ---- restart from the pause, and R ----
  await page.keyboard.press("Escape"); await wait(0.2); assert.equal((await state(page)).state, "pause"); await jpg(page, "pause"); await go("#prestart"); await wait(0.1); s = await state(page); console.log("restart", JSON.stringify(s)); assert.ok(s.state === "drive" && !s.on && s.t === 0 && s.under && s.kmh > 27); await wait(1);
  await page.keyboard.press("KeyR"); await wait(0.2); s = await state(page); console.log("R in the tunnel", JSON.stringify(s)); assert.ok(s.under && s.state === "drive");
  // ---- a restart far from the start, then the random start ----
  await browser(page, () => { const { car, project } = window.__rdv, [x, z] = project(48.8635, 2.3354); Object.assign(car, { x, z, v: 5 }); }); await wait(0.3); assert.ok((await state(page)).on, "elsewhere in Paris the clock has to run"); await page.keyboard.press("Escape"); await go("#prestart"); await wait(0.2); s = await state(page); assert.ok(s.under && !s.on);
  let last = ""; for (let i = 0; i < 4; i++) { await page.keyboard.press("Escape"); await go("#pmenu"); await wait(0.3); await browser(page, () => document.querySelector("#random").click()); await wait(0.8); const o = await browser(page, () => { const { game, car } = window.__rdv; return { label: game.startAt.label, mode: game.mode, on: game.on, kmh: Math.round(car.v * 3.6), left: document.querySelector("#time").textContent, points: document.querySelector("#scorebox").offsetHeight > 0 }; }); console.log("random", JSON.stringify(o)); assert.ok(o.label !== last && o.mode === "free" && o.on && o.kmh > 15 && o.points && o.left < "8:39.0"); last = o.label; }
  await jpg(page, "random");
  // ---- a mode chosen while Paris is still loading ----
  await page.reload({ waitUntil: "domcontentloaded" }); await wait(1); await browser(page, () => document.querySelector("[data-mode=free]").click()); await wait(1); await jpg(page, "loading"); await page.waitForFunction(() => window.__rdv?.game.state === "drive", { timeout: 90000 }); await wait(1); s = await state(page); console.log("chosen while loading", JSON.stringify(s)); assert.ok(s.title === "none" && s.mode === "free" && s.kmh > 27); assert.equal(await browser(page, () => getComputedStyle(document.querySelector("#loading")).display), "none");
  if (arg === "look") {
    await page.keyboard.press("Escape"); await go("#pmenu"); await browser(page, () => { document.querySelectorAll("style").forEach((q) => q.textContent.includes("visibility:hidden}") && q.textContent.length < 200 && q.remove()); document.querySelector("[data-view=bumper]").click(); });
    for (const [n, width, height, deviceScaleFactor] of [["1280", 1280, 720, 1], ["retina", 1728, 1000, 2], ["wide", 2560, 1300, 1], ["small", 900, 600, 1], ["narrow", 600, 800, 1]]) { await page.setViewport({ width, height, deviceScaleFactor }); await wait(1.6); await jpg(page, "menu-" + n); }
    await page.setViewport({ width: 1280, height: 720 }); await go("#toscores"); await wait(0.3); await jpg(page, "scores");
  }
});
