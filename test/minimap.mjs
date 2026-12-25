// The turning map at the bottom left: does it turn with the camera, is the car's street under the arrow, what does it cost, how does it look?
// node test/minimap.mjs
import assert from "node:assert/strict"; import { mkdirSync } from "node:fs"; import { offlineGame } from "./offline.mjs";
mkdirSync("shots", { recursive: true }); const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const helpers = () => {
  const G = window.__rdv, { car } = G, M = (window.M = {
    along(d) { const { route, cum } = G; let k = 0; while (cum[k + 1] < d) k++; const a = route[k], b = route[k + 1], t = (d - cum[k]) / (cum[k + 1] - cum[k]); return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, th: Math.atan2(b[0] - a[0], a[1] - b[1]), k }; },
    put(x, z, th, v = 0, k) { G.step(1e-4, { thr: 0, brk: 0, steer: 0, hb: 0 }); Object.assign(car, { x, z, th, ph: th, v, w: 0, steer: 0, prog: k ?? car.prog }); },
    turns: (n) => new Promise((r) => { const u = G.map.updates; const f = () => (G.map.updates >= u + n ? r() : requestAnimationFrame(f)); f(); }),
    looks() { const e = G.R.camera.matrixWorld.elements; return Math.atan2(-e[8], e[10]); }, // the heading the picture is really drawn with
    off: (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return +((d * 180) / Math.PI).toFixed(2); },
    street(c) { return Math.min(c[0], c[1], c[2]) > 80 && Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]) < 40; }, // the greys of the streets, against dark houses, green and water
    // the spot of the dial that shows a place on the ground, worked out here independently of the drawing
    spot(x, z) { const m = G.map, R = m.view.width / 2, k = R / 190, dx = x - m.x, dz = z - m.z; return [R + (dx * Math.cos(m.hd) + dz * Math.sin(m.hd)) * k, R * 1.25 + (dz * Math.cos(m.hd) - dx * Math.sin(m.hd)) * k]; },
    dial: (x, y) => [...G.map.view.getContext("2d").getImageData(Math.round(x), Math.round(y), 1, 1).data],
    tile(x, z) { const [a, b] = G.map.toTile(x, z); return [...G.map.tile.getContext("2d").getImageData(Math.round(a), Math.round(b), 1, 1).data]; },
    north() { const m = G.map, d = m.view.getContext("2d").getImageData(0, 0, m.view.width, m.view.width), R = m.view.width / 2; let sx = 0, sy = 0, n = 0; for (let y = 0; y < d.height; y++) for (let x = 0; x < d.width; x++) { const i = (y * d.width + x) * 4, r = d.data[i], g = d.data[i + 1], b = d.data[i + 2]; if (r > 180 && r - g > 60 && Math.abs(g - b) < 45) { sx += x - R; sy += y - R; n++; } } return { n, dir: Math.atan2(sx, -sy), r: Math.hypot(sx, sy) / Math.max(1, n) / R }; },
  });
};
await offlineGame("low", async (page) => {
  const get = (f, ...a) => page.evaluate(f, ...a), shot = (n) => page.screenshot({ path: `shots/minimap-${n}.png` }), driving = () => page.waitForFunction(() => window.__rdv.game.state === "drive", { timeout: 30000 });
  const box = (id) => page.$eval(id, (e) => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; }), apart = (a, b) => a.r <= b.l || b.r <= a.l || a.b <= b.t || b.b <= a.t;
  const layout = async (what) => { const d = await box("#compass"), all = { help: await box("#help"), credit: await box(".credit"), plaque: await box("#plaque"), speed: await box("#speedbox"), time: await box("#timebox"), heading: await box("#heading") }; for (const k in all) assert.ok(apart(d, all[k]), what + ": the dial covers " + k); assert.ok(apart(all.help, all.credit) && apart(all.help, all.plaque), what + ": the hints are covered"); console.log("layout", what, Math.round(d.r - d.l) + " px, " + Math.round(all.help.b - all.help.t) + " px of hints: clear"); };
  await page.click("[data-mode=guided]"); await driving(); await get(helpers); await wait(1300);
  { const c = await get(async () => { const m = window.__rdv.map, u = m.updates, t = m.ms; await M.turns(60); return +((m.ms - t) / (m.updates - u)).toFixed(3); }); console.log("cost in the running game, ms for each of 30 updates a second:", c); assert.ok(c < 1); } // before any test below reads pixels back, which changes how Chrome draws
  // in the tunnel: the carriageway below ground is under the arrow
  let r = await get(async () => { const { car, map } = window.__rdv; await M.turns(3); return { under: car.under, street: M.street(M.tile(car.x, car.z)), colour: M.tile(car.x, car.z).slice(0, 3), turned: M.off(map.hd, M.looks()) }; });
  console.log("tunnel", JSON.stringify(r)); assert.ok(r.under && r.street && Math.abs(r.turned) < 0.5); await shot("tunnel"); await layout("1280 x 720"); assert.ok((await box("#compass")).r - (await box("#compass")).l >= 150);
  // eight headings on Avenue de l'Opéra
  for (let h = 0; h < 360; h += 45) {
    r = await get(async (h) => { const { car, map } = window.__rdv, p = M.along(6500), th = (h * Math.PI) / 180; M.put(p.x, p.z, th, 0, p.k); await M.turns(3); const n = M.north(); return { map: Math.round(((map.hd * 180) / Math.PI + 360) % 360), camera: M.off(map.hd, M.looks()), north: M.off(n.dir, -map.hd), rim: +n.r.toFixed(2), text: document.querySelector("#heading").textContent, colour: M.street(M.tile(car.x, car.z)) }; }, h);
    console.log("heading", h, JSON.stringify(r)); assert.ok(Math.abs(r.camera) < 0.5 && Math.abs(r.north) < 6 && r.rim > 0.75 && r.colour && r.text.endsWith(` ${h}°`), "heading " + h);
  }
  // along the whole route: a street under the arrow, and where the car goes next lies where the dial says it does
  r = await get(async () => { const { car, map, cum } = window.__rdv; let on = 0, n = 0, same = 0, m = 0; const miss = [];
    for (let d = 700; d < cum.at(-1) - 60; d += 400) { const p = M.along(d); M.put(p.x, p.z, p.th, 0, p.k); await M.turns(2); n++; if (M.street(M.tile(car.x, car.z))) on++; else miss.push(Math.round(d));
      const q = M.along(d + 40), [x, y] = M.spot(q.x, q.z), c = M.dial(x, y); m++; if (c[0] > 200 && c[0] - c[2] > 70) same++; } return { n, on, miss, routeAhead: same + "/" + m, tiles: map.tiles }; });
  console.log("along the route", JSON.stringify(r)); assert.ok(r.on >= r.n - 1, "no street under the arrow"); assert.ok(+r.routeAhead.split("/")[0] >= r.n - 2, "the route is not where it should be on the dial");
  // the rear view: the map turns round with the camera
  await get(() => { const p = M.along(6500); M.put(p.x, p.z, p.th, 0, p.k); }); await page.keyboard.down("ArrowDown"); await page.waitForFunction(() => window.__rdv.car.v < -2); r = await get(async () => { await M.turns(2); const { map, car } = window.__rdv; return { camera: M.off(map.hd, M.looks()), nose: M.off(map.hd, car.th) }; }); await shot("reverse"); await page.keyboard.up("ArrowDown");
  console.log("rear view", JSON.stringify(r)); assert.ok(Math.abs(r.camera) < 1 && Math.abs(Math.abs(r.nose) - 180) < 1);
  // cost: turned and moved every time, tiles included; reading one pixel back makes Chrome finish the drawing
  r = await get(() => { const { map, route, cum } = window.__rdv, line = { route, cum, i: 0, s: 0 }, c = map.view.getContext("2d"); const go = (n, step) => { const t0 = performance.now(), k0 = map.tiles; let worst = 0; for (let i = 0; i < n; i++) { const d = 700 + i * step, p = M.along(d); line.i = p.k; line.s = d; const k = map.tiles; map.update(1, p.x, p.z, p.th + i / 50, p.th, 30, false, line); if (map.tiles > k) worst = Math.max(worst, map.tileMs); } c.getImageData(0, 0, 1, 1); return { ms: +((performance.now() - t0) / n).toFixed(3), tiles: map.tiles - k0, tileMs: +worst.toFixed(1) }; }; go(200, 1); return go(3000, 1.5); });
  console.log("cost of one of its 30 updates a second", JSON.stringify(r)); assert.ok(r.ms < 0.5, "too dear"); assert.ok(r.tileMs < 12, "a new tile takes too long");
  { const a = await get(async () => { const m = window.__rdv.map, u = m.updates, t = performance.now(); await new Promise((r) => setTimeout(r, 2000)); return ((m.updates - u) * 1000) / (performance.now() - t); }); console.log("updates a second", a.toFixed(1)); assert.ok(a < 31); }
  // pictures
  const see = async (name, d, v = 12) => { await get((d, v) => { const p = M.along(d); M.put(p.x, p.z, p.th, v, p.k); }, d, v); await wait(900); await shot(name); };
  await see("etoile", 1880); await see("seine", 4650);
  await get(() => { document.querySelector("[data-gb=manual]").click(); document.querySelector("[data-view=chase]").click(); }); await see("outside", 6300); await layout("manual gearbox, longer hints");
  await page.setViewport({ width: 1728, height: 1117, deviceScaleFactor: 1 }); await wait(400); await see("outside-big", 4100); await layout("1728 x 1117"); await get(() => document.querySelector("[data-view=bumper]").click()); await see("bumper-big", 6300);
  await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 2 }); await wait(400); await see("retina", 9300); r = await get(() => window.__rdv.map.view.width); console.log("Retina: dial of", r, "pixels"); assert.ok(r >= 300);
  await page.keyboard.press("KeyF"); await wait(300); r = await get(async () => { await M.turns(2); return M.off(window.__rdv.map.hd, M.looks()); }); console.log("free camera, off by", r, "degrees"); assert.ok(Math.abs(r) < 0.5);
  console.log("minimap: all fine");
});
