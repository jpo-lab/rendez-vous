// Place de la Concorde, bridge and Assembly from fixed places. Usage: node test/concorde.mjs <label> [view ...]
// Saves shots/check/concorde-<label>/. Coordinates are map metres (x east, z south); the height looked at is above the ground at the target.
import { mkdirSync, readFileSync } from "node:fs";
import { offlineGame } from "./offline.mjs";
import { loadMap, terrain } from "../src/data.js";
const [label = "latest", ...only] = process.argv.slice(2);
const dir = "shots/check/concorde-" + label + "/"; mkdirSync(dir, { recursive: true });
globalThis.window = { RDV_DATA: readFileSync("data/paris.json.gz").toString("base64") }; await loadMap(() => {});
// name: from x, z, height above ground, to x, z, height above ground there, vertical field of view, neutral light
const views = {
  obelisk: [790, 1190, 1.7, 816.45, 1170.3, 13, 62], obeliskN: [805, 1178, 1.7, 816.45, 1170.3, 8, 80, true], text: [806.5, 1165.6, 3, 816.45, 1170.3, 4.5, 50, true], top: [790, 1158, 22, 816.45, 1170.3, 27, 26, true], south: [813, 1181, 6, 816.45, 1170.3, 8, 75, true],
  fleuves: [828, 1129, 1.7, 844.1, 1113, 3.6, 48, true], fleuvesD: [815, 1140, 0.8, 844.1, 1113, 6, 50], mers: [795, 1205, 1.7, 788.7, 1227.8, 4, 48, true], figures: [836, 1121, 2.4, 844.1, 1113, 3, 50, true], basin: [812, 1120, 6, 844.1, 1113, 3, 28, true],
  north: [826, 1100, 1.7, 880, 990, 11, 55], crillon: [810, 1045, 1.7, 836, 983, 11, 55, true], marine: [905, 1085, 1.7, 943, 1036, 11, 58, true], portico: [797, 995, 1.7, 809, 971, 11, 75, true], colonnade: [838, 1010, 1.7, 850, 992, 10, 80, true], royale: [893.5, 1040, 1.7, 893, 1000, 9, 60, true], arcade: [905, 1048, 1.7, 940, 1033, 6, 70, true], corner: [772, 985, 1.7, 805, 968, 10, 70, true], roof: [800, 1060, 45, 860, 990, 12, 45, true],
  city: [845, 1268, 1.7, 855.4, 1286.2, 4, 50, true], strasbourg: [915, 1145, 1.7, 931.6, 1128.5, 4, 45, true], rostral: [892, 1180, 1.7, 900.1, 1193.2, 4.5, 48, true], marly: [735, 1125, 1.7, 725.6, 1108.3, 4, 50, true],
  bridge: [748, 1312, 1.7, 641.9, 1532, 13, 45], parapet: [716, 1412, 1.7, 700, 1432, 0.5, 60, true], river: [752, 1385, 0.5, 690, 1450, 6, 60, true],  pier: [738, 1404, -5, 730, 1398, -4, 60, true], under: [742, 1395, -5, 712, 1387, -2, 60, true], mersS: [775, 1245, 1.7, 788.7, 1227.8, 4, 40, true], pCrillon: [799.6, 1070.7, 3, 840.5, 985, 10.5, 44, true], pMarine: [906.8, 1116.9, 3, 945.5, 1035.6, 10.5, 44, true], pMers: [804, 1221, 1.7, 788.7, 1227.8, 4.4, 38, true], pObelisk: [856, 1196, 1.7, 816.45, 1170.3, 16.5, 44, true], pBridge: [755.5, 1353.3, 8.5, 690, 1450, 8, 46, true], lamps: [735, 1342, 1.2, 675, 1462, 2, 45], side: [800, 1400, 2, 706, 1398, 6, 50, true], deck: [741, 1330, 8, 700, 1412, 0, 50, true], quay: [775, 1340, 2, 700, 1400, 3, 45, true],
  assembly: [664, 1485, 1.7, 641.9, 1532, 13, 60], assemblyN: [664, 1485, 1.7, 641.9, 1532, 14, 60, true], pediment: [661, 1492, 14, 641.9, 1532, 24, 40, true], steps: [655, 1510, 1.7, 650, 1532, 8, 85, true], wing: [630, 1492, 1.7, 612, 1535, 11, 55, true], wingE: [690, 1520, 1.7, 670, 1550, 11, 60, true], air: [745, 1330, 60, 700, 1450, 0, 55, true], square: [700, 1280, 70, 830, 1120, 0, 55, true],
};
await offlineGame("high", async (page) => {
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  await page.evaluate(() => { for (const c of window.__rdv.traffic.cars.splice(0)) c.mesh.visible = false; window.__rdv.R.lockResolution = true; window.__rdv.R.scene.traverse((o) => { if (o.geometry?.type === "CylinderGeometry" && o.material?.toneMapped === false) o.parent.visible = false; }); });
  await page.addStyleTag({ content: "#hud,#flyhelp,#credits,.credits{display:none!important}" });
  for (const [name, v] of Object.entries(views)) {
    if (only.length && !only.includes(name)) continue;
    const [q, p, h, tq, tp, ty, fov, neutral] = v, a = [q, p], b = [tq, tp], y = terrain(...a) + h - terrain(...b);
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
