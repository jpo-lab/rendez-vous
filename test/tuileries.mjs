// Carrousel garden and Jardin des Tuileries from fixed places. Usage: node test/tuileries.mjs <label> [view ...]
// Saves shots/check/tuileries-<label>/. Coordinates are in the garden's own axes (references/tuileries.md).
import { mkdirSync } from "node:fs";
import { offlineGame } from "./offline.mjs";
const [label = "latest", ...only] = process.argv.slice(2);
const dir = "shots/check/tuileries-" + label + "/"; mkdirSync(dir, { recursive: true });
// Garden axes: s runs from the Grand Bassin towards Place de la Concorde, t towards the Seine, in metres.
// name: s, t, height above ground, looking at (s, t, y), vertical field of view, neutral light
const views = {
  arch: [-250, -14, 1.7, -294, 1, 9, 50, true], archW: [-335, 6, 1.7, -294, 0, 9, 50, true], hedges: [-262, 4, 1.7, -190, -30, 1, 60, true], carrAir: [-330, 70, 60, -215, 0, 0, 60, true],
  marsan: [-185, -60, 1.7, -215, -140, 14, 60, true], flore: [-200, 50, 1.7, -190, 150, 14, 65, true], palaceW: [-60, -95, 1.7, -170, -140, 18, 55, true],
  terrace: [-150, 6, 1.7, -60, 0, 0, 60, true], bassin: [-45, 8, 1.7, 5, 0, 1, 60, true], carre: [-75, 30, 1.7, 0, -20, 2, 60, true], allee: [90, 2, 1.7, 300, 0, 8, 50, true], grove: [170, 50, 1.7, 240, 20, 4, 60, true],
  octo: [365, 10, 1.7, 450, 0, 3, 60, true], octoE: [470, 5, 1.7, 300, 0, 8, 55, true], ramp: [470, 12, 1.7, 540, 45, 5, 60, true], gate: [505, 0, 1.7, 560, 0, 7, 55, true], gateW: [592, 6, 1.7, 556, 0, 6, 55, true],
  pArc: [-326, 20, 1.7, -295, 1, 7.5, 45, true], pAile: [-62, -48, 1.7, -190, -142, 19, 42, true], pFlore: [-20, -30, 1.7, -176, 118, 17, 42, true], pLions: [-245, 62, 1.7, -274, 124, 12, 62, true], pPond: [372, -14, 1.7, 440, 12, 4, 60, true], pGate: [542, -4, 1.7, 558, 11, 4.4, 60, true], pView: [-36, 24, 1.7, -150, -100, 9, 50, true], pJeu: [434, -124, 1.7, 452, -130, 6, 75, true], quad: [-312, 4, 16, -294, 0, 16.5, 40, true],
  arch2: [-318, -8, 1.7, -294, 0, 7.5, 60, true], archE: [-274, 3, 1.7, -294, 0, 7.5, 60, true], vault: [-303, 0, 1.4, -240, 0, 4, 60, true], lions: [-262, 95, 1.7, -266, 126, 9, 65, true], orangE: [560, 135, 1.7, 531, 121, 5, 60, true], jeuE: [430, -118, 1.7, 445, -129, 5, 65, true], yews: [-262, 10, 1.7, -200, 45, 1, 60, true], pilier: [545, -4, 1.7, 556, -16, 7, 60, true],
  orang: [430, 60, 1.7, 485, 120, 6, 60, true], jeu: [420, -60, 1.7, 480, -128, 8, 60, true], concorde: [585, -10, 1.7, 665, 0, 14, 60, true], air1: [-160, 90, 70, -20, 0, 0, 60, true], air2: [330, 120, 90, 480, 0, 0, 60, true], air3: [90, 110, 70, 240, 0, 0, 60, true],
  dawnArch: [-200, 4, 1.0, -294, 0, 8, 55], dawnAxis: [-150, 0, 1.0, 100, 0, 6, 55], dawnAllee: [70, 0, 1.0, 400, 0, 5, 55], dawnOcto: [500, -4, 1.0, 380, 0, 5, 60], dawnGate: [460, 3, 1.0, 600, 0, 8, 55], dawnConc: [590, 20, 1.0, 556, 0, 6, 60],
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
      const w = (s, t) => { const a = -523.8 - 0.99693 * s - 0.0783 * t, b = -18.7 - 0.0783 * s + 0.99693 * t; return [o[0] + 0.9322 * a - 0.362 * b, o[1] + 0.362 * a + 0.9322 * b]; };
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
