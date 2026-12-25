// The Caulaincourt bridge, Avenue Junot, Place Marcel-Aymé and the two mills from fixed places. Usage: node test/galette.mjs <label> [view ...]
// Saves shots/check/galette-<label>/. Coordinates: metres east, south on the map.
import { mkdirSync, readFileSync } from "node:fs";
import { offlineGame } from "./offline.mjs";
import { loadMap, terrain } from "../src/data.js";
const [label = "latest", ...only] = process.argv.slice(2);
const dir = "shots/check/galette-" + label + "/"; mkdirSync(dir, { recursive: true });
globalThis.window = { RDV_DATA: readFileSync("data/paris.json.gz").toString("base64") }; await loadMap(() => {});
const P = (x, z) => [x, z];
// name: axes, from, height above ground, towards, height above ground there, vertical field of view, neutral light
const views = {
  bridgestart: [P, [1531, -1053], 0.7, [1600, -1121], 1.6, 60], bridge: [P, [1580, -1100], 0.7, [1640, -1160], 1.5, 60], bridgewalk: [P, [1568.6, -1081.4], 1.7, [1610, -1122], 1.3, 55, true], bridgeair: [P, [1560, -1135], 26, [1605, -1118], 0, 50, true], bridgeunder: [P, [1572, -1124], 1.7, [1598, -1114], 2, 60, true], bridgeend: [P, [1625, -1146], 0.7, [1650, -1172], 1.6, 60],
  junot: [P, [1873, -1390], 0.7, [1884, -1356], 5, 60], tzara: [P, [1899.5, -1360.5], 1.7, [1889, -1347], 8, 72, true], tzaraup: [P, [1894, -1352.5], 1.7, [1889, -1346.5], 7, 85, true],
  place: [P, [2010, -1301], 0.7, [2050, -1283], 2, 60], passe: [P, [2041, -1289], 1.7, [2058.3, -1283.5], 1.6, 45, true], passeclose: [P, [2053.6, -1281.4], 1.7, [2057.7, -1284.4], 1.6, 60, true], norvins: [P, [2038, -1283.5], 0.7, [2062, -1272], 1.6, 60],
  girardon: [P, [2012, -1300], 0.7, [1990, -1267], 8, 60], milldrive: [P, [2007, -1276], 0.7, [1990, -1267], 9, 65], corner: [P, [1998, -1250], 1.7, [1990, -1266], 9, 62, true], lepic: [P, [1986, -1251], 1.7, [1990, -1265], 7, 70, true], millair: [P, [2012, -1240], 24, [1989, -1267], 8, 45, true],
  blute: [P, [1925, -1262], 1.7, [1929, -1296], 14, 60, true], blutejunot: [P, [1938, -1337], 1.7, [1929, -1297], 16, 60, true], bluteair: [P, [1955, -1320], 32, [1929, -1297], 8, 40, true],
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
