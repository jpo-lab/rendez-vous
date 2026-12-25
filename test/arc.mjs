// The Arc de Triomphe from fixed places. Usage: node test/arc.mjs <label> [view ...]
// Saves shots/check/arc-<label>/. Coordinates are the monument's own axes: q north along its width, p east towards the Champs-Élysées.
import { mkdirSync, readFileSync } from "node:fs";
import { offlineGame } from "./offline.mjs";
import { loadMap, terrain } from "../src/data.js";
const [label = "latest", ...only] = process.argv.slice(2);
const dir = "shots/check/arc-" + label + "/"; mkdirSync(dir, { recursive: true });
globalThis.window = { RDV_DATA: readFileSync("data/paris.json.gz").toString("base64") }; await loadMap(() => {});
const P = (q, p) => [-1097.28 + 0.4344 * q + 0.9007 * p, 247.17 - 0.9007 * q + 0.4343 * p];
// name: axes, from, height above ground, towards, height above ground there, vertical field of view, neutral light
const views = {
  avenue: [P, [6, 130], 0.7, [0, 0], 20, 50], roundE: [P, [30, 48], 0.7, [8, 11], 17, 74], roundS: [P, [-52, 22], 0.7, [-14, 8], 16, 70], roundN: [P, [50, -14], 0.7, [14, -4], 16, 74], roundW: [P, [-20, -48], 0.7, [-5, -11], 17, 74], arrive: [P, [-8, -130], 0.7, [0, 0], 20, 50],
  east: [P, [0, 60], 2, [0, 11], 24, 58, true], west: [P, [0, -60], 2, [0, -11], 24, 58, true], north: [P, [72, 0], 2, [22, 0], 24, 58, true], south: [P, [-72, 0], 2, [-22, 0], 24, 58, true], air: [P, [55, 60], 60, [0, 0], 24, 50, true],
  depart: [P, [15, 32], 2, [14.9, 11], 13, 48, true], triomphe: [P, [-15, 32], 2, [-14.9, 11], 13, 48, true], resist: [P, [-15, -32], 2, [-14.9, -11], 13, 48, true], paix: [P, [15, -32], 2, [14.9, -11], 13, 48, true], departside: [P, [26, 20], 2, [15, 12], 13, 60, true],
  upper: [P, [0, 45], 2, [0, 11], 33, 40, true], corner: [P, [38, 30], 2, [22, 11], 36, 50, true], under: [P, [0, 13], 2, [0, -4], 22, 80, true],
};
await offlineGame("high", async (page) => {
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  await page.evaluate(() => { for (const c of window.__rdv.traffic.cars.splice(0)) c.mesh.visible = false; window.__rdv.R.lockResolution = true; window.__rdv.R.scene.traverse((o) => { if (o.geometry?.type === "CylinderGeometry" && o.material?.toneMapped === false) o.parent.visible = false; }); });
  await page.addStyleTag({ content: "#hud,#flyhelp,#credits,.credits{display:none!important}" });
  for (const [name, v] of Object.entries(views)) {
    if (only.length && !only.includes(name)) continue;
    const [w, f, h, t, ty, fov, neutral] = v, a = w(...f), b = w(...t), dy = terrain(...b) + ty - terrain(...a) - h;
    const info = await page.evaluate(async ([a, b, h, dy, fov, neutral]) => {
      const { R, lookFrom, unproject } = window.__rdv, d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      lookFrom(...unproject(...a), h, (Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180) / Math.PI, (Math.atan2(dy, d) * 180) / Math.PI);
      if (!R._set) { R._set = R.render; R._i = R.scene.environmentIntensity; }
      R.render = (dt, s) => { R.camera.fov = fov; R.camera.updateProjectionMatrix(); R.scene.environmentIntensity = neutral ? 3.2 : R._i; R.film.uniforms.grain.value = neutral ? 0 : R.film.uniforms.grain.value; R._set(dt, s); };
      await new Promise((r) => setTimeout(r, 1300)); return { calls: R.calls, tris: +(R.tris / 1e6).toFixed(2), ms: +(R.frameMs || 0).toFixed(1) };
    }, [a, b, h, dy, fov, !!neutral]);
    await page.screenshot({ path: dir + name + ".jpg", type: "jpeg", quality: 88 }); console.log(name, JSON.stringify(info));
  }
});
