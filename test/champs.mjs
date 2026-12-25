// The named buildings of the Champs-Élysées from fixed places. Usage: [BARE=1] node test/champs.mjs <label> [view ...]
// Saves shots/check/champs-<label>/. Coordinates: metres north of the avenue's middle line (q), metres from the Arc (p).
import { mkdirSync, readFileSync } from "node:fs";
import { offlineGame } from "./offline.mjs";
import { loadMap, terrain } from "../src/data.js";
const [label = "latest", ...only] = process.argv.slice(2);
const dir = "shots/check/champs-" + label + "/"; mkdirSync(dir, { recursive: true });
globalThis.window = { RDV_DATA: readFileSync("data/paris.json.gz").toString("base64") }; await loadMap(() => {});
const P = (q, p) => [-1097.28 + 0.4344 * q + 0.9007 * p, 247.17 - 0.9007 * q + 0.4343 * p];
// name: axes, from, height above ground, towards, height above ground there, vertical field of view, neutral light
const views = {
  top: [P, [-8, 105], 0.7, [-6, 260], 7, 60], drive1: [P, [-8, 235], 0.7, [-14, 400], 7, 60], drive2: [P, [-8, 400], 0.7, [-6, 540], 7, 60], drive3: [P, [-8, 790], 0.7, [8, 900], 8, 60], drive4: [P, [-8, 990], 0.7, [-30, 1048], 5, 60],
  qatar: [P, [12, 126], 1.7, [40, 141], 9, 72, true], qatarW: [P, [22, 118], 1.7, [46, 131], 8, 72, true], publicis: [P, [10, 160], 1.7, [-40, 190], 10, 66, true], publicisW: [P, [-14, 140], 1.7, [-46, 172], 10, 72, true], danemark: [P, [2, 278], 1.7, [36, 289], 12, 62, true], lido: [P, [-2, 440], 1.7, [36, 449], 13, 62, true], elysee: [P, [-6, 456], 1.7, [-36, 430], 14, 72, true], elyseeW: [P, [10, 420], 1.7, [-36, 396], 13, 66, true], fouquet: [P, [-18, 492], 1.7, [-38, 517], 9, 72, true], fouquetE: [P, [0, 530], 1.7, [-35, 532], 10, 66, true],
  lafayette: [P, [14, 846], 1.7, [40, 872], 12, 74, true], lafayetteE: [P, [-4, 890], 1.7, [37, 906], 12, 68, true], paiva: [P, [-14, 1036], 1.7, [-42, 1048], 8, 66, true], paivaF: [P, [-24, 1048], 1.7, [-42, 1048], 4, 78, true], 
  c_elysee: [P, [-22, 446], 1.7, [-38, 431], 13, 80, true], c_eground: [P, [-24, 412], 1.7, [-36, 400], 5, 70, true], c_fouquet: [P, [-24, 503], 1.7, [-37, 516], 5, 70, true], c_laf: [P, [24, 855], 1.7, [39, 870], 11, 80, true], c_lafE: [P, [24, 890], 1.7, [36, 902], 9, 75, true], c_dane: [P, [22, 288], 1.7, [35, 288], 5, 78, true], c_qatar: [P, [18, 134], 1.7, [36, 142], 9, 70, true], c_pub: [P, [-20, 158], 1.7, [-36, 176], 9, 74, true], c_pubsign: [P, [6, 196], 1.7, [-38, 200], 22, 34, true], c_lido: [P, [18, 448], 1.7, [36, 448], 9, 78, true], c_paiva: [P, [-26, 1048], 3.5, [-45, 1048], 10, 50, true],
  airN: [P, [-10, 150], 60, [50, 200], 8, 55, true], airS: [P, [20, 440], 60, [-50, 460], 8, 60, true], airE: [P, [-10, 850], 60, [60, 910], 12, 55, true],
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
