// The gardens of the Champs-Élysées from fixed places: Rond-Point, theatres, pavilions, fountains, statues. Usage: node test/ce-gardens.mjs <label> [view ...]
// Saves shots/check/ce-<label>/. Coordinates: metres east, south on the map.
import { mkdirSync, readFileSync } from "node:fs";
import { offlineGame } from "./offline.mjs";
import { loadMap, terrain } from "../src/data.js";
const [label = "latest", ...only] = process.argv.slice(2);
const dir = "shots/check/ce-" + label + "/"; mkdirSync(dir, { recursive: true });
globalThis.window = { RDV_DATA: readFileSync("data/paris.json.gz").toString("base64") }; await loadMap(() => {});
const P = (x, z) => [x, z];
// name: axes, from, height above ground, towards, height above ground there, vertical field of view, neutral light
const views = {
  rp: [P, [-40, 756], 0.7, [10, 780], 3, 62], rpeast: [P, [60, 799], 0.7, [5, 772], 3, 62], rpnear: [P, [-27, 772], 1.7, [-28.4, 789], 4, 62, true], rpair: [P, [60, 850], 45, [8, 780], 0, 50, true],
  rondroad: [P, [95, 816], 0.7, [72, 905], 6, 60], rond: [P, [140, 950], 1.7, [80, 922], 9, 60, true], rondport: [P, [118, 941], 1.7, [90, 930], 7, 62, true], rondair: [P, [125, 975], 38, [68, 921], 6, 45, true],
  marroad: [P, [205, 868], 0.7, [262, 812], 8, 60], mar: [P, [222, 795], 1.7, [262, 808], 10, 66, true], marave: [P, [300, 862], 0.7, [285, 815], 8, 66], marair: [P, [215, 850], 40, [271, 810], 6, 45, true],
  cirque: [P, [205, 797], 1.7, [216, 782.6], 2.6, 50, true], coq: [P, [340, 858], 1.7, [351, 847.3], 2, 50, true], laurent: [P, [240, 722], 1.7, [229, 748], 4, 62, true],
  clem: [P, [252, 905], 0.7, [275, 945], 4, 62], gaulle: [P, [276, 932], 1.7, [264, 943], 4, 62, true], tiger: [P, [300, 962], 1.7, [314, 974], 3, 60, true],
  elysee: [P, [420, 902], 1.7, [392, 893], 7, 62, true], elyseew: [P, [352, 880], 1.7, [385, 892], 6, 62, true], gabriel: [P, [560, 985], 1.7, [553, 930], 5, 60, true], ambass: [P, [600, 980], 1.7, [587, 962], 3, 50, true], cardin: [P, [655, 1000], 1.7, [640, 958], 5, 62, true],
  ledroad: [P, [505, 1030], 0.7, [480, 1095], 5, 60], led: [P, [525, 1085], 1.7, [482, 1104], 6, 60, true], ledwest: [P, [430, 1085], 1.7, [465, 1100], 6, 60, true], diane: [P, [522, 1108], 1.7, [510.4, 1120.4], 2.4, 50, true], kiosk: [P, [592, 1137], 1.7, [579, 1153], 4, 60, true],
  marnear: [P, [240, 806], 1.7, [256, 811], 6, 72, true], marlow: [P, [238, 808], 1.7, [250.4, 811], 2.6, 50, true], marterr: [P, [262, 848], 1.7, [265, 830], 5, 70, true], rondnear: [P, [107, 938.5], 1.7, [92, 931.6], 5.5, 68, true], rondside: [P, [98, 900], 1.7, [84, 912], 7, 66, true], rondwest: [P, [30, 890], 1.7, [48, 905], 5, 66, true],
  crystalclose: [P, [-16, 797], 1.7, [-28.4, 788.9], 6, 66, true], gaulleclose: [P, [269.5, 936.5], 1.7, [264.5, 943.1], 4.4, 62, true], tigerclose: [P, [318.5, 990.5], 1.7, [315, 1001], 2.5, 40, true], cirqueclose: [P, [211, 789], 1.7, [216.2, 782.6], 3.2, 55, true], ambclose: [P, [591, 968], 1.7, [587, 961.8], 2.8, 50, true],
  eltower: [P, [413, 893], 1.7, [401, 891], 8.5, 72, true], elround: [P, [369, 888], 1.7, [380, 890], 5.5, 74, true], ledeast: [P, [506, 1118], 1.7, [483, 1105.2], 6, 50, true], ledentry: [P, [450, 1092], 1.7, [463, 1098], 5, 60, true], gabeast: [P, [559, 957], 1.7, [563, 940], 5, 66, true], cardclose: [P, [630, 975], 1.7, [634, 954], 5, 66, true],
  avenue: [P, [420, 984], 0.7, [330, 940], 4, 62], ledair: [P, [540, 1050], 40, [480, 1104], 0, 50, true],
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
