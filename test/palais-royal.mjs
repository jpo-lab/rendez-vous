// The Comédie-Française, the Palais-Royal and Place Colette from fixed places. Usage: node test/palais-royal.mjs <label> [view ...]
// Saves shots/check/palais-royal-<label>/. Coordinates: metres east, south on the map.
import { mkdirSync, readFileSync } from "node:fs";
import { offlineGame } from "./offline.mjs";
import { loadMap, terrain } from "../src/data.js";
const [label = "latest", ...only] = process.argv.slice(2);
const dir = "shots/check/palais-royal-" + label + "/"; mkdirSync(dir, { recursive: true });
globalThis.window = { RDV_DATA: readFileSync("data/paris.json.gz").toString("base64") }; await loadMap(() => {});
const P = (x, z) => [x, z];
// name: axes, from, height above ground, towards, height above ground there, vertical field of view, neutral light
const views = {
  rohan: [P, [1857, 1455], 0.7, [1893, 1400], 8, 60], place: [P, [1868, 1425], 0.7, [1896, 1396], 8, 64], avenue: [P, [1851, 1362], 0.7, [1890, 1388], 8, 64], back: [P, [1845, 1335], 0.7, [1890, 1400], 8, 55], honore: [P, [1880, 1441], 0.7, [1950, 1440], 6, 55], hotel: [P, [1852, 1400], 0.7, [1874, 1450], 9, 64],
  north: [P, [1885, 1337], 1.7, [1907, 1360], 8, 74, true], corner: [P, [1868, 1410], 1.7, [1895, 1393], 9, 72, true], south: [P, [1897, 1438], 1.7, [1908, 1411], 9, 74, true], west: [P, [1870, 1368], 1.7, [1898, 1376], 9, 74, true], under: [P, [1899, 1412], 1.7, [1925, 1416], 4, 70, true], air: [P, [1840, 1450], 50, [1920, 1400], 8, 50, true],
  colette: [P, [1915, 1432], 1.7, [1943, 1427], 7, 72, true], kiosk: [P, [1907, 1424], 1.7, [1915.3, 1434.3], 3, 74, true], kioskfar: [P, [1889, 1417], 1.7, [1916, 1434], 4, 52, true], mouth: [P, [1908.5, 1431.2], 1.9, [1917, 1434.5], 1.6, 74, true], nymph1: [P, [1867, 1366], 1.7, [1875.4, 1359.7], 3.6, 60, true], nymph2: [P, [1843, 1379], 1.7, [1834.2, 1371.3], 3.6, 60, true],
  palais: [P, [1962, 1487], 1.7, [1976, 1445], 8, 72, true], palaisW: [P, [1955, 1475], 1.7, [1950, 1447], 8, 68, true], palaisE: [P, [1998, 1492], 1.7, [2004, 1467], 8, 68, true], court: [P, [1976, 1452], 1.7, [1986, 1428], 8, 74, true], palair: [P, [1955, 1500], 40, [1978, 1440], 5, 50, true],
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
