// Louvre courtyard and Place du Carrousel from fixed places. Usage: node test/louvre.mjs <label> [view ...]
// Saves shots/check/louvre-<label>/. Coordinates are in the building's own axes (references/louvre-carrousel.md).
import { mkdirSync } from "node:fs";
import { offlineGame } from "./offline.mjs";
const [label = "latest", ...only] = process.argv.slice(2);
const dir = "shots/check/louvre-" + label + "/"; mkdirSync(dir, { recursive: true });
// name: u, v, height above ground, looking at (u, v, y), vertical field of view, neutral light
const views = {
  carrousel: [-168, -28, 1.7, -45, 40, 14, 46], carrouselN: [-168, -28, 1.7, -45, 40, 14, 46, true], // like the photo m1
  north: [-150, 38, 1.7, -55, -62, 15, 50, true], court: [-60, 14, 1.7, 10, -30, 12, 60, true], colbert: [70, 55, 16.5, 73, -62, 15, 50, true], // colbert: like the photo s3
  richelieu: [-30, -8, 1.7, -6, -62, 19, 55, true], sully: [55, 0, 1.7, 126, 0, 18, 45, true], rohan: [-150, -50, 12, -140, -140, 12, 60, true],
  link: [-120, -80, 1.7, -103, -125, 10, 60, true], courtD: [-60, 14, 1.7, 10, -30, 12, 60], glassD: [30, 16, 1.7, 0, 0, 9, 65], basin: [-30, 58, 1.7, 0, 0, 5, 60], sullyD: [55, 0, 1.7, 126, 0, 18, 45],
  // The author's two missing corners
  cornerN: [97.5, -29.3, 21, 124, -66, 16, 60], cornerS: [100, 20, 8, 131, 64, 12, 60], jets: [6, 56, 1.7, 30, 20, 2.5, 55], jetsN: [52, -8, 1.7, 26, -30, 3, 60, true],
  south: [-128, 40, 1.7, -112, 128, 12, 60, true], pool: [-20, 48, 2.2, -10, 0, 1, 60], poolN: [30, -50, 1.2, 10, 0, 2, 60, true], king: [-60, 4, 1.7, -62.3, 17.5, 5.2, 48, true], statue: [-78, 34, 1.7, -64, 12, 8, 50, true], air: [-190, 60, 75, -40, -10, 5, 55, true], drive: [-176, 20, 1.0, -112, -130, 12, 60], glass: [30, 16, 1.7, 0, 0, 9, 65, true], island: [-125, 60, 17, -138, 0, 0, 55, true],
};
await offlineGame("high", async (page) => {
  await page.click("[data-mode=free]");
  await page.waitForFunction(() => window.__rdv.game.state === "drive");
  await page.evaluate(() => { for (const c of window.__rdv.traffic.cars.splice(0)) c.mesh.visible = false; window.__rdv.R.lockResolution = true; });
  await page.addStyleTag({ content: "#hud,#flyhelp,#credits,.credits{display:none!important}" });
  for (const [name, v] of Object.entries(views)) {
    if (only.length && !only.includes(name)) continue;
    const info = await page.evaluate(async ([x, z, h, tx, tz, ty, fov, neutral]) => {
      const { R, lookFrom } = window.__rdv, KZ = 111132.92, o = [1896.66, 1666.79];
      const w = (a, b) => [o[0] + 0.9322 * a - 0.362 * b, o[1] + 0.362 * a + 0.9322 * b];
      const p = w(x, z), q = w(tx, tz), un = window.__rdv.unproject;
      const [lat, lon] = un(p[0], p[1]), d = Math.hypot(q[0] - p[0], q[1] - p[1]);
      lookFrom(lat, lon, h, (Math.atan2(q[0] - p[0], -(q[1] - p[1])) * 180) / Math.PI, (Math.atan2(ty - h, d) * 180) / Math.PI);
      if (!R._set) { R._set = R.render; R._i = R.scene.environmentIntensity; }
      R.render = (dt, s) => { R.camera.fov = fov; R.camera.updateProjectionMatrix(); R.scene.environmentIntensity = neutral ? 5 : R._i; R.film.uniforms.grain.value = neutral ? 0 : 1; R._set(dt, s); };
      await new Promise((r) => setTimeout(r, 1300));
      return { calls: R.calls, tris: +(R.tris / 1e6).toFixed(2), ms: +(R.frameMs || 0).toFixed(1) };
    }, v);
    await page.screenshot({ path: dir + name + ".jpg", type: "jpeg", quality: 88 });
    console.log(name, JSON.stringify(info));
  }
});
