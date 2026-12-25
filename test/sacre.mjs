// The Montmartre hilltop from fixed places. Usage: node test/sacre.mjs <label> [view ...]
// Saves shots/check/sacre-<label>/. Coordinates are the basilica's own axes: q east, p south, y above 119 m (references/sacre-coeur.md).
import { mkdirSync, readFileSync } from "node:fs";
import { offlineGame } from "./offline.mjs";
import { loadMap, terrain } from "../src/data.js";
const [label = "latest", ...only] = process.argv.slice(2);
const dir = "shots/check/sacre-" + label + "/"; mkdirSync(dir, { recursive: true });
globalThis.window = { RDV_DATA: readFileSync("data/paris.json.gz").toString("base64") }; await loadMap(() => {});
const C = Math.cos(4.47 / 57.2958), S = Math.sin(4.47 / 57.2958), w = (q, p) => [2423 + C * q + S * p, -1187 - S * q + C * p], qp = (x, z) => [C * (x - 2423) - S * (z + 1187), S * (x - 2423) + C * (z + 1187)];
// name: q, p, height above ground, looking at (q, p, y), vertical field of view, neutral light
const T = (x, z, h, tx, tz, ty, fov, n) => [...qp(x, z), h, ...qp(tx, tz), ty, fov, n]; // the same in map metres
const views = {
  front: [2, 100, 2, 0, 0, 40, 46], neutral: [2, 100, 2, 0, 0, 40, 46, true], arrive: [-34, 62, 0.7, -2, 20, 22, 62], bay: [1, 60, 1.2, 0, 20, 24, 75], facade: [0, 75, 12, 0, 32, 25, 38, true], portico: [-9, 56, 2, 2, 36, 12, 60, true],
  sw: [-34, 52, 1.7, -8, 10, 27, 72, true], west: [-37, -24, 1.7, -8, 6, 26, 78, true], tower: [-30, -62, 1.7, -6, -50, 40, 88, true], rear: [-34, -80, 1.7, -2, -40, 38, 80, true], air: [70, 110, 75, 0, -5, 35, 45, true], back: [-80, -120, 60, 0, -20, 32, 45, true], match: [14.75, 262, 40, 0, 0, 34, 20, true],
  pierre: T(2284, -1187, 1.7, 2330, -1190, 17, 48, true), pierreE: T(2400, -1168, 1.7, 2372, -1188, 18, 62, true), pierreA: T(2300, -1140, 30, 2350, -1190, 14, 45, true),
  tertreN: T(2256, -1163, 1.7, 2268, -1200, 12, 70, true), tertreW: T(2262, -1172, 1.7, 2236, -1172, 12, 75, true), tertreS: T(2258, -1178, 1.7, 2256, -1148, 12, 72, true), tertreE: T(2250, -1160, 1.7, 2284, -1172, 12, 70, true),
  norvins: T(2249, -1194.5, 1.2, 2300, -1187, 9, 60), arriveT: T(2250, -1190, 0.7, 2320, -1190, 14, 62), square: T(2245, -1160, 1.6, 2275, -1192, 12, 65), tertreA: T(2235, -1125, 32, 2262, -1178, 8, 50, true), look2: T(2262, -1178, 1.7, 2350, -1188, 24, 60),
};
await offlineGame("high", async (page) => {
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  await page.evaluate(() => { for (const c of window.__rdv.traffic.cars.splice(0)) c.mesh.visible = false; window.__rdv.R.lockResolution = true; window.__rdv.R.scene.traverse((o) => { if (o.geometry?.type === "CylinderGeometry" && o.material?.toneMapped === false) o.parent.visible = false; }); });
  await page.addStyleTag({ content: "#hud,#flyhelp,#credits,.credits{display:none!important}" });
  for (const [name, v] of Object.entries(views)) {
    if (only.length && !only.includes(name)) continue;
    const [q, p, h, tq, tp, ty, fov, neutral] = v, a = w(q, p), b = w(tq, tp), y = terrain(...a) + h - 119;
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
