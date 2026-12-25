// The Grand Palais from fixed places. Usage: node test/grand-palais.mjs <label> [view ...]
// Saves shots/check/grand-palais-<label>/. Coordinates are the building's own axes: q north, p east towards Avenue Winston-Churchill, y above 33 m (references/grand-palais.md).
import { mkdirSync, readFileSync } from "node:fs";
import { offlineGame } from "./offline.mjs";
import { loadMap, terrain } from "../src/data.js";
const [label = "latest", ...only] = process.argv.slice(2);
const dir = "shots/check/grand-palais-" + label + "/"; mkdirSync(dir, { recursive: true });
globalThis.window = { RDV_DATA: readFileSync("data/paris.json.gz").toString("base64") }; await loadMap(() => {});
const w = (q, p) => [233 + 0.0778 * q + 0.997 * p, 1097 - 0.997 * q + 0.0778 * p];
// name: q, p, height above ground, looking at (q, p, y), vertical field of view, neutral light
const views = {
  champs: [175, 95, 0.7, 60, -20, 18, 50], clemenceau: [150, 70, 0.7, 40, -10, 16, 62], avenue: [80, 45, 0.7, 0, 0, 14, 66], bridge: [-190, 60, 0.7, -30, -10, 20, 50],
  front: [0, 60, 3, 0, 0, 17, 62, true], porch: [6, 44, 2, 0, 0, 11, 66, true], northeast: [130, 40, 3, 60, -20, 14, 62, true], southeast: [-150, 45, 3, -80, -10, 16, 62, true], north: [150, -47, 3, 100, -47, 14, 74, true], south: [-160, -47, 3, -100, -47, 14, 70, true],
  west: [-5, -209, 1.7, -5, -190, 12.5, 88, true], westup: [-3, -236, 24, -5, -195, 17, 58, true], linkn: [92, -132, 2, 51, -118, 11, 70, true], southeastc: [-128, 21, 3, -103, -4, 16, 68, true], roofs: [30, 60, 60, 0, -50, 45, 55, true], westn: [12, -212, 1.7, 45, -188, 9, 70, true], corner: [128, 21, 3, 103, -4, 16, 68, true], pier: [-24, 40, 3, -25, 5, 18, 66, true], westside: [-90, -235, 2, -10, -195, 11, 66, true], quadriga: [118, 20, 26, 100, 0, 27, 42, true], air: [150, 130, 80, 0, -50, 15, 50, true], airback: [-140, -270, 80, 0, -90, 15, 50, true], porticoS: [-20, 24, 2, 0, 0, 10, 70, true],
};
await offlineGame("high", async (page) => {
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  await page.evaluate(() => { for (const c of window.__rdv.traffic.cars.splice(0)) c.mesh.visible = false; window.__rdv.R.lockResolution = true; window.__rdv.R.scene.traverse((o) => { if (o.geometry?.type === "CylinderGeometry" && o.material?.toneMapped === false) o.parent.visible = false; }); });
  await page.addStyleTag({ content: "#hud,#flyhelp,#credits,.credits{display:none!important}" });
  for (const [name, v] of Object.entries(views)) {
    if (only.length && !only.includes(name)) continue;
    const [q, p, h, tq, tp, ty, fov, neutral] = v, a = w(q, p), b = w(tq, tp), y = terrain(...a) + h - 33;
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
