// The other listed buildings from fixed places. Usage: [BARE=1] node test/listed.mjs <label> [view ...]
// Saves shots/check/listed-<label>/.
import { mkdirSync, readFileSync } from "node:fs";
import { offlineGame } from "./offline.mjs";
import { loadMap, terrain } from "../src/data.js";
const [label = "latest", ...only] = process.argv.slice(2);
const dir = "shots/check/listed-" + label + "/"; mkdirSync(dir, { recursive: true });
globalThis.window = { RDV_DATA: readFileSync("data/paris.json.gz").toString("base64") }; await loadMap(() => {});
const G = (x, z) => [x, z]; // map metres
// name: axes, from, height above ground, towards, height above ground there, vertical field of view, neutral light
const views = {
  weDrive: [G, [1400, -925], 0.7, [1300, -872], 5, 40], weFront: [G, [1300, -848], 1.7, [1299.5, -870], 5, 70, true], eyTower: [G, [1650, -1082], 1.7, [1660, -1090], 9, 70, true], eyAir: [G, [1640, -1060], 30, [1656, -1098], 4, 50, true],
  enFront: [G, [-2099, 455], 1.7, [-2097.8, 480], 6.5, 60, true], enDrive: [G, [-2110, 392], 0.7, [-2097, 480], 6, 40], moFront: [G, [-1494, 352], 1.7, [-1489, 378], 8, 64, true], moDrive: [G, [-1520, 312], 0.7, [-1489, 378], 7, 40], irFront: [G, [-1392, 222], 1.7, [-1363, 222], 10, 72, true], irDrive: [G, [-1372, 290], 0.7, [-1361, 223], 9, 42], pdDoor: [G, [-2692, 474], 1.7, [-2711, 466], 5, 60, true], pdAir: [G, [-2690, 500], 25, [-2725, 463], 2, 55, true], pdDrive: [G, [-2700, 580], 0.7, [-2725, 463], 5, 40],
  mdDrive: [G, [888, 1040], 0.7, [1036, 716], 18, 30], mdRoyale: [G, [975, 850], 0.7, [1036, 716], 18, 50], mdFront: [G, [1022, 748], 1.7, [1038, 712], 18, 84, true], mdSide: [G, [1092, 712], 1.7, [1072, 668], 14, 80, true], mdAir: [G, [1010, 790], 55, [1052, 680], 10, 55, true],
  srFront: [G, [1614, 1252], 1.7, [1629.4, 1229.8], 13, 80, true], srDoor: [G, [1622, 1243], 1.7, [1630, 1229], 7, 74, true], srStreet: [G, [1648, 1248], 1.7, [1632, 1232], 12, 60, true], srAir: [G, [1600, 1270], 45, [1650, 1195], 14, 50, true],
  prStreet: [G, [1470, 282], 1.7, [1430, 262], 16, 60, true], prWest: [G, [1245, 262], 1.7, [1270, 230], 17, 74, true], prMid: [G, [1347, 285], 1.7, [1347, 248], 18, 78, true], prDrive: [G, [1640, 330], 0.7, [1434, 265], 18, 30], prAir: [G, [1330, 330], 50, [1350, 230], 20, 60, true],
  feDrive: [G, [1604, 38], 0.7, [1619, 4], 9, 62], feFront: [G, [1607, 22], 1.7, [1619, 5], 9, 74, true],
  tpDrive: [G, [1604, -262], 0.7, [1581, -290], 7, 60], tpFront: [G, [1600, -297], 1.7, [1581, -290], 6.5, 74, true], cpFront: [G, [1451, -254], 1.7, [1471, -263], 8, 84, true], cpStreet: [G, [1484, -215], 1.7, [1473, -258], 8, 60, true],
  roDrive: [G, [1893, -560], 0.7, [1893, -541], 7, 70], roFront: [G, [1878, -549], 1.7, [1892, -540], 8, 82, true], bpFront: [G, [1819, -523], 1.7, [1827, -530], 8, 90, true], bpDrive: [G, [1806, -553], 0.7, [1824, -531], 7, 60],
  daDrive: [G, [1604, -902], 0.7, [1585, -917], 5, 60], daFront: [G, [1580, -902], 1.7, [1585, -917], 5.2, 66, true], tbDrive: [G, [1775, -818], 0.7, [1797, -830], 5, 55], tbFront: [G, [1787, -824], 1.7, [1797, -830], 5, 66, true], riDrive: [G, [1604, -900], 0.7, [1597, -869], 6, 60], riFront: [G, [1590, -888], 1.7, [1597, -869], 7, 74, true],
  glDrive: [G, [1691, 352], 0.7, [1684, 306], 12, 66], glOn: [G, [1696, 290], 0.7, [1660, 200], 12, 66], glSouth: [G, [1650, 338], 1.7, [1622, 306], 14, 70, true], glCorner: [G, [1716, 338], 1.7, [1686, 312], 16, 66, true], glWest: [G, [1545, 318], 1.7, [1570, 290], 15, 66, true], glAir: [G, [1740, 380], 60, [1640, 270], 15, 55, true],
  ghDrive: [G, [1652, 560], 0.7, [1597, 570], 9, 60], ghPlace: [G, [1645, 580], 1.7, [1597, 570], 11, 66, true], ghCorner: [G, [1625, 610], 1.7, [1598, 583], 11, 64, true], ghCafe: [G, [1618, 566], 1.7, [1598, 572], 6, 70, true], ghSouth: [G, [1570, 632], 1.7, [1545, 598], 11, 66, true], ghAuber: [G, [1590, 520], 1.7, [1560, 527], 11, 66, true], ghAir: [G, [1660, 640], 55, [1550, 560], 10, 55, true],
  ppDrive: [G, [1690, 575], 0.7, [1750, 541], 14, 50], ppFront: [G, [1772, 562], 1.7, [1749, 542], 17, 74, true], ppBase: [G, [1764, 556], 1.7, [1750, 543], 6, 70, true], ppWing: [G, [1772, 500], 1.7, [1748, 516], 12, 70, true], ppBoulevard: [G, [1745, 580], 1.7, [1746, 545], 15, 66, true], ppAir: [G, [1800, 590], 50, [1745, 530], 14, 50, true],
  hlDrive: [G, [1858, 1465], 0.7, [1881, 1447], 9, 66], hlRohan: [G, [1846, 1481], 0.7, [1871, 1455], 8, 60], hlCorner: [G, [1862, 1428], 1.7, [1884, 1450], 11, 66, true], hlDoor: [G, [1872, 1433], 1.7, [1881, 1447], 5, 60, true], hlWest: [G, [1846, 1448], 2, [1872, 1462], 11, 66, true], hlEast: [G, [1965, 1500], 1.7, [1922, 1478], 10, 60, true], hlRivoli: [G, [1866, 1520], 1.7, [1897, 1487], 10, 64, true], hlAir: [G, [1835, 1420], 50, [1895, 1470], 8, 55, true],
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
