// Does any part of the car go through the road, as seen from outside? The real game loop is stepped by hand, frame by frame, with real keys, and in
// every frame the lowest points of the body and the four tyres are compared with the ground as it is DRAWN (its height is read back from the graphics card).
// -p LABEL takes pictures instead, from beside the car at road height and from behind: shots/ground/LABEL/
// Several long drives in one go outlast a session of the game (the car then stands still): run montmartre on its own.
// node test/ground.mjs [-n: measure only] [name of a drive ...]      PAGE=_name.html for another page; FPS=20 for slow frames
import assert from "node:assert/strict"; import { offlineGame } from "./offline.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
const args = process.argv.slice(2), pic = args.includes("-p") ? args.splice(args.indexOf("-p"), 2)[1] : null, only = args.includes("-n"), names = args.filter((a) => a !== "-n"), fps = +(process.env.FPS || 60);
export const pump = () => { // from now on frames are drawn only when the test asks
  const raf = window.requestAnimationFrame.bind(window); let q = [], own = false, now = 0;
  window.requestAnimationFrame = (f) => (own ? q.push(f) : raf(f));
  window.__pump = { hold() { own = true; now = performance.now() + 100; }, step(ms) { now += ms; const l = q; q = []; for (const f of l) f(now); } };
};
export const kit = () => { // measuring tools inside the page
  const { R, W = window.__rdv.world, hero, car, ride, skids, route } = { ...window.__rdv, W: window.__rdv.world }, gl = R.renderer, Mesh = skids.mesh.constructor, Shader = skids.mesh.material.constructor, Scene = R.scene.constructor;
  const Ortho = (() => { let l = null; R.scene.traverse((o) => { if (o.isDirectionalLight) l ??= o; }); return l.shadow.camera.constructor; })(), Target = R.composer.renderTarget1.constructor;
  const mat = new Shader({ side: 2, uniforms: { y0: { value: 0 } }, vertexShader: "varying float h; uniform float y0; void main() { vec4 w = modelMatrix * vec4( position, 1.0 ); h = w.y - y0; gl_Position = projectionMatrix * viewMatrix * w; }", fragmentShader: "varying float h; void main() { gl_FragColor = vec4( h, 1.0, 0.0, 1.0 ); }" });
  const NX = 96, NZ = 240, WX = 2.4, WZ = 6, UPTO = 0.45, rt = new Target(NX, NZ, { type: 1015, minFilter: 1003, magFilter: 1003 }), cam = new Ortho(-WX / 2, WX / 2, WZ / 2, -WZ / 2, 0, 8), buf = new Float32Array(NX * NZ * 4), scene = new Scene();
  const solid = []; let here = null; gl.getContext().getExtension("EXT_color_buffer_float");
  R.scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.geometry.boundingSphere && !o.matrixAutoUpdate && !o.material.transparent && o !== skids.mesh) solid.push(o); });
  function map(y) { // height of the drawn ground round the car
    if (!here || Math.hypot(here[0] - car.x, here[1] - car.z) > 8) { here = [car.x, car.z]; scene.clear(); for (const o of solid) { const s = o.geometry.boundingSphere, m = o.matrixWorld.elements; if (Math.hypot(s.center.x + m[12] - car.x, s.center.z + m[14] - car.z) < s.radius + 14) { const p = new Mesh(o.geometry, mat); p.frustumCulled = false; p.matrixAutoUpdate = false; p.matrix.copy(o.matrixWorld); p.matrixWorld.copy(o.matrixWorld); scene.add(p); } } }
    cam.position.set(car.x, y + UPTO, car.z); cam.rotation.set(-Math.PI / 2, 0, -car.th, "YXZ"); cam.rotation.order = "YXZ"; cam.rotation.set(-Math.PI / 2, -car.th, 0); cam.updateMatrixWorld(true); mat.uniforms.y0.value = y;
    const was = gl.getRenderTarget(), c = gl.getClearColor(cam.userData.c ??= new hero.mats[0].color.constructor()).clone(), a = gl.getClearAlpha(); gl.setRenderTarget(rt); gl.setClearColor(0, 0); gl.clear(); gl.render(scene, cam); gl.readRenderTargetPixels(rt, 0, 0, NX, NZ, buf); gl.setRenderTarget(was); gl.setClearColor(c, a);
  }
  const at = (x, z) => { const dx = x - car.x, dz = z - car.z, c = Math.cos(car.th), s = Math.sin(car.th), r = dx * c + dz * s, f = dx * s - dz * c, i = Math.floor((r / WX + 0.5) * NX), j = Math.floor((f / WZ + 0.5) * NZ); if (i < 0 || j < 0 || i >= NX || j >= NZ) return null; const k = (j * NX + i) * 4; return buf[k + 1] ? buf[k] : null; };
  // the lowest point of the body over every 6 cm of its plan, and the skin round the wheels
  const body = hero.group.children[0], V = hero.group.position.constructor, low = new Map(), wing = [[], []];
  body.traverse((o) => { if (!o.isMesh) return; const P = o.geometry.attributes.position, M = o.matrix.clone().identity(); for (let q = o; q !== body; q = q.parent) { q.updateMatrix(); M.premultiply(q.matrix); } const v = new V(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); v.applyMatrix4(M); const k = Math.round(v.x / 0.06) + "," + Math.round(v.z / 0.06), w = low.get(k); if (!w || v.y < w.y) low.set(k, v.clone()); } });
  const pts = [...low.values()].filter((p) => p.y < 0.42), pivots = hero.group.children.filter((c) => c !== body && c.position.y > 0.2), v = new V(), inv = body.matrixWorld.clone(), RW = 0.328;
  function measure() {
    hero.group.updateMatrixWorld(true); const y = car.y; map(y); let b = 9, bp = null, tyre = 9, lift = -9, poke = 9, drawn = [], squeeze = 0;
    for (const p of pts) { v.copy(p).applyMatrix4(body.matrixWorld); const g = at(v.x, v.z); if (g !== null && v.y - y - g < b) { b = v.y - y - g; bp = [p.x, p.y, p.z].map((q) => +q.toFixed(2)); } }
    inv.copy(body.matrixWorld).invert();
    for (const w of pivots) { let best = 9; for (let d = -0.3; d <= 0.301; d += 0.05) for (const x of [-0.08, 0, 0.08]) { v.set(x, -Math.sqrt(RW * RW - d * d), d).applyMatrix4(w.matrixWorld); const g = at(v.x, v.z); if (g !== null) best = Math.min(best, v.y - y - g); } tyre = Math.min(tyre, best); lift = Math.max(lift, best);
      v.set(0, 0, 0).applyMatrix4(w.matrixWorld).applyMatrix4(inv); squeeze = Math.max(squeeze, v.y - RW);
      for (let k = 1; k < 12; k++) { const an = (k / 12) * Math.PI; v.set(Math.sign(w.position.x) * 0.1, Math.sin(an) * RW * 0.98, Math.cos(an) * RW * 0.98).applyMatrix4(w.matrixWorld).applyMatrix4(inv); if (Math.hypot(v.z - w.position.z, v.y - RW) > 0.4) poke = Math.min(poke, 0.9 - Math.abs(v.x)); } } // beyond the edge of the arch the wing hides the tyre, unless it stands out sideways
    const { terrain } = window.__rdv; if (!car.under) for (const [dx, dz] of [[0, 0], [0.76, -1.7], [-0.76, -1.7], [0.76, 1.25], [-0.76, 1.25]]) { const c = Math.cos(car.th), s = Math.sin(car.th), x = car.x + dx * c - dz * s, z = car.z + dx * s + dz * c, g = at(x, z); if (g !== null) drawn.push(g + y - terrain(x, z) - W.liftAt(x, z)); }
    return { b, bp, tyre, lift, poke, squeeze, drawn, at: [car.x, car.z] };
  }
  const keys = (list) => { for (const c of ["KeyW", "KeyS", "KeyA", "KeyD", "Space"]) window.dispatchEvent(new KeyboardEvent(list.includes(c) ? "keydown" : "keyup", { code: c })); };
  const put = (x, z, th, kmh = 0) => { Object.assign(car, { x, z, th, ph: th, v: kmh / 3.6, w: 0, steer: 0, shake: 0, crashes: 0, yaw: 0 }); };
  Object.assign(window, { K: { measure, keys, put, map, at, buf } }); void route; void ride;
};
export const start = async (page, fast = true, begun = false) => { // a free drive in the outside view, frames under our control
  if (!begun) { await page.click("[data-view=chase]"); await page.click("[data-mode=free]"); } await page.waitForFunction(() => window.__rdv.game.state === "drive", { timeout: 30000 });
  await page.evaluate(kit); await page.evaluate((fast) => { const { R, traffic } = window.__rdv; for (const c of traffic.cars.splice(0)) c.mesh.visible = false; window.__own = R.render; if (fast) R.render = () => {}; window.__pump.hold(); return new Promise((r) => setTimeout(r, 60)); }, fast);
};
// [where, starting speed km/h, [seconds, keys] ...]; where: [lat, lon, heading] or metres along Lelouch's road; auto: the test driver, m/s, over so many metres
export const DRIVES = {
  concordeLeft: { at: [48.86626, 2.3229, 250], kmh: 60, keys: [[2.5, "KeyW KeyA"], [2, "KeyW KeyD"], [1.2, "KeyS KeyD"]] },
  concordeSlalom: { at: [48.8652, 2.3223, 300], kmh: 70, keys: [...Array(8)].map((_, i) => [0.55, "KeyW " + (i % 2 ? "KeyA" : "KeyD")]) },
  concordeHandbrake: { at: [48.86626, 2.3229, 230], kmh: 70, keys: [[1.1, "Space KeyA"], [1.5, "KeyW"], [1, "Space KeyD"], [1.5, "KeyW"]] },
  brakeAndSway: { at: [48.8652, 2.3223, 300], kmh: 90, keys: [[0.4, "KeyW KeyA"], [0.6, "KeyS KeyD"], [0.8, "KeyS KeyA"], [1, "KeyW KeyA"]] },
  reversing: { at: [48.8652, 2.3223, 300], kmh: 0, keys: [[3, "KeyS KeyD"], [2, "KeyS KeyA"], [2, "KeyW KeyD"]] },
  champsKerb: { at: [48.87090, 2.30330, 318], kmh: 45, keys: [[1.5, "KeyW KeyD"], [1, "KeyW KeyA"], [1.5, "KeyW"], [1.5, "KeyS"]] },
  etoile: { from: 1750, to: 2500, auto: 20 }, champs: { from: 2500, to: 3100, auto: 30 }, opera: { from: 5600, to: 6500, auto: 20 },
  pigalle: { from: 7600, to: 8600, auto: 20 }, montmartre: { from: 8800, to: 99999, auto: 14 }, whole: { from: 700, to: 99999, auto: 24, every: 6 },
  lepic: { at: [48.88530, 2.33420, 20], kmh: 40, keys: [[1, "KeyW"], [0.7, "KeyW KeyA"], [0.7, "KeyW KeyD"], [1, "KeyS KeyA"]] },
  acrossSlope: { tilted: 1, kmh: 25, keys: [[1.2, "KeyW"], [0.8, "KeyW KeyD"], [0.8, "KeyW KeyA"]] }, alongTilted: { tilted: 2, kmh: 40, keys: [[1, "KeyW KeyA"], [1, "KeyW KeyD"], [1, "KeyS"]] },
};
export const drive = (page, D, fps) => page.evaluate(async (D, fps) => {
  const { car, auto, route, cum, project } = window.__rdv, { K } = window, out = []; let i = 0;
  const pose = (d) => { let k = 0; while (k < cum.length - 2 && cum[k + 1] < d) k++; const a = route[k], b = route[k + 1], t = (d - cum[k]) / (cum[k + 1] - cum[k]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[0] - a[0], a[1] - b[1]), k]; };
  const one = () => { window.__pump.step(1000 / fps); if (++i % (D.every || 1) === 0) out.push({ t: +(i / fps).toFixed(2), kmh: Math.round(car.v * 3.6), pave: window.__rdv.ride.pave > 0, ...K.measure() }); };
  if (D.at || D.tilted) { // tilted: the places where a street leans most to one side, as one drives along it
    const lean = () => { const { world: W, terrain } = window.__rdv, seen = new Set(), l = []; for (const a of W.roadGrid.m.values()) for (const q of a) { const n = Math.hypot(q.bx - q.ax, q.bz - q.az); if (seen.has(q) || n < 12 || q.data.ped || q.data.lvl || q.data.w < 6) continue; seen.add(q); const x = (q.ax + q.bx) / 2, z = (q.az + q.bz) / 2, ux = (q.bx - q.ax) / n, uz = (q.bz - q.az) / n, up = (w) => terrain(x - uz * w, z + ux * w), t = (up(1.5) - up(-1.5)) / 3; if (Math.abs(t - (up(0.7) - up(-0.7)) / 1.4) < 0.02 && !W.liftAt(x, z) && !W.colliders.nearest(x, z, 1)) l.push([Math.abs(t), x, z, Math.atan2(ux, -uz)]); } return l.sort((a, b) => b[0] - a[0]); };
    const [x, z, th] = D.at ? [...project(D.at[0], D.at[1]), (D.at[2] * Math.PI) / 180] : lean()[D.tilted * 4].slice(1); if (D.tilted) console.log("tilt " + lean()[D.tilted * 4][0].toFixed(3)); K.put(x, z, th, D.kmh); window.__pump.step(1000 / fps); car.v = D.kmh / 3.6; for (const [s, k] of D.keys) { K.keys(k.split(" ")); for (let n = 0; n < s * fps; n++) one(); } K.keys([]); }
  else { const [x, z, th, k] = pose(D.from), end = Math.min(D.to, cum[cum.length - 1] - 25); K.put(x, z, th, D.auto * 2); Object.assign(auto, { on: true, speed: D.auto, scale: 1, done: false, log: [], stuckAt: -1, stuckT: 0 }); car.prog = k; window.__pump.step(1000 / fps);
    while (auto.on && cum[car.prog || 0] < end && i < 40000) { one(); if (i % 600 === 0) await new Promise((r) => setTimeout(r, 0)); } auto.on = false; }
  if (!out.length) return null;
  const q = (f, p) => { const a = out.map(f).sort((x, y) => x - y); return +(a[Math.floor((a.length - 1) * p)] * 100).toFixed(1); }, worst = out.reduce((a, o) => (o.b < a.b ? o : a)), wt = out.reduce((a, o) => (o.tyre < a.tyre ? o : a)), dr = out.flatMap((o) => o.drawn).sort((a, b) => a - b);
  const [lat, lon] = window.__rdv.unproject(...worst.at), T = window.__rdv.unproject(...wt.at);
  return { frames: out.length, ended: window.__rdv.game.state !== "drive", body: { lowest: q((o) => o.b, 0), hundredth: q((o) => o.b, 0.01), typical: q((o) => o.b, 0.5), framesUnder: out.filter((o) => o.b < 0).length, under3cm: out.filter((o) => o.b < 0.03).length, where: [lat.toFixed(5), lon.toFixed(5), worst.kmh + " km/h", worst.t + " s", worst.pave ? "pavement" : "road"].join(" "), part: worst.bp },
    tyres: { deepest: q((o) => o.tyre, 0), hundredth: q((o) => o.tyre, 0.01), tenth: q((o) => o.tyre, 0.1), typical: q((o) => o.tyre, 0.5), highest: q((o) => o.lift, 1), highestTenth: q((o) => o.lift, 0.9), worst: Object.entries(out.filter((o) => o.tyre < -0.05).reduce((m, o) => { const p = window.__rdv.unproject(...o.at).map((v) => v.toFixed(4)).join(); m[p] = Math.min(m[p] ?? 0, +(o.tyre * 100).toFixed(0)); return m; }, {})).slice(0, 25).map((e) => e.join(":")).join(" "), where: [T[0].toFixed(5), T[1].toFixed(5), wt.t + " s", wt.pave ? "pavement" : "road"].join(" ") }, wings: { closest: q((o) => o.poke, 0), squeeze: q((o) => o.squeeze, 1) },
    drawnRoad: dr.length ? [0, 0.01, 0.1, 0.5, 0.9, 0.99, 1].map((p) => +(dr[Math.floor((dr.length - 1) * p)] * 100).toFixed(1)) : [] };
}, D, fps);
// one picture of the car as it stands in this frame: [ahead, to the right, up, look at height]
export const snap = (page, [a, r, h, ly], fov = 40) => page.evaluate((a, r, h, ly, fov) => { const { R, car } = window.__rdv, c = R.camera, s = Math.sin(car.th), k = Math.cos(car.th), y = window.__rdv.hero.group.position.y; c.position.set(car.x + s * a + k * r, y + h, car.z - k * a + s * r); c.lookAt(car.x, y + ly, car.z); c.fov = fov; c.updateProjectionMatrix(); R.lockResolution = true; window.__own(1 / 60, 0); window.__own(1 / 60, 0); return R.renderer.domElement.toDataURL("image/png"); }, a, r, h, ly, fov).then((u) => Buffer.from(u.split(",")[1], "base64"));
const LOOK = { // [drive, seconds, view, name]
  views: { side: [0.1, 4.6, 0.35, 0.55], far: [0.1, -4.6, 0.35, 0.55], rear: [-5.2, 0.5, 0.5, 0.6], quarter: [-3.8, 3.2, 1.1, 0.5] },
  shots: [["concordeLeft", 0.5], ["concordeLeft", 1.6], ["concordeSlalom", 0.75], ["concordeHandbrake", 0.9], ["lepic", 1.4], ["lepic", 2.0], ["acrossSlope", 1.6], ["reversing", 2.5]],
};
if (process.argv[1].endsWith("/ground.mjs") && pic) await offlineGame("high", async (page) => {
  const dir = `shots/ground/${pic}/`; mkdirSync(dir, { recursive: true }); await start(page);
  for (const [n, t] of LOOK.shots) { if (names.length && !names.includes(n)) continue; const D = DRIVES[n], keys = []; let left = t; for (const [s, k] of D.keys) { if (left <= 0) break; keys.push([Math.min(s, left), k]); left -= s; } await drive(page, { ...D, keys, every: 1e9 }, 60);
    for (const [v, q] of Object.entries(LOOK.views)) writeFileSync(`${dir}${n}-${t}-${v}.png`, await snap(page, q)); }
}, undefined, pump);
else if (process.argv[1].endsWith("/ground.mjs")) await offlineGame("low", async (page) => {
  await start(page); const bad = [];
  for (const [n, D] of Object.entries(DRIVES)) {
    if (names.length ? !names.includes(n) : n === "whole") continue;
    const r = await drive(page, D, fps); console.log(n.padEnd(18), JSON.stringify(r));
    if (n === "alongTilted") continue; // at a step of 30 cm in the height map near Porte Dauphine: measured, not judged
    // the 1st percentile, not the single lowest frame: a stone or a post beside the car counts as ground there. Tyres: zebra stripes are drawn up to 6 cm above a street that bends, and sink under them
    if (r.ended) bad.push(n + ": the game's session ran out during the drive, run it on its own"); if (r.body.hundredth < 1) bad.push(n + ": body " + r.body.hundredth + " cm"); if (r.wings.closest < 0) bad.push(n + ": wheel through the wing"); if (r.tyres.hundredth < -7) bad.push(n + ": tyres " + r.tyres.hundredth + " cm");
  }
  if (!only) { assert.deepEqual(bad, []); console.log("ground: all fine"); }
}, undefined, pump);
