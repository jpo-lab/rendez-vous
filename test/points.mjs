// Points in both modes, what the pavement and one-way streets cost, the end of the free drive, the two boards, and the split times on Lelouch's route.
// The one-way rule on the whole map: node test/one-way.mjs.
// The situations are set up by hand: the car is put in place and the game's own rules do the counting.
// node test/points.mjs
import assert from "node:assert/strict"; import { mkdirSync } from "node:fs"; import { offlineGame } from "./offline.mjs";
mkdirSync("shots", { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), route0 = JSON.stringify([{ name: "Claude", t: 519, crashes: 0, reds: 18, date: "1976-08-15" }]);

// helpers inside the page
const helpers = () => {
  const G = window.__rdv, { car, game, points } = G, I = (o = {}) => ({ thr: 0, brk: 0, steer: 0, hb: 0, ...o });
  const T = (window.T = {
    all: null,
    empty() { T.all ||= G.traffic.cars.slice(); for (const o of G.traffic.cars) o.mesh.visible = false; G.traffic.cars.length = 0; },
    put(x, z, th, v = 0) { Object.assign(car, { x, z, th, ph: th, v, w: 0, steer: 0, shake: 0 }); G.step(1e-4, I()); Object.assign(car, { x, z, th, ph: th, v, w: 0 }); },
    along(d) { const { route, cum } = G; let k = 0; while (cum[k + 1] < d) k++; const a = route[k], b = route[k + 1], t = (d - cum[k]) / (cum[k + 1] - cum[k]); return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, th: Math.atan2(b[0] - a[0], a[1] - b[1]), k }; },
    // the game without its picture: the car, the traffic and the points, 60 turns a second
    run(s, hold, each) { for (let i = 0; i < s * 60; i++) { for (let k = 0; k < 4; k++) G.step(1 / 240, I({ thr: car.v < hold ? 1 : 0 })); game.t += 1 / 60; G.traffic.update(1 / 60, car, game.clock); points.update(1 / 60, G.traffic.cars, G.ride.pave); if (each?.(i / 60)) break; } },
    // a car coming the other way on a line `off` metres to the side of the player's, `far` metres ahead, both at the given speeds
    meet(off, v, vo, far = 90, same = false) {
      const o = T.all[0], p = T.along(1000), fx = Math.sin(p.th), fz = -Math.cos(p.th), at = (d) => ({ x: p.x + fx * d - fz * off, z: p.z + fz * d + fx * off, e: [], deg: 0 });
      const a = at(far), b = same ? at(far + 900) : at(-400), len = Math.hypot(a.x - b.x, a.z - b.z);
      Object.assign(o, { x: a.x, z: a.z, th: Math.atan2(b.x - a.x, a.z - b.z), a, e: { to: b, len, road: { w: 8, oneway: 1, lvl: 0 } }, s: 0, side: 0, v: vo, vt: vo }); G.traffic.cars.length = 0; G.traffic.cars.push(o);
      T.put(p.x, p.z, p.th, v); return o;
    },
    wall() { // drive into a house at 20 m/s
      const W = G.world; let hit = null;
      for (const s of W.colliders.query(car.x, car.z, 220)) { const L = Math.hypot(s.bx - s.ax, s.bz - s.az); if (s.data !== "b" || L < 8) continue;
        for (const side of [1, -1]) { const nx = (-(s.bz - s.az) / L) * side, nz = ((s.bx - s.ax) / L) * side, x = (s.ax + s.bx) / 2 + nx * 7, z = (s.az + s.bz) / 2 + nz * 7; const n = car.crashes; T.put(x, z, Math.atan2(-nx, nz), 20); const c0 = points.n.crash, m0 = car.crashes; for (let i = 0; i < 80 && car.crashes === m0; i++) G.step(1 / 240, I()); if (car.crashes > m0 && points.n.crash > c0) return true; if (car.crashes > n) hit = "same second"; } }
      return hit;
    },
  });
};

await offlineGame("low", async (page) => {
  const get = (f, ...a) => page.evaluate(f, ...a), driving = () => page.waitForFunction(() => window.__rdv.game.state === "drive", { timeout: 30000 }), shot = (n) => page.screenshot({ path: `shots/points-${n}.png` });
  const score = () => get(() => { const { points: p } = window.__rdv; return { total: p.total(), ...p.n }; }), frames = (n = 4) => get((n) => new Promise((r) => { const f = () => (n-- ? requestAnimationFrame(f) : r()); f(); }), n);
  await get((b) => localStorage.setItem("rdv-board2-guided", b), route0); await page.reload(); await page.waitForSelector("body.ready", { timeout: 180000 });
  await page.click("[data-mode=free]"); await driving(); await get(helpers); await get(() => { const p = T.along(1500); T.put(p.x, p.z, p.th, 0); }); await frames(); // away from the tunnel the clock runs at once
  let s = await get(() => ({ mode: window.__rdv.game.mode, on: window.__rdv.points.on, target: document.querySelector("#target").textContent, time: document.querySelector("#time").textContent, clock: window.__rdv.game.on, arrow: document.querySelector("#arrowbox").style.display }));
  console.log("start", JSON.stringify(s)); assert.ok(s.on && s.clock && s.mode === "free" && s.target === "left" && /^8:3[6789]/.test(s.time) && s.arrow === "none");
  assert.equal((await score()).total, 0); await shot("start"); await get(() => T.empty());

  // ---- red light: 25, once; again only after leaving the junction ----
  const light = (first) => get((first) => {
    const { world: W, game, car } = window.__rdv;
    const good = (j) => { if (W.junctions.some((o) => o !== j && Math.hypot(o.x - j.x, o.z - j.z) < 90)) return null; const n = j.nodes[0]; for (const e of n.e) { const dx = e.to.x - n.x, dz = e.to.z - n.z, L = Math.hypot(dx, dz); if (L < 26 || e.road.ped || e.road.lvl || e.road.w < 7) continue; const x = n.x + (dx / L) * 20, z = n.z + (dz / L) * 20; let free = true; for (let d = -14; d <= 22; d += 2) for (const q of W.colliders.query(n.x + (dx / L) * d, n.z + (dz / L) * d, 2.4)) if (q.data !== "tun" && q.data !== "top") free = false; if (free) return { x, z, th: Math.atan2(-dx, dz) }; } return null; };
    if (first) T.j = W.junctions.find(good); const p = good(T.j), ph = T.j.phaseOf(Math.sin(p.th), -Math.cos(p.th));
    while (!(W.phaseState(T.j, ph, game.clock) === 2 && W.phaseState(T.j, ph, game.clock + 6) === 2)) game.clock += 0.5;
    game.t += 13; T.put(p.x, p.z, p.th, 11); T.reds = car.reds;
  }, first);
  await light(true); await page.waitForFunction(() => window.__rdv.points.n.red === 1, { timeout: 5000 }); await wait(250); await shot("note-red"); await wait(1000); s = await score(); console.log("red light", JSON.stringify(s)); assert.deepEqual([s.red, s.total, s.crash], [1, 25, 0]);
  assert.equal(await page.$eval("#score", (e) => e.textContent), "25");
  await light(false); await wait(2200); s = await score(); assert.deepEqual([s.red, s.total], [1, 25], "the same red light paid twice without the car leaving it");
  assert.equal(await get(() => window.__rdv.car.reds - T.reds), 1, "the second run was not a red light at all");
  await get(() => { const p = T.along(1000); T.put(p.x, p.z, p.th, 0); }); await frames(); await light(false); await wait(2200); s = await score(); console.log("after leaving and coming back", JSON.stringify(s)); assert.deepEqual([s.red, s.total], [2, 50]);

  // ---- crash: minus 50 ----
  await get(() => { const p = T.along(1000); T.put(p.x, p.z, p.th, 0); }); assert.equal(await get(() => T.wall()), true); s = await score(); console.log("crash", JSON.stringify(s)); assert.deepEqual([s.crash, s.total], [1, 0]); await frames(8); await shot("note-crash");
  assert.match(await page.$eval("#notes", (e) => e.textContent), /−50 {2}accident/);

  // ---- near misses ----
  const W = 0.94, near = (f, ...a) => get(f, ...a).then(async (extra) => ({ ...(await score()), ...extra }));
  s = await near((W) => { const o = T.meet(0, 20, 10); const off = W + o.wide + 1; T.meet(off, 20, 10); const G = window.__rdv; let gap = 9; T.run(8, 20, () => { const d = Math.hypot(o.x - G.car.x, o.z - G.car.z); gap = Math.min(gap, d); }); return { nearest: +gap.toFixed(2) }; }, W);
  console.log("one metre from a car, 108 km/h between them", JSON.stringify(s)); assert.deepEqual([s.miss, s.crash], [1, 1]); assert.ok(s.missPts >= 70 && s.missPts <= 80, "pays more at speed");
  const pts = s.missPts;
  s = await near(() => { const o = T.all[0]; o.pass.paid = window.__rdv.game.t; const G = window.__rdv; for (let k = 0; k < 6; k++) { const fx = Math.sin(o.th), fz = -Math.cos(o.th); T.put(o.x - fz * 2.9 + fx * 12, o.z + fx * 2.9 + fz * 12, o.th + Math.PI, 14); T.run(1.2, 14); } return { v: +G.car.v.toFixed(1) }; });
  console.log("up and down beside the same car", JSON.stringify(s)); assert.equal(s.miss, 1);
  s = await near((W) => { const o = T.all[0]; o.pass = null; T.meet(W + o.wide + 2.6, 20, 10); T.run(8, 20); }, W); assert.equal(s.miss, 1, "2.6 m away is not near");
  s = await near((W) => { const o = T.all[0]; o.pass = null; T.meet(W + o.wide + 1, 20, 0); o.vt = 0; T.run(8, 20); }, W); assert.equal(s.miss, 1, "a car standing still does not count");
  s = await near((W) => { const o = T.all[0]; o.pass = null; T.meet(W + o.wide + 1, 0, 12); T.run(8, -1); }, W); assert.equal(s.miss, 1, "waiting at the kerb does not count");
  s = await near((W) => { const o = T.all[0]; o.pass = null; T.meet(W + o.wide + 1, 13, 11, 12, true); T.run(8, 13); }, W); assert.equal(s.miss, 1, "hardly faster does not count");
  s = await near((W) => { const o = T.all[0]; o.pass = null; T.meet(W + o.wide + 1, 28, 11, 60, true); T.run(8, 28); }, W); console.log("overtaking at 100", JSON.stringify(s)); assert.deepEqual([s.miss, s.missPts], [2, pts + 50]);
  s = await near((W) => { const o = T.all[0], G = window.__rdv; o.pass = null; T.meet(W + o.wide + 1, 20, 10); let past = 0; T.run(8, 20, () => o.pass?.t && G.game.t - o.pass.t > 0.3 && (past = 1)); return { past, crashed: T.wall(), wait: T.run(2, 0) }; }, W);
  console.log("a near miss that ends in a crash", JSON.stringify(s)); assert.ok(s.past && s.crashed === true); assert.deepEqual([s.miss, s.crash], [2, 2]);
  s = await near((W) => { const o = T.all[0]; o.pass = null; window.__rdv.game.t += 2; T.meet(W + o.wide - 0.6, 20, 10); T.run(6, 0); }, W); console.log("driven into it", JSON.stringify(s)); assert.deepEqual([s.miss, s.crash], [2, 3]);
  await get(() => { T.all[0].mesh.visible = false; window.__rdv.traffic.cars.length = 0; });

  // ---- above 130 km/h: a point a second, with either gearbox and in any gear ----
  const fast = async (gb, kmh, gear) => { await get((gb) => document.querySelector(`[data-gb=${gb}]`).click(), gb); const a = await score(); await get((v, g) => { const p = T.along(900); T.put(p.x, p.z, p.th, v); if (g !== null) window.__rdv.car.gear = g; T.clock = window.__rdv.game.t; }, kmh / 3.6, gear); await page.keyboard.down("ArrowUp"); await wait(1500); const label = await page.$eval("#fast", (e) => e.textContent); await page.keyboard.up("ArrowUp"); const b = await score(), t = await get(() => window.__rdv.game.t - T.clock); await get(() => { const p = T.along(900); T.put(p.x, p.z, p.th, 0); }); await frames(); return { gb, kmh, gear: gear === null ? "auto" : gear + 1, clock: +t.toFixed(2), counted: +(b.fast - a.fast).toFixed(2), label }; };
  const f = [await fast("auto", 150, null), await fast("auto", 100, null), await fast("manual", 150, 4), await fast("manual", 150, 3), await fast("manual", 112, 4)]; f.forEach((q) => console.log("high speed", JSON.stringify(q)));
  assert.ok(f[0].counted > f[0].clock - 0.2 && /130/.test(f[0].label) && f[1].counted === 0 && f[2].counted > f[2].clock - 0.2 && f[3].counted > f[3].clock - 0.2 && f[4].counted === 0);
  s = await score(); assert.equal(s.total, s.red * 25 + s.missPts - s.crash * 50 + Math.floor(s.fast)); await get(() => document.querySelector("[data-gb=auto]").click());

  // ---- the pavement: a second for every second, a brief touch is free ----
  const kerb = async () => {
    await get(() => { const G = window.__rdv, W = G.world, R = G.points.rules; for (let k = 40; k < G.route.length && !T.pave; k += 3) for (const o of [24, 32, 40]) { const a = G.route[k], b = G.route[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = a[0] - ((b[1] - a[1]) / L) * o, z = a[1] + ((b[0] - a[0]) / L) * o; let ok = !R.kerbOfLine(x, z); for (let i = -3; i < 4; i++) for (let j = -3; j < 4; j++) if (!(W.liftAt(x + i, z + j) > 0) || [...W.colliders.query(x + i, z + j, 1)].length) ok = false; if (ok) { T.pave = [x, z]; break; } } });
    const a = await score(), t = await get(() => { T.put(...T.pave, 0, 0); T.real = performance.now(); return window.__rdv.game.t; }); await wait(3000); const line = await page.$eval("#pave", (e) => e.textContent), o = await get((t) => ({ clock: +(window.__rdv.game.t - t).toFixed(2), real: +((performance.now() - T.real) / 1000).toFixed(2) }), t), b = await score(); await get(() => { const p = T.along(900); T.put(p.x, p.z, p.th, 0); }); await wait(600);
    const c = await score(); for (let i = 0; i < 3; i++) { await get(() => T.put(...T.pave, 0, 0)); await wait(250); await get(() => { const p = T.along(900); T.put(p.x, p.z, p.th, 0); }); await wait(600); } const d = await score();
    return { ...o, added: +(b.pave - a.pave).toFixed(2), points: b.total - a.total, line, after: await page.$eval("#pave", (e) => e.textContent), brief: +(d.pave - c.pave).toFixed(2) };
  };
  const fine = (k) => assert.ok(k.added > k.real - 0.75 && k.added < k.real - 0.35 && Math.abs(k.clock - k.real - k.added) < 0.15 && k.points === 0 && /pavement/.test(k.line) && k.after === "" && k.brief === 0);
  let k = await kerb(); console.log("pavement, free drive", JSON.stringify(k)); fine(k);

  // ---- one-way streets: nothing in the free drive ----
  const volney = (way, metres) => get((way, metres) => { const G = window.__rdv, [x, z] = G.project(48.868974, 2.329495), r = G.world.nearestRoad(x, z), h = (37 * Math.PI) / 180, th = way > 0 ? h : h + Math.PI, s = metres / 2; const n = G.points.n.wrong; T.put(r.x - Math.sin(th) * s, r.z + Math.cos(th) * s, th, 9); const from = [G.car.x, G.car.z]; T.run(metres / 9, 9, () => { const q = G.world.nearestRoad(G.car.x, G.car.z); Object.assign(G.car, { x: q.x, z: q.z, th: Math.abs(q.heading - th) % (2 * Math.PI) < 1.5 || Math.abs(q.heading - th) % (2 * Math.PI) > 4.8 ? q.heading : q.heading + Math.PI, v: 9 }); G.car.ph = G.car.th; }); return { street: r.road.label, fines: G.points.n.wrong - n, metres: Math.round(Math.hypot(G.car.x - from[0], G.car.z - from[1])) }; }, way, metres);
  let v = await volney(-1, 95); console.log("wrong way in the free drive", JSON.stringify(v)); assert.equal(v.fines, 0);

  // ---- hidden places: 250 each, once ----
  for (const [k, n] of (await get(() => window.__rdv.points.eggs.map((e) => e.n))).entries()) {
    const a = await score(); const d = await get((k) => { const G = window.__rdv, [x, z] = G.points.eggs[k].at[0], r = G.world.nearestRoad(x, z), h = r.heading; T.put(r.x - Math.sin(h) * 3, r.z + Math.cos(h) * 3, h, 5); return +r.d.toFixed(1); }, k); await wait(500); if (!k) await shot("note-egg"); const b = await score(); await wait(300); const c = await score();
    console.log("hidden place", n, "street", d, "m from the front,", b.total - a.total, "points"); assert.deepEqual([b.eggs - a.eggs, b.total - a.total, c.total], [1, 250, b.total]);
  }

  // ---- the free drive ends by itself after 8:39 ----
  await get(() => { const p = T.along(1500); T.put(p.x, p.z, p.th, 0); window.__rdv.game.t = 514; }); await frames(); const before = await score();
  { const b = await get(() => { const { car, spot } = window.__rdv, o = [car.x, car.z, car.th]; T.put(spot.x, spot.z, spot.th, 0); return o; }); await wait(500); assert.equal(await get(() => window.__rdv.game.state), "drive", "parking at the Sacré-Cœur ends the free drive"); assert.equal(await get(() => window.__rdv.spot.group.visible), false); await get((b) => T.put(...b, 0), b); }
  await page.keyboard.press("Escape"); await wait(1500); assert.ok(await get(() => window.__rdv.game.t < 516), "the clock runs on in the pause"); await page.keyboard.press("Escape");
  await page.waitForFunction(() => window.__rdv.game.state === "done", { timeout: 9000 }); const at = await get(() => window.__rdv.game.t); assert.ok(at >= 519 && at < 519.2);
  const look = () => get(() => ({ shown: document.querySelector("#finish").style.display !== "none", hud: document.querySelector("#hud").style.display, where: document.querySelector("#fwhere").textContent, result: document.querySelector("#ftime").textContent, verdict: document.querySelector("#fverdict").textContent, stats: document.querySelector("#fstats").textContent, rows: [...document.querySelectorAll(".count tr")].map((r) => [...r.cells].map((c) => c.textContent).join(" | ")), rank: document.querySelector("#frank").textContent, board: document.querySelector("#fboard").textContent, name: document.querySelector("#fname").style.display, keep: document.querySelector("#keep").style.display }));
  const sum = (p) => p.rows.reduce((a, r) => a + +r.split(" | ")[2].replace("−", "-"), 0), panel = await look();
  console.log("panel", JSON.stringify(panel, null, 1)); assert.ok(panel.shown && panel.hud === "none" && panel.keep === "" && panel.result === before.total + " points" && /number 1/.test(panel.rank) && panel.name === "" && /taken from the clock/.test(panel.stats));
  assert.equal(sum(panel), before.total, "the rows do not add up");
  await page.type("#name", "Tester"); await page.keyboard.press("Enter"); await wait(100); await shot("panel"); const size = (w, h) => page.setViewport({ width: w, height: h, deviceScaleFactor: 1 }).then(() => wait(400)); await size(1728, 1117); await shot("panel-big"); await size(1280, 720);
  const saved = () => get(() => ({ free: JSON.parse(localStorage.getItem("rdv-board3-free")), route: JSON.parse(localStorage.getItem("rdv-board3-route")), old: localStorage.getItem("rdv-board2-guided") }));
  let b = await saved(); console.log("board", JSON.stringify(b)); assert.ok(b.free.length === 1 && b.free[0].name === "Tester" && b.free[0].pts === before.total && b.old === route0 && b.route === null);

  // ---- keep driving: the same place, no clock, no points, no end ----
  const stood = await get(() => [window.__rdv.car.x, window.__rdv.car.z]); await page.click("#keep"); await wait(1200);
  const on = await get(() => ({ state: window.__rdv.game.state, endless: window.__rdv.game.endless, x: window.__rdv.car.x, z: window.__rdv.car.z, clock: document.querySelector("#clock").offsetHeight, points: document.querySelector("#scorebox").offsetHeight, hud: document.querySelector("#speedbox").offsetHeight > 0 })); console.log("keep driving", JSON.stringify(on));
  assert.ok(on.state === "drive" && on.endless && on.hud && !on.clock && !on.points && Math.hypot(on.x - stood[0], on.z - stood[1]) < 3); await get(() => T.wall()); await wait(500); assert.equal((await score()).total, before.total); assert.equal((await saved()).free.length, 1); await shot("keep-driving");

  // ---- drive again: everything back to nought; a lower score comes second; a random or named start is saved with its place ----
  await page.keyboard.press("Escape"); await page.click("#prestart"); await driving(); s = await score(); assert.deepEqual([s.total, s.red, s.eggs, s.fast, s.pave], [0, 0, 0, 0, 0]); assert.ok(await get(() => window.__rdv.points.on && !window.__rdv.game.endless && document.querySelector("#clock").offsetHeight > 0));
  await get(() => window.__rdv.start("Place Vendôme")); await driving(); await get(() => { T.empty(); const [x, z] = window.__rdv.points.eggs[1].at[0], r = window.__rdv.world.nearestRoad(x, z); T.put(r.x, r.z, r.heading, 0); window.__rdv.game.t = 518; });
  await page.waitForFunction(() => window.__rdv.game.state === "done", { timeout: 6000 }); assert.match(await page.$eval("#frank", (e) => e.textContent), /number 2/); await page.click("#save"); b = await saved(); assert.deepEqual(b.free.map((e) => [e.pts, e.place]), [[before.total, undefined], [250, "Place Vendôme"]]); assert.match(await page.$eval("#fboard", (e) => e.textContent), /Place Vendôme/); await shot("board-place");
  // the outside view stays off the board
  await get(() => document.querySelector("[data-view=chase]").click()); await page.click("#retry"); await driving(); assert.equal(await get(() => window.__rdv.game.startAt.label), "Place Vendôme"); await get(() => { T.empty(); const [x, z] = window.__rdv.points.eggs[1].at[0], r = window.__rdv.world.nearestRoad(x, z); T.put(r.x, r.z, r.heading, 0); window.__rdv.game.t = 518; });
  await page.waitForFunction(() => window.__rdv.game.state === "done", { timeout: 6000 }); assert.match(await page.$eval("#frank", (e) => e.textContent), /not counted/); assert.equal((await saved()).free.length, 2); console.log("second drive, outside view and board passed");
  await get(() => document.querySelector("[data-view=bumper]").click()); await page.click("#menu"); await wait(700); assert.equal(await get(() => window.__rdv.game.state), "menu"); assert.match(await page.$eval("#best-free", (e) => e.textContent), /the author/); await shot("menu");

  // ---- Lelouch's route: the same points, one-way streets, four split times ----
  await page.click("[data-mode=guided]"); await driving(); await get(helpers); await get(() => T.empty());
  for (const [k, n] of ["Étoile", "Concorde", "Opéra", "Pigalle"].entries()) {
    const par = await get((k) => { const G = window.__rdv, g = G.splits.gates[k], p = T.along(g.s - 6); T.put(p.x, p.z, p.th, 9); G.car.prog = p.k; G.game.t = g.par + (k % 2 ? 7.5 : -4.5); return g.par; }, k); await wait(1300);
    const r = await get((k) => ({ t: window.__rdv.splits.gates[k].t, text: document.querySelector("#split").textContent, cls: document.querySelector("#split").className }), k); console.log("split", n, "par", par.toFixed(1), JSON.stringify(r));
    assert.ok(r.t && r.text.startsWith(n) && (k % 2 ? /[78]\.\d s behind the 8:39 pace/ : /[34]\.\d s ahead of the 8:39 pace/).test(r.text) && /on/.test(r.cls)); if (n === "Opéra") await shot("split");
  }
  v = await volney(-1, 95); console.log("wrong way on Lelouch's route", JSON.stringify(v)); assert.equal(v.fines, 2); s = await score(); assert.equal(s.total, -50 + s.eggs * 250 + s.missPts); await frames(8); assert.match(await page.$eval("#notes", (e) => e.textContent), /−25 {2}sens interdit/); await shot("wrong-way");
  v = await volney(1, 60); console.log("the right way", JSON.stringify(v)); assert.equal(v.fines, 0);
  assert.equal(await get(() => { const G = window.__rdv, n = G.points.n.wrong; const [x, z] = G.project(48.868974, 2.329495), r = G.world.nearestRoad(x, z), h = (37 * Math.PI) / 180; T.put(r.x, r.z, h, 0); for (let i = 0; i < 900; i++) { G.step(1 / 240, { thr: 0, brk: 1, steer: 0, hb: 0 }); if (i % 4 === 0) G.points.update(1 / 60, [], 0); } return G.points.n.wrong - n; }), 0, "reversing is fined");
  // every metre of Lelouch's own line, on it and 3 m either side, with the kerbs it crosses: nothing to pay
  const line = await get(() => { const G = window.__rdv, R = G.points.rules, all = G.cum.at(-1); let kerbs = 0, fines = 0, seconds = 0; for (const side of [0, 3, -3]) { R.reset(); for (let d = 60; d < all; d += 0.5) { const p = T.along(d), x = p.x + Math.cos(p.th) * side, z = p.z + Math.sin(p.th) * side, c = { x, z, ph: p.th, v: 15, under: false }, up = G.world.liftAt(x, z) > 0; if (R.oneWay(c, 1 / 30)) fines++; if (!side) { if (up) kerbs += 0.5; seconds += R.pavement(c, up ? 1 : 0, 1 / 30); } } } R.reset(); return { metres: Math.round(all), kerbs, fines, seconds }; });
  console.log("Lelouch's own line", JSON.stringify(line)); assert.ok(line.kerbs > 20 && line.fines === 0 && line.seconds === 0);
  k = await kerb(); console.log("pavement, Lelouch's route", JSON.stringify(k)); fine(k);
  // the end: parked in the bay, with time, points and the seconds of the pavement
  await get(() => { const { spot, game } = window.__rdv; game.t = 500; T.put(spot.x, spot.z, spot.th, 0); }); await page.waitForFunction(() => window.__rdv.game.state === "done", { timeout: 5000 }); const end = await look(); console.log("finish", JSON.stringify(end, null, 1));
  assert.ok(/^8:20\.\d · /.test(end.result) && /added to the time/.test(end.stats) && end.keep === "none" && /number 1/.test(end.rank) && end.rows.some((r) => /^Wrong way \| 2/.test(r))); assert.equal(sum(end), (await score()).total); await page.type("#name", "Claude"); await page.keyboard.press("Enter"); await wait(100); await shot("finish"); b = await saved(); console.log("board", JSON.stringify(b.route)); assert.ok(b.route.length === 1 && b.route[0].pts === (await score()).total && b.old === route0);
  console.log("points: all fine");
});
