// Sainte-Trinité and its square from fixed places. Usage: node test/trinite.mjs <label> [view ...]
// Saves shots/check/trinite-<label>/. Coordinates are the church's own axes: q east, p towards the front, y above 35.6 m (references/sainte-trinite.md).
import { mkdirSync, readFileSync } from "node:fs";
import { offlineGame } from "./offline.mjs";
import { loadMap, terrain } from "../src/data.js";
const [label = "latest", ...only] = process.argv.slice(2);
const dir = "shots/check/trinite-" + label + "/"; mkdirSync(dir, { recursive: true });
globalThis.window = { RDV_DATA: readFileSync("data/paris.json.gz").toString("base64") }; await loadMap(() => {});
const C = 0.9596, S = 0.2813, w = (q, p) => [1580.3 + C * q + S * p, -107.6 - S * q + C * p];
// name: q, p, height above ground, looking at (q, p, y), vertical field of view, neutral light
const views = {
  approach: [2, 172, 1.6, 0, 0, 33, 26], drive: [3, 100, 0.7, 0, 0, 20, 62], square: [22, 62, 0.7, 0, 0, 20, 70], blanche: [53, 22, 0.7, 5, 0, 18, 70],
  front: [0, 60, 9, 0, 0, 30, 62, true], match29: [52.2, 41.2, 3, 0, 0, 27, 62, true], corner: [20, 24, 3, 9, 4, 13, 70, true], porch: [6, 30, 3, 0, 4, 9, 50, true], tower: [28, 40, 30, 0, 0, 44, 48, true], rose: [0, 34, 14, 0, 4, 16, 46, true],
  turret: [36, 22, 22, 15, -7, 28, 26, true], side: [23, -4, 1.7, 14, -50, 14, 74, true], morlot: [-23, 2, 1.7, -15, -40, 12, 74, true], rear: [26, -98, 1.7, 2, -76, 12, 80, true], rearW: [-26, -100, 1.7, -4, -76, 12, 80, true], air: [75, 60, 60, 0, -30, 20, 48, true], airback: [-70, -130, 60, 0, -40, 15, 48, true],
  rim: [3, 24, 1.3, 1, 17, -2, 50, true], stairs: [27, 19, 2, 12, 7, -0.5, 60, true], gate: [9, 58, 1.7, 0, 49, 0.5, 60, true], fountain: [0, 30, 1.6, 0, 9, 1.5, 60, true], through: [30, 0, 0.8, 0, 0, 3, 50], inside: [9, 0, 1.6, -13, 0, 4, 75, true],
};
await offlineGame("high", async (page) => {
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  await page.evaluate(() => { for (const c of window.__rdv.traffic.cars.splice(0)) c.mesh.visible = false; window.__rdv.R.lockResolution = true; window.__rdv.R.scene.traverse((o) => { if (o.geometry?.type === "CylinderGeometry" && o.material?.toneMapped === false) o.parent.visible = false; }); });
  await page.addStyleTag({ content: "#hud,#flyhelp,#credits,.credits{display:none!important}" });
  for (const [name, v] of Object.entries(views)) {
    if (only.length && !only.includes(name)) continue;
    const [q, p, h, tq, tp, ty, fov, neutral] = v, a = w(q, p), b = w(tq, tp), y = terrain(...a) + h - 35.6;
    const info = await page.evaluate(async ([a, b, h, dy, fov, neutral]) => {
      const { R, lookFrom, unproject } = window.__rdv, d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      lookFrom(...unproject(...a), h, (Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180) / Math.PI, (Math.atan2(dy, d) * 180) / Math.PI);
      if (!R._set) { R._set = R.render; R._i = R.scene.environmentIntensity; }
      R.render = (dt, s) => { R.camera.fov = fov; R.camera.updateProjectionMatrix(); R.scene.environmentIntensity = neutral ? 3.2 : R._i; R.film.uniforms.grain.value = neutral ? 0 : R.film.uniforms.grain.value; R._set(dt, s); };
      await new Promise((r) => setTimeout(r, 1300)); return { calls: R.calls, tris: +(R.tris / 1e6).toFixed(2), ms: +(R.frameMs || 0).toFixed(1) };
    }, [a, b, h, ty - y, fov, !!neutral]);
    await page.screenshot({ path: dir + name + ".jpg", type: "jpeg", quality: 88 }); console.log(name, JSON.stringify(info));
  }
});
