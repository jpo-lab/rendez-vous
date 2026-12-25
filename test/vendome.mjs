// Place Vendôme from fixed places. Usage: node test/vendome.mjs <label> [view ...]
// Saves shots/check/vendome-<label>/. Coordinates: metres east and south of the column (references/place-vendome.md).
import { mkdirSync } from "node:fs";
import { offlineGame } from "./offline.mjs";
const [label = "latest", ...only] = process.argv.slice(2);
const dir = "shots/check/vendome-" + label + "/"; mkdirSync(dir, { recursive: true });
// name: x, z, height above ground, looking at (x, y, z), vertical field of view, neutral light
const views = {
  castiglione: [-1.1, 23.1, 1.8, 0, 20, 0, 75, true], paix: [23.9, -19.1, 1.8, 2, 14, 0, 75, true], north: [24, -41, 2.4, 0, 9, 0, 62, true], south: [-24, 44, 2.4, 0, 9, 0, 62, true], game: [-22, 38, 0.6, 4, 10, -8, 62],
  west: [-20, 8, 1.8, -70, 11, -8, 60, true], corner: [-48, 6, 1.8, -80, 12, 20, 62, true], middle: [-26, -14, 1.8, -51, 12, -34, 62, true], base: [15, -2, 1.7, 0, 5, 0, 70, true], top: [16, 18, 30, 0, 38, 0, 40, true],
  street: [66, -92, 1.7, 0, 14, 0, 50, true], air: [70, 90, 75, 0, 8, 0, 55, true], lamp: [-12, 34, 1.7, -16, 4, 28, 50, true],
};
await offlineGame("high", async (page) => {
  await page.click("[data-mode=free]");
  await page.waitForFunction(() => window.__rdv.game.state === "drive");
  await page.evaluate(() => { for (const c of window.__rdv.traffic.cars.splice(0)) c.mesh.visible = false; window.__rdv.R.lockResolution = true; });
  await page.addStyleTag({ content: "#hud,#flyhelp,#credits,.credits{display:none!important}" });
  for (const [name, v] of Object.entries(views)) {
    if (only.length && !only.includes(name)) continue;
    const info = await page.evaluate(async ([x, z, h, tx, ty, tz, fov, neutral]) => {
      const { R, lookFrom, unproject } = window.__rdv, C = [1425.8, 948.25];
      const [lat, lon] = unproject(C[0] + x, C[1] + z), d = Math.hypot(tx - x, tz - z);
      lookFrom(lat, lon, h, (Math.atan2(tx - x, -(tz - z)) * 180) / Math.PI, (Math.atan2(ty - h, d) * 180) / Math.PI);
      if (!R._set) { R._set = R.render; R._i = R.scene.environmentIntensity; }
      R.render = (dt, s) => { R.camera.fov = fov; R.camera.updateProjectionMatrix(); R.scene.environmentIntensity = neutral ? 5 : R._i; R.film.uniforms.grain.value = neutral ? 0 : 1; R._set(dt, s); };
      await new Promise((r) => setTimeout(r, 1300));
      return { calls: R.calls, tris: +(R.tris / 1e6).toFixed(2), ms: +(R.frameMs || 0).toFixed(1) };
    }, v);
    await page.screenshot({ path: dir + name + ".jpg", type: "jpeg", quality: 88 });
    console.log(name, JSON.stringify(info));
  }
});
