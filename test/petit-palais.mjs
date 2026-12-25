// The Petit Palais from fixed places. Usage: node test/petit-palais.mjs <label> [view ...]
// Saves shots/check/petit-palais-<label>/. Coordinates are the building's own axes: q north, p east towards Avenue Winston-Churchill, heights as in the Grand Palais test (references/petit-palais.md).
import { mkdirSync, readFileSync } from "node:fs";
import { offlineGame } from "./offline.mjs";
import { loadMap, terrain } from "../src/data.js";
const [label = "latest", ...only] = process.argv.slice(2);
const dir = "shots/check/petit-palais-" + label + "/"; mkdirSync(dir, { recursive: true });
globalThis.window = { RDV_DATA: readFileSync("data/paris.json.gz").toString("base64") }; await loadMap(() => {});
const w = (q, p) => [233 + 0.0778 * q + 0.997 * p, 1097 - 0.997 * q + 0.0778 * p];
// name: q, p, height above ground, looking at (q, p, y), vertical field of view, neutral light
const views = {
  champs: [190, 60, 0.7, 40, 95, 14, 56], avenue: [85, 46, 0.7, 0, 95, 13, 66], avenueN: [-85, 50, 0.7, 0, 95, 13, 66], bridge: [-190, 30, 0.7, -30, 100, 16, 50],
  front: [-1.6, 28, 3, -1.6, 95, 13, 66, true], porch: [-12, 62, 2, -1.6, 92, 13, 74, true], wingN: [40, 58, 2, 28, 92, 10, 70, true], pavN: [78, 62, 2, 55, 95, 13, 70, true], pavS: [-82, 62, 2, -58, 95, 13, 70, true],
  sideN: [100, 140, 2, 50, 130, 11, 74, true], sideS: [-104, 140, 2, -52, 130, 11, 74, true], rear: [-1.6, 215, 2, -1.6, 170, 12, 74, true], rearN: [55, 205, 2, 30, 165, 12, 70, true],
  air: [90, 20, 70, -5, 125, 8, 52, true], airback: [-90, 260, 80, 0, 125, 8, 48, true], court: [-1.6, 128, 6, -1.6, 100, 9, 80, true], dome: [-10, 20, 24, -1.6, 95, 26, 34, true],
  steps: [-1, 72, 1.7, 0, 92, 4.5, 56, true], group: [-15, 76, 1.7, -8, 87, 4, 50, true], arch: [-1, 66, 1.7, 0, 92, 18, 60, true], pavF: [-58, 74, 1.7, -55, 91, 10, 74, true], endN: [86, 100, 1.7, 65, 102, 10, 78, true], rearC: [2, 192, 1.7, 0, 174, 11, 74, true], pass: [20, 47, 0.7, -8, 92, 9, 70],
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
