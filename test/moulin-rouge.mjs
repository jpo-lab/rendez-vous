// The Moulin Rouge and Place Pigalle from fixed places. Usage: node test/moulin-rouge.mjs <label> [view ...]
// Saves shots/check/moulin-rouge-<label>/. Coordinates: the Moulin Rouge's own axes (references/moulin-rouge.md), or P: metres east, south on the map.
import { mkdirSync, readFileSync } from "node:fs";
import { offlineGame } from "./offline.mjs";
import { loadMap, terrain } from "../src/data.js";
const [label = "latest", ...only] = process.argv.slice(2);
const dir = "shots/check/moulin-rouge-" + label + "/"; mkdirSync(dir, { recursive: true });
globalThis.window = { RDV_DATA: readFileSync("data/paris.json.gz").toString("base64") }; await loadMap(() => {});
const C = 0.9461, S = 0.3239, M = (q, p) => [1634 + C * q - S * p, -906 + S * q + C * p], P = (x, z) => [x, z];
// name: axes, from, height above ground, towards, height above ground there, vertical field of view, neutral light
const views = {
  approach: [P, [1715, -854], 0.7, [1640, -893], 6, 50], drive: [P, [1687, -870], 0.7, [1641, -896], 6, 60], beside: [P, [1667, -877], 0.7, [1640, -897], 7, 70], reverse: [P, [1601, -902], 0.7, [1636, -897], 7, 70],
  match13: [M, [19.7, 48.5], 1.9, [4.6, 5], 8.2, 30, true], front: [M, [4, 38], 2, [4, 5], 8.5, 40, true], mill: [M, [4, 26], 2, [0, 3], 13, 40, true], bar: [M, [15.5, 24], 1.7, [15.5, 8], 7, 52, true], canopy: [M, [-8, 20], 1.7, [2, 6], 5, 62, true], left: [M, [-24, 24], 1.7, [0, 5], 8, 60, true], air: [M, [30, 45], 40, [2, -10], 6, 50, true],
  square: [P, [1992, -660], 0.7, [2002, -686], 2, 65], pigalle: [P, [2026, -685], 0.7, [2050, -698], 2.5, 55], top: [P, [2008, -716.5], 14, [1998, -716.5], 0, 60, true], guimard: [P, [2041.5, -698.4], 1.7, [2052, -696], 1.8, 60, true], guimardside: [P, [2050, -704], 1.7, [2052, -696], 1.9, 62, true], guimardback: [P, [2066, -697.5], 1.7, [2056, -695], 1.5, 55, true], nordsud: [P, [1990.5, -721], 1.7, [1999, -715.6], 1.5, 55, true], nordsudback: [P, [2009.5, -711], 1.7, [2000, -715], 1.8, 55, true], east: [P, [2031, -707.5], 1.7, [2023, -709.4], 0.8, 60, true], fountain: [P, [2012, -672], 1.7, [1999.2, -682.6], 1.5, 55, true], boulevard: [P, [2040, -712], 0.7, [1980, -723], 4, 60],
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
