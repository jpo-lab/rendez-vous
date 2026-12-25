// Palais Garnier from fixed places. Usage: node test/garnier.mjs <label> [view ...]
// Saves shots/check/garnier-<label>/. Coordinates are in the building's own axes (references/palais-garnier.md).
import { mkdirSync } from "node:fs";
import { offlineGame } from "./offline.mjs";
const [label = "latest", ...only] = process.argv.slice(2);
const dir = "shots/check/garnier-" + label + "/"; mkdirSync(dir, { recursive: true });
// name: x, z, height above ground, looking at (x, y, z), vertical field of view, neutral light
const views = {
  photo: [0, 52, 1.7, 0, 16.9, 0, 39.6], neutral: [0, 52, 1.7, 0, 16.9, 0, 39.6, true], // solved for the 2018 photo: same place, same lens
  oblique: [-30, 44, 1.7, 0, 15, 0, 50], left: [-20, 34, 2, -21, 17, 0, 55, true], loggia: [3, 30, 8, 3, 16, 0, 40, true],
  dance: [21, 18, 1.8, 20, 6, 0, 45, true], attic: [8, 40, 22, 12, 28, -4, 40, true],
  halevy: [55, 6, 0.6, 44, 14, -45, 62], side: [66, -30, 1.6, 34, 14, -45, 60, true], air: [75, 75, 70, 0, 25, -45, 50, true],
  avenue: [66, 235, 0.6, 0, 16, 0, 40],
  back: [0, -205, 1.7, 0, 20, -130, 60, true], backWest: [-58, -190, 1.7, -8, 18, -130, 60, true], backEast: [52, -190, 1.7, 8, 18, -130, 60, true], backAir: [40, -215, 60, 0, 22, -110, 50, true], diaghilev: [-12, -176, 0.75, 0, 16, -140, 62],
};
await offlineGame("high", async (page) => {
  await page.click("[data-mode=free]");
  await page.waitForFunction(() => window.__rdv.game.state === "drive");
  await page.evaluate(() => { for (const c of window.__rdv.traffic.cars.splice(0)) c.mesh.visible = false; window.__rdv.R.lockResolution = true; });
  await page.addStyleTag({ content: "#hud,#flyhelp,#credits,.credits{display:none!important}" });
  for (const [name, v] of Object.entries(views)) {
    if (only.length && !only.includes(name)) continue;
    const info = await page.evaluate(async ([x, z, h, tx, ty, tz, fov, neutral]) => {
      const { R, lookFrom } = window.__rdv, KZ = 111132.92, o = [1613.65, 515.5];
      const w = (a, b) => [o[0] + 0.9621 * a + 0.2728 * b, o[1] - 0.2728 * a + 0.9621 * b];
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
