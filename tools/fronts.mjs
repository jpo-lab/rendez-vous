// The buildings along Lelouch's route whose fronts are still invented, one entry per street wall that can be seen from the road.
// node tools/fronts.mjs list [page in dist/]   writes references/fronts/list.json
import { mkdirSync, writeFileSync } from "node:fs"; import { offlineGame } from "../test/offline.mjs";
// node tools/fronts.mjs look [page in dist/] KEY [KEY ...]   draws those walls square on and lays each beside its street photos: data/raw/references/fronts/sheets/
import { spawnSync } from "node:child_process"; import { readFileSync } from "node:fs";
const [cmd = "list", page_ = "rendez-vous.html", ...keys] = process.argv.slice(2), GAME = "data/raw/references/fronts/game/";
if (cmd === "look") {
  const all = new Map([...JSON.parse(readFileSync("references/fronts/list.json", "utf8")), ...JSON.parse(readFileSync("references/fronts/list-more.json", "utf8"))].map((w) => [w.key, w])); mkdirSync(GAME, { recursive: true });
  await offlineGame("high", async (page) => {
    await page.setViewport({ width: 780, height: 660, deviceScaleFactor: 1 }); await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
    await page.addStyleTag({ content: "#hud,#flyhelp,#credits,.credits{display:none!important}" });
    await page.evaluate(() => { const { R, traffic } = window.__rdv; for (const c of traffic.cars.splice(0)) c.mesh.visible = false; R.lockResolution = true; R._set = R.render; R.render = (dt, s) => { const v = R._view; if (v) { const c = R.camera; c.position.set(v.x, v.y, v.z); c.rotation.set(0, v.yaw, 0); c.near = v.d - 3; c.fov = v.fov; c.updateProjectionMatrix(); R.scene.environmentIntensity = 3; R.film.uniforms.grain.value = 0; } R._set(dt, s); }; });
    for (const k of keys) { const w = all.get(k); if (!w) { console.log(k, "is not on the list"); continue; } const m = 2.5, y1 = w.height + 5, ppm = Math.min(620 / (y1 + 1), 760 / (w.width + 2 * m));
      const box = await page.evaluate(async ([k, ppm, y1]) => { const { R, world: W, lookFrom, unproject } = window.__rdv, w = W.generic.find((q) => q.key === k); if (!w) return null; const d = 13, x = (w.A[0] + w.B[0]) / 2 + w.n[0] * d, z = (w.A[1] + w.B[1]) / 2 + w.n[1] * d;
        lookFrom(...unproject(x, z), 2, (Math.atan2(-w.n[0], w.n[1]) * 180) / Math.PI, 0); R._view = { x, z, d, y: w.foot + (y1 - 1) / 2, yaw: Math.atan2(w.n[0], w.n[1]), fov: (2 * Math.atan(330 / ppm / d) * 180) / Math.PI }; await new Promise((r) => setTimeout(r, 450)); return 1; }, [k, ppm, y1]);
      if (!box) { console.log(k, "is not in this build"); continue; } const W2 = Math.min(780, Math.round((w.width + 2 * m) * ppm)), H2 = Math.round((y1 + 1) * ppm); await page.screenshot({ path: GAME + k.replace(",", "_") + ".png", clip: { x: Math.round(390 - W2 / 2), y: Math.round(330 - H2 / 2), width: W2, height: H2 } }); }
  }, page_);
  const r = spawnSync("python3", ["tools/front_photos.py", "sheet", ...keys, "--game"], { encoding: "utf8" }); console.log(r.stdout + r.stderr); process.exit(r.status);
}
// node tools/fronts.mjs heights   writes src/fronts/heights.json: eaves and roof of route buildings whose surveyed height is wrong,
// from two sources: the heights read off the photos (`tall` in the records) and the laser survey, sampled just behind each wall
if (cmd === "heights") {
  const { openMNH } = await import("./mnh.mjs"), mn = openMNH(), more = JSON.parse(readFileSync("references/fronts/list-more.json", "utf8")), list = [...JSON.parse(readFileSync("references/fronts/list.json", "utf8")), ...more], beside = new Set(more), route = JSON.parse(readFileSync("src/fronts/route.json", "utf8")), R = {}, best = new Map(), doubt = [];
  for (const n of ["west", "opera", "chaussee", "pigalle", "clichy", "caulaincourt", "butte", "north-opera", "north-clichy", "north-butte", "south", "foch", "royale", "louvre-east", "champs-side"]) Object.assign(R, JSON.parse(readFileSync(`src/fronts/${n}.json`, "utf8")));
  const med = (a) => { a = a.filter((v) => !Number.isNaN(v)).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : NaN; };
  for (const e of Object.values(R)) if (e.parts && !e.tall) { const t = e.parts.map((p) => p.tall || 0); if (t.every(Boolean)) e.tall = Math.max(...t); } // several houses, one roof: the tallest
  for (const w of list) {
    const house = route[w.key] ?? w.id; if (house === undefined || w.low) continue; const [ax, az] = w.A, [bx, bz] = w.B, l = Math.hypot(bx - ax, bz - az), f = (w.facing * Math.PI) / 180, nx = Math.sin(f), nz = -Math.cos(f), r = R[w.key];
    const L = [0.7, 1.2, 2, 3, 4.5].map((d) => { const v = []; for (let t = 0.4; t < l - 0.3; t += 0.5) v.push(mn.at(ax + ((bx - ax) * t) / l - nx * d, az + ((bz - az) * t) / l - nz * d)); return med(v); });
    const steady = !L.some(Number.isNaN) && L[2] - L[0] < 3 && L[0] - L[2] < 1, roof = Math.max(L[3], L[4]); let eaves = 0, weight = 0;
    if (r?.tall) { const fits = steady ? (r.tall < L[0] + 1.5 && r.tall > L[0] - 6) || (r.sure >= 0.5 && Math.abs(r.tall - L[1]) < Math.abs(w.height - L[1]) / 2) : null; if (fits || (fits === null && r.sure >= 0.5)) { eaves = r.tall; weight = 2 + r.sure; } else doubt.push(`${w.key} photo ${r.tall} (sure ${r.sure}) laser ${L.map((v) => v.toFixed(1)).join(" ")} survey ${w.height}`); }
    const off = L[0] - 1 - w.height; // whoever read the photos would have seen a house much lower than the map says
    if (!eaves && steady && w.width >= 4 && L[0] > 6 && Math.abs(off) > 3.5 && (off > 0 || (roof - L[0] < 5 && (!r || off > -6)))) { eaves = L[0] - 1; weight = Math.min(1, w.width / 40); }
    if (!beside.has(w)) weight += 0.5; // the walls on the road itself count more than those down a side street
    const at = [(ax + bx) / 2, (az + bz) / 2].map((v) => +v.toFixed(1)), first = best.get(house), id = first && Math.hypot(first.at[0] - at[0], first.at[1] - at[1]) > 45 ? house + "b" : house; // two houses can share a number: the second gets a "b"
    if (eaves && Math.abs(eaves - w.height) > (r?.arcade ? 0.05 : 0.8) && !(best.get(id)?.weight >= weight)) best.set(id, { weight, at, eaves: +eaves.toFixed(1), roof: +Math.max(eaves, Math.min(eaves + 7, Number.isNaN(roof) ? eaves + 3 : roof)).toFixed(1), was: w.height, by: r?.tall === eaves ? "photo" : "laser" });
  }
  const out = Object.fromEntries([...best].map(([k, { weight, ...v }]) => [k, v])); writeFileSync("src/fronts/heights.json", JSON.stringify(out)); const v = Object.values(out);
  console.log(v.length, "buildings corrected:", v.filter((e) => e.by === "photo").length, "from photos,", v.filter((e) => e.by === "laser").length, "from the laser survey; higher", v.filter((e) => e.eaves > e.was).length, "lower", v.filter((e) => e.eaves < e.was).length); console.log("photo and laser disagree, survey kept:\n" + doubt.join("\n")); process.exit(0);
}
// node tools/fronts.mjs more [page in dist/]   the walls beside the route that are not on the first list: near it (45 m) or seen from it down a side
// street (130 m). Writes references/fronts/list-more.json and adds the four stretches of 24 December 2026 to sections.json
// node tools/fronts.mjs from NAME PAGE X0 X1 REACH STREET [STREET ...]   a new stretch: the walls not listed yet that can be seen from those streets
// between X0 and X1 (metres east), at most REACH metres away. "route" stands for Lelouch's own line
if (cmd !== "list" && cmd !== "more" && cmd !== "from") throw Error("list, more, from, look or heights");
const FROM = cmd === "from" ? { name: page_, x0: +keys[1], x1: +keys[2], far: +keys[3], streets: keys.slice(4) } : null;
const MORE = cmd !== "list", known = MORE ? ["list", ...(FROM ? ["list-more"] : [])].flatMap((f) => JSON.parse(readFileSync(`references/fronts/${f}.json`, "utf8"))).map((w) => w.key) : [];
await offlineGame("low", async (page) => {
  const out = await page.evaluate(({ MORE, known, FROM }) => {
    const FAR = FROM ? FROM.far : MORE ? 130 : 45, seenBefore = new Set(known), { world: W, route, unproject } = window.__rdv, r1 = (v) => +v.toFixed(1), cum = [0]; for (let i = 1; i < route.length; i++) cum.push(cum[i - 1] + Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]));
    const eyes = []; for (let i = 1; i < route.length; i++) { const [x0, z0] = route[i - 1], [x1, z1] = route[i], L = cum[i] - cum[i - 1] || 1; for (let d = 0; d < L; d += 4) eyes.push([x0 + ((x1 - x0) * d) / L, z0 + ((z1 - z0) * d) / L, cum[i - 1] + d, (x1 - x0) / L, (z1 - z0) / L]); }
    if (FROM) { const keep = FROM.streets.includes("route") ? eyes.filter((e) => e[0] > FROM.x0 && e[0] < FROM.x1) : [], done = new Set(); eyes.length = 0; eyes.push(...keep);
      for (let x = FROM.x0; x < FROM.x1; x += 12) for (let z = FROM.z?.[0] ?? -200; z < 2200; z += 12) { const q = W.nearestRoad(x, z, 30); if (!q || done.has(q.road) || !FROM.streets.includes(q.road.label)) continue; done.add(q.road);
        const p = q.road.pts; for (let i = 1; i < p.length; i++) { const [x0, z0] = p[i - 1], [x1, z1] = p[i], L = Math.hypot(x1 - x0, z1 - z0) || 1; for (let d = 0; d < L; d += 5) { const X = x0 + ((x1 - x0) * d) / L; if (X > FROM.x0 && X < FROM.x1) eyes.push([X, z0 + ((z1 - z0) * d) / L, 0, (x1 - x0) / L, (z1 - z0) / L]); } } }
      if (!eyes.length) throw Error("no such street"); }
    const cross = (px, pz, qx, qz, s) => { const c = (ax, az, bx, bz, x, z) => (bx - ax) * (z - az) - (bz - az) * (x - ax); return c(px, pz, qx, qz, s.ax, s.az) * c(px, pz, qx, qz, s.bx, s.bz) < 0 && c(s.ax, s.az, s.bx, s.bz, px, pz) * c(s.ax, s.az, s.bx, s.bz, qx, qz) < 0; };
    const walls = [];
    for (const w of W.generic) {
      if (w.width < (MORE ? 4 : 1.4) || seenBefore.has(w.key) || (MORE && w.low)) continue; const mx = (w.A[0] + w.B[0]) / 2, mz = (w.A[1] + w.B[1]) / 2; let best = null, seen = 0;
      for (const e of eyes) { const dx = e[0] - mx, dz = e[1] - mz, d = Math.hypot(dx, dz); if (d > FAR + 15) continue; const face = (dx * w.n[0] + dz * w.n[1]) / d; if (face < 0.12) continue;
        const px = mx + w.n[0] * 0.4, pz = mz + w.n[1] * 0.4; let hid = false; for (const s of W.colliders.query((e[0] + px) / 2, (e[1] + pz) / 2, d / 2)) if (s.data === "b" && cross(e[0], e[1], px, pz, s)) { hid = true; break; }
        if (hid) continue; seen++; if (!best || d < best.d) best = { d, km: e[2] / 1000, side: e[3] * -dz - e[4] * -dx > 0 ? "R" : "L" }; }
      if (MORE && !FROM && !best && w.near) { let d = 1e9, km = 0; for (const e of eyes) { const q = Math.hypot(e[0] - mx, e[1] - mz); if (q < d) { d = q; km = e[2] / 1000; } } best = { d, km, side: "-" }; }
      if (!best || (best.d > FAR && (FROM || !w.near))) continue;
      walls.push({ key: w.key, km: +best.km.toFixed(3), side: best.side, away: r1(best.d), seen, street: W.nearestRoad(mx + w.n[0] * 6, mz + w.n[1] * 6, 40)?.road.label || "", at: unproject(mx, mz).map((v) => +v.toFixed(6)), A: w.A.map(r1), B: w.B.map(r1), facing: Math.round((Math.atan2(w.n[0], -w.n[1]) * 180) / Math.PI + 360) % 360, width: r1(w.width), height: r1(w.height), floors: w.floors, year: w.year, kind: w.kind, low: !!w.low, id: w.id, alone: w.alone });
    }
    const segs = new Map(); for (const w of walls) for (const s of W.colliders.query((w.A[0] + w.B[0]) / 2, (w.A[1] + w.B[1]) / 2, 45)) if (s.data === "b") segs.set(s, [s.ax, s.az, s.bx, s.bz].map((v) => +v.toFixed(2)));
    return { total: W.generic.length, walls: walls.sort((a, b) => a.km - b.km), segs: [...segs.values()] };
  }, { MORE, known, FROM });
  if (FROM) {
    const S = JSON.parse(readFileSync("references/fronts/sections.json", "utf8")), L = "references/fronts/list-more.json", f = "data/raw/references/fronts/walls.json", segs = new Map([...JSON.parse(readFileSync(f, "utf8")), ...out.segs].map((v) => [v.join(), v]));
    out.walls.sort((a, b) => b.seen * b.width - a.seen * a.width); S[FROM.name] = [...(S[FROM.name] ?? []), ...out.walls.map((w) => w.key)]; // what one sees most of first
    writeFileSync("references/fronts/sections.json", JSON.stringify(S)); writeFileSync(L, "[\n" + [...JSON.parse(readFileSync(L, "utf8")), ...out.walls].map((w) => JSON.stringify(w)).join(",\n") + "\n]\n"); writeFileSync(f, JSON.stringify([...segs.values()]));
    console.log(FROM.name, out.walls.length, "walls,", Math.round(out.walls.reduce((a, w) => a + w.width, 0)), "m"); return;
  }
  if (MORE) { // each wall goes to the agent of the stretch whose walls are nearest
    const old = JSON.parse(readFileSync("references/fronts/list.json", "utf8")), S = JSON.parse(readFileSync("references/fronts/sections.json", "utf8")), of = new Map(Object.entries(S).flatMap(([n, ks]) => ks.map((k) => [k, n]))), team = { "north-opera": [], "north-clichy": [], "north-butte": [], south: [] };
    const P = old.filter((w) => of.has(w.key)).map((w) => [...w.key.split(",").map((v) => v / 10), of.get(w.key), w.at[0]]);
    for (const w of out.walls) { const [x, z] = w.key.split(",").map((v) => v / 10); let b = null, bd = 1e9; for (const p of P) { const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) { bd = d; b = p; } } const n = b[2]; team[n === "clichy" ? "north-clichy" : n === "caulaincourt" || n === "butte" ? "north-butte" : (n === "opera" && w.at[0] > 48.8693) || n === "chaussee" || n === "pigalle" ? "north-opera" : "south"].push(w); }
    for (const [n, ws] of Object.entries(team)) { ws.sort((a, b) => a.away - b.away); S[n] = ws.map((w) => w.key); console.log(n, ws.length, "walls,", new Set(ws.map((w) => w.id)).size, "buildings,", Math.round(ws.reduce((a, w) => a + w.width, 0)), "m; within 45 m:", ws.filter((w) => w.away <= 45).length, "within 80 m:", ws.filter((w) => w.away <= 80).length); }
    writeFileSync("references/fronts/sections.json", JSON.stringify(S)); writeFileSync("references/fronts/list-more.json", "[\n" + out.walls.map((w) => JSON.stringify(w)).join(",\n") + "\n]\n"); const f = "data/raw/references/fronts/walls.json", segs = new Map([...JSON.parse(readFileSync(f, "utf8")), ...out.segs].map((v) => [v.join(), v])); writeFileSync(f, JSON.stringify([...segs.values()])); return;
  }
  mkdirSync("references/fronts", { recursive: true }); writeFileSync("references/fronts/list.json", "[\n" + out.walls.map((w) => JSON.stringify(w)).join(",\n") + "\n]\n");
  mkdirSync("data/raw/references/fronts", { recursive: true }); writeFileSync("data/raw/references/fronts/walls.json", JSON.stringify(out.segs)); // what may stand between a camera and a wall: tools/front_photos.py
  const by = {}; for (const w of out.walls) { const e = (by[w.street] ??= { walls: 0, buildings: new Set(), metres: 0, from: 99, to: 0, short: 0 }); e.walls++; e.buildings.add(w.id); e.metres += w.width; e.from = Math.min(e.from, w.km); e.to = Math.max(e.to, w.km); if (w.width < 4) e.short++; }
  console.log("generic street walls in the city", out.total, "| seen from the route within 45 m:", out.walls.length, "of", new Set(out.walls.map((w) => w.id)).size, "buildings,", Math.round(out.walls.reduce((a, w) => a + w.width, 0)), "m");
  for (const [k, e] of Object.entries(by).sort((a, b) => a[1].from - b[1].from)) console.log(`${e.from.toFixed(2)}-${e.to.toFixed(2)} km`.padEnd(16), k.padEnd(34), "buildings", String(e.buildings.size).padStart(3), "walls", String(e.walls).padStart(3), "short", String(e.short).padStart(3), "metres", Math.round(e.metres));
}, FROM ? keys[0] : page_);
