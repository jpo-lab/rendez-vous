// Harry's New York Bar: pictures, the barman's cigarette, and the car mounting the pavement towards him: node test/harrys.mjs <label>
// Writes shots/harrys/<label>/*.jpg. Reports how close the car's body ever came to him, whether he stepped back, and whether he came out again.
import { mkdirSync } from "node:fs"; import { offlineGame } from "./offline.mjs";
const label = process.argv[2] || "look", out = `shots/harrys/${label}/`; mkdirSync(out, { recursive: true });
const B = [1629.2, 754.3], r = [-0.8381, -0.5456], n = [0.5456, -0.8381], at = (x, d) => [B[0] + r[0] * x + n[0] * d, B[1] + r[1] * x + n[1] * d];
await offlineGame("high", async (page) => {
  await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 }); await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive"); await page.addStyleTag({ content: "#hud,#flyhelp,#credits,.credits{display:none!important}" });
  await page.evaluate(() => { for (const c of window.__rdv.traffic.cars.splice(0)) c.mesh.visible = false; window.__rdv.R.lockResolution = true; });
  const wait = (n) => page.evaluate((n) => new Promise((r) => { const f = () => (--n > 0 ? requestAnimationFrame(f) : r()); f(); }), n), shot = (name) => page.screenshot({ path: out + name + ".jpg", type: "jpeg", quality: 90 });
  const look = ([x, z], h, [tx, tz], ty) => page.evaluate(([x, z, h, a, p]) => { const R = window.__rdv; R.lookFrom(...R.unproject(x, z), h, a, p); }, [x, z, h, (Math.atan2(tx - x, z - tz) * 180) / Math.PI, (Math.atan2(ty - h, Math.hypot(tx - x, tz - z)) * 180) / Math.PI]);
  await look(at(3.4, 2.3), 1.6, at(4.5, 0.4), 1.35); await wait(9); const round = (t) => page.waitForFunction((t) => { const q = window.__rdv.life.barman.state().round; return q > t && q < t + 0.6; }, { timeout: 40000 }, t);
  await round(5); await shot("hand-low"); await round(8.3); await shot("draws"); await round(10.6); await shot("smoke");
  await look(at(-14, 6.6), 0.6, at(3, 1), 2.4); await wait(9); await shot("from-left"); await look(at(22, 6.6), 0.6, at(3, 1), 2.4); await wait(9); await shot("from-right");
  // the car on the pavement, along the house fronts, at three speeds and from both sides
  for (const [from, dir, kmh, d] of [[-16, 1, 30, 1.5], [22, -1, 45, 1.3], [-22, 1, 70, 1.2]]) {
    const res = await page.evaluate(async ([p, h, v, dir, r]) => { const R = window.__rdv, car = R.car; R.game.state = "drive"; Object.assign(car, { x: p[0], z: p[1], th: h, ph: h, v, crashes: 0 }); let near = 9, back = 0, t = performance.now(), touch = 0; const f = [Math.sin(h), -Math.cos(h)];
      while (performance.now() - t < 5000) { car.th = car.ph = h; if (performance.now() - t < 3000) car.v = v; else car.v *= 0.9; await new Promise((r) => requestAnimationFrame(r)); const s = R.life.barman.state(), a = s.x - car.x, b = s.z - car.z, al = a * f[0] + b * f[1], q = Math.abs(a * f[1] - b * f[0]); near = Math.min(near, Math.hypot(Math.max(0, Math.abs(al) - 2.5), Math.max(0, q - 0.95))); back = Math.max(back, s.back); if (!window.__snap && s.back > 0.6) { window.__snap = 1; } }
      return { nearest: +near.toFixed(2), back: +back.toFixed(2), crashes: car.crashes }; }, [at(from, d), Math.atan2(r[0] * dir, -r[1] * dir), kmh / 3.6, dir, r]);
    console.log(`${kmh} km/h along the pavement, ${d} m from the wall:`, JSON.stringify(res));
  }
  await look(at(3.4, 4.5), 1.6, at(3.8, 0), 1.6); await page.evaluate(() => { const R = window.__rdv; R.car.x += 200; }); await wait(9); console.log("just after", JSON.stringify(await page.evaluate(() => window.__rdv.life.barman.state()))); await shot("in-the-door"); await new Promise((r) => setTimeout(r, 6000)); console.log("6 s later", JSON.stringify(await page.evaluate(() => window.__rdv.life.barman.state()))); await shot("out-again");
}, process.env.PAGE || "rendez-vous.html");
