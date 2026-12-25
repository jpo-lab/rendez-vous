// The far bank of the Seine and its bridges from fixed places. Usage: [BARE=1] node test/far-bank.mjs <label> [view ...]
// Saves shots/check/bank-<label>/.
import { mkdirSync, readFileSync } from "node:fs";
import { offlineGame } from "./offline.mjs";
import { loadMap, terrain } from "../src/data.js";
const [label = "latest", ...only] = process.argv.slice(2);
const dir = "shots/check/bank-" + label + "/"; mkdirSync(dir, { recursive: true });
globalThis.window = { RDV_DATA: readFileSync("data/paris.json.gz").toString("base64") }; await loadMap(() => {});
const G = (x, z) => [x, z], O = (u, v) => [1145 + 0.9134 * u + 0.4071 * v, 1715 + 0.4071 * u - 0.9134 * v]; // map metres; metres along and out from Orsay's quay front
// name: axes, from, height above ground, towards, height above ground there, vertical field of view, neutral light
const views = {
  driveSalm: [G, [1080, 1486], 0.7, [1070, 1686], 6, 60], driveOrsay: [G, [1173, 1533], 0.7, [1250, 1760], 14, 60], driveOrsay2: [G, [1308, 1603], 0.7, [1220, 1745], 14, 60], driveRoyal: [G, [1464, 1676], 0.7, [1475, 1745], 2, 60], driveAhead: [G, [1405, 1650], 0.7, [1500, 1699], 2, 60], driveCarrousel: [G, [1677, 1755], 0.7, [1706, 1782], 5, 60], driveInst: [G, [1697, 1763], 0.7, [1975, 2085], 20, 45],
  orsay: [G, [1235, 1600], 1.7, [1235, 1753], 12, 62, true], orsayNW: [G, [1090, 1590], 6, [1165, 1723], 13, 60, true], orsayE: [G, [1375, 1660], 1.7, [1270, 1772], 12, 60, true], orsayClock: [O, [46, 55], 6, [46, 0], 22, 40, true], orsayBay: [O, [82, 40], 5, [82, 0], 12, 55, true], orsayW: [O, [20, 40], 8, [20, 0], 14, 60, true],
  salm: [G, [1100, 1622], 6, [1068, 1690], 7, 60, true], salmC: [G, [1100, 1655], 3, [1076, 1688], 8, 62, true], cdc: [G, [1425, 1715], 3, [1345, 1806], 8, 60, true],
  inst: [G, [2015, 1985], 8, [1978, 2070], 18, 66, true], instC: [G, [1990, 2035], 3, [1978, 2070], 18, 72, true], instFar: [G, [1890, 1850], 6, [1978, 2070], 12, 40, true], instW: [G, [1945, 1995], 6, [1960, 2060], 10, 66, true],
  royal: [G, [1395, 1690], 1, [1470, 1745], 0, 60, true], royalE: [G, [1560, 1745], 2, [1470, 1745], 0, 60, true], carr: [G, [1620, 1770], 3, [1690, 1830], 0, 62, true], carrE: [G, [1790, 1830], 3, [1690, 1830], 0, 62, true], carrStat: [G, [1694, 1778], 1.7, [1712, 1793], 7, 60, true], carrS: [G, [1672, 1880], 1.7, [1652, 1899], 7, 60, true],
  arts: [G, [1900, 1868], 4, [1930, 1960], 0, 62, true], senghor: [G, [1020, 1500], 4, [1010, 1570], 0, 70, true], senghorE: [G, [1140, 1560], 3, [1010, 1570], 0, 60, true],
  airO: [O, [80, 120], 60, [90, 20], 8, 60, true], airI: [G, [1985, 1980], 70, [1985, 2090], 8, 60, true], airR: [G, [1420, 1640], 50, [1475, 1745], 0, 60, true],
};
await offlineGame("high", async (page) => {
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  await page.evaluate(() => { for (const c of window.__rdv.traffic.cars.splice(0)) c.mesh.visible = false; window.__rdv.R.lockResolution = true; window.__rdv.R.scene.traverse((o) => { if (o.geometry?.type === "CylinderGeometry" && o.material?.toneMapped === false) o.parent.visible = false; }); });
  if (process.env.BARE) await page.evaluate(() => window.__rdv.R.scene.traverse((o) => { if (o.isInstancedMesh) for (const m of [].concat(o.material)) m.visible = false; })); // BARE=1 hides trees, lamps and people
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
