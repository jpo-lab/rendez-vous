// The Mercedes from close by: node test/hero.mjs <label>. Pictures in shots/hero/<label>/
import { offlineGame } from "./offline.mjs"; import { mkdirSync } from "node:fs";
const dir = `shots/hero/${process.argv[2] ?? "now"}/`; mkdirSync(dir, { recursive: true });
await offlineGame("high", async (page) => {
  await page.setViewport({ width: 1280, height: 820, deviceScaleFactor: 1.5 });
  await page.click("[data-view=chase]"); await page.evaluate(() => window.__rdv.start("Avenue de l’Opéra")); await page.waitForFunction(() => window.__rdv.game.state === "drive"); await new Promise((r) => setTimeout(r, 1500));
  await page.addStyleTag({ content: "#hud,#mute,#flyhelp{display:none!important}" }); await page.screenshot({ path: dir + "driver.png" });
  // the camera is put by hand after the game has placed it: [ahead, to the right, up, look up, look ahead, look right, lens]
  for (const [n, a, r, h, ly, la = 0, lr = 0, fov = 42] of [["rear", -5.4, 0.9, 1.25, 0.7], ["quarter", -4.4, 3.2, 1.2, 0.7], ["side", 0.1, 5.4, 1.0, 0.7], ["front", 4.6, -3.2, 1.15, 0.65], ["face", 7.5, 0, 0.95, 0.65, 0, 0, 20], ["lamp", 4.1, -1.5, 0.95, 0.66, 2.3, -0.5, 34], ["tail", -4.2, 1.5, 1.05, 0.66, -2.3, 0.5, 36], ["cabin", -0.42, 0.12, 1.12, 0.82, 0.9, -0.25, 70]]) {
    await page.evaluate((a, r, h, ly, la, lr, fov) => { const { R, car } = window.__rdv, own = (R.own ??= R.render); R.lockResolution = true; R.render = (dt, s) => { const c = R.camera, f = [Math.sin(car.th), -Math.cos(car.th)], g = [Math.cos(car.th), Math.sin(car.th)]; c.position.set(car.x + f[0] * a + g[0] * r, car.y + h, car.z + f[1] * a + g[1] * r); c.lookAt(car.x + f[0] * la + g[0] * lr, car.y + ly, car.z + f[1] * la + g[1] * lr); c.fov = fov; c.updateProjectionMatrix(); own(dt, s); }; }, a, r, h, ly, la, lr, fov);
    await new Promise((r) => setTimeout(r, 1200)); await page.screenshot({ path: dir + n + ".png" });
  }
  console.log(await page.evaluate(() => { let t = 0, m = 0; window.__rdv.hero.group.traverse((o) => { if (o.isMesh) { m++; t += (o.geometry.index?.count ?? o.geometry.attributes.position?.count ?? 0) / 3; } }); return `meshes ${m} triangles ${t}`; }));
});
