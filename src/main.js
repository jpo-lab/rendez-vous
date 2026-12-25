import * as THREE from "three";
import { ROUTE, TARGET_SECONDS, project, terrain, loadMap, unproject, unflat } from "./data.js";
import { alignRohan } from "./rivoli-louvre.js";
import { tunnelFloor, tunnelLit, isLow, cruise, startMetres, LOOP, STEP, LINE, APPROACH, setBack } from "./peripherique.js";
import { onTerrace, streetNear } from "./lemonnier.js";
import { unpackRoads, buildGraph, computeRoute } from "./graph.js";
import { buildWorld, makeMaterials } from "./world.js";
import { buildProps } from "./props.js";
import { buildJunctions, createTraffic } from "./traffic.js";
import { createRenderer } from "./render.js";
import { createEngine, REDLINE, IDLE } from "./audio.js";
import { buildSpot } from "./finish.js";
import { loadPhotos, smoothEdges } from "./photo.js";
import { createHeadlights, stepBack } from "./headlights.js";
import { createSkids } from "./skid.js";
import { createTyreSmoke } from "./tyre-smoke.js";
import { flags } from "./flags.js";
import { createRide } from "./ride.js";
import { createCrash } from "./crash.js";
import { PARK } from "./route.js";
import { buildBusinesses, loadLogos } from "./businesses.js";
import { createLife } from "./life.js";
import { createDachshund } from "./dachshund.js";
import { waterClock } from "./water.js";
import { buildMercedes } from "./mercedes.js";
import { createPoints } from "./points.js";
import { createBoards, minus } from "./boards.js";
import { createRules } from "./rules.js";
import { STARTS, randomStart, findStart } from "./starts.js";
import { createSplits } from "./splits.js";
import { createMinimap } from "./minimap.js";
import { handOver } from "./hand-over.js";
import { say, bring, breathe } from "./progress.js";

const $ = (id) => document.getElementById(id);
const show = (id, on = true) => ($(id).style.display = on ? "" : "none");
const fmt = (t) => { t = Math.round(t * 10) / 10; const m = Math.floor(t / 60), s = t - m * 60; return m + ":" + (s < 10 ? "0" : "") + s.toFixed(1); };
const store = { get: (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

// ---------- renderer ----------
const quality = new URLSearchParams(location.search).get("q") || store.get("rdv-quality", "high");
const R = createRenderer($("view"), quality);
const { scene, camera } = R, lights = createHeadlights(scene);
document.querySelectorAll("[data-q]").forEach((b) => { b.classList.toggle("on", b.dataset.q === quality); b.addEventListener("click", () => { if (b.dataset.q !== quality) { store.set("rdv-quality", b.dataset.q); location.reload(); } }); });

// What the player's own keyboard prints on a key (Z for W, Q for A, A for Q on a French AZERTY keyboard).
const label = { KeyW: "W", KeyA: "A", KeyS: "S", KeyD: "D", KeyQ: "Q", KeyE: "E" };
function keyLabels() {
  const t = (c) => label[c];
  $("help").textContent = `${t("KeyS")} / ↓ held: reverse · R back to road · L headlights · F look around · Esc pause · M sound` + (gearbox === "manual" ? ` · ${t("KeyE")} or Shift: gear up · ${t("KeyQ")} or Ctrl: gear down` : "");
  $("flykeys").textContent = `Free camera: click to look with the mouse · ${t("KeyW")} ${t("KeyA")} ${t("KeyS")} ${t("KeyD")} or arrows move · ${t("KeyE")} or Space up · C or ${t("KeyQ")} down · Shift faster · F or Esc to return to the car`;
  for (const k of document.querySelectorAll("[data-keys]")) k.innerHTML = `${t("KeyW")} / ↑ accelerate · ${t("KeyS")} / ↓ brake, and <b>hold it when stopped to reverse</b> · ${t("KeyA")} ${t("KeyD")} / ← → steer · Space handbrake<br>R back onto the road · L headlights · F look around · Esc pause · M sound` + (gearbox === "manual" ? ` · ${t("KeyE")} or Shift gear up · ${t("KeyQ")} or Ctrl gear down` : " · a game controller also works");
}
navigator.keyboard?.getLayoutMap?.().then((m) => { for (const c of Object.keys(label)) { const v = m.get(c); if (v) label[c] = v.toUpperCase(); } keyLabels(); }).catch(() => {});
let gearbox = store.get("rdv-gearbox", "auto");
// View: the bumper camera of the film, or behind the car (Mercedes 450 SEL 6.9, src/mercedes.js), as in racing games
let view = store.get("rdv-view", "bumper");
document.querySelectorAll("[data-view]").forEach((b) => { b.classList.toggle("on", b.dataset.view === view); b.addEventListener("click", () => { view = b.dataset.view; store.set("rdv-view", view); document.querySelectorAll("[data-view]").forEach((c) => c.classList.toggle("on", c === b)); b.blur(); }); });
document.querySelectorAll("[data-gb]").forEach((b) => { b.classList.toggle("on", b.dataset.gb === gearbox); b.addEventListener("click", () => { gearbox = b.dataset.gb; store.set("rdv-gearbox", gearbox); document.querySelectorAll("[data-gb]").forEach((c) => c.classList.toggle("on", c === b)); b.blur(); keyLabels(); }); });

// ---------- input ----------
const keys = {};
addEventListener("keydown", (e) => {
  if (e.target && e.target.tagName === "INPUT") return;
  keys[e.code] = true; show("nokeys", false);
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
  if (e.code === "Escape") { if (game.state === "fly") toggleFly(); else if (game.state === "drive" || game.state === "pause") togglePause(); else show("scores", false); }
  if (e.code === "KeyR" && game.state === "drive") resetToRoad();
  if (e.code === "KeyM") { audio.toggleMute(); setMuteIcon(); }
  if (e.code === "KeyF" && (game.state === "drive" || game.state === "fly")) toggleFly();
  if (e.code === "KeyL" && !e.repeat) lights.on = !lights.on;
  if (e.code === "KeyH") $("hud").classList.toggle("bare");
  if (!e.repeat && game.state === "drive" && gearbox === "manual") { // the same keys on QWERTY and AZERTY: the game reads key positions
    if (e.code === "KeyE" || e.code === "ShiftLeft" || e.code === "PageUp") shiftGear(1);
    if (e.code === "KeyQ" || e.code === "ControlLeft" || e.code === "PageDown") shiftGear(-1);
  }
});
addEventListener("keyup", (e) => (keys[e.code] = false));
addEventListener("blur", () => { for (const k in keys) keys[k] = false; });
function readInput() {
  let thr = keys.KeyW || keys.ArrowUp ? 1 : 0, brk = keys.KeyS || keys.ArrowDown ? 1 : 0;
  let steer = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  let hb = keys.Space ? 1 : 0;
  const gp = navigator.getGamepads ? [...navigator.getGamepads()].find((g) => g) : null;
  if (gp) {
    const up = !!gp.buttons[5]?.pressed, dn = !!gp.buttons[4]?.pressed; // shoulder buttons shift in manual
    if (gearbox === "manual" && game.state === "drive") { if (up && !pad.up) shiftGear(1); if (dn && !pad.dn) shiftGear(-1); }
    pad.up = up; pad.dn = dn;
    if (Math.abs(gp.axes[0]) > 0.12) steer = gp.axes[0];
    thr = Math.max(thr, gp.buttons[7]?.value || 0); brk = Math.max(brk, gp.buttons[6]?.value || 0);
    hb = Math.max(hb, gp.buttons[0]?.pressed ? 1 : 0);
  }
  return { thr, brk, steer, hb };
}

const audio = createEngine();
function setMuteIcon() { $("mute").textContent = audio.muted ? "Sound: off" : "Sound: on"; $("mute").classList.toggle("off", audio.muted); }
const GEARS = [62, 98, 138, 182, 235]; // km/h at the redline
const pad = { up: false, dn: false };
// manual gearbox: refuses a downshift that would send the engine past the redline
function shiftGear(d) {
  const g = car.gear + d; if (g < 0 || g > GEARS.length - 1) return;
  if (d < 0 && Math.abs(car.v * 3.6) > GEARS[g] * 1.02) { flash("Too fast for " + ["1st", "2nd", "3rd", "4th", "5th"][g], 0.8); return; }
  car.gear = g; car.shiftT = 0.22; audio.shift();
}
// how well the engine pulls at this share of the redline, in the chosen gear (1 = as well as the automatic)
// Engine torque at this share of the redline (1 = peak), times how much the gear multiplies it: a low gear pulls
// hard but runs out of revs, a high gear is long-legged but weak, and the engine labours at low revs.
const RATIO = GEARS.map((g) => 0.85 * Math.pow(98 / g, 0.6));
function pull(r, gear) {
  if (r >= 0.995) return 0; // on the limiter
  const tq = r < 0.18 ? 0.38 : r < 0.55 ? 0.38 + ((r - 0.18) / 0.37) * 0.62 : r < 0.88 ? 1 : 1 - (r - 0.88) * 1.2;
  return tq * RATIO[gear];
}

// ---------- game state ----------
const ROLL = 30 / 3.6;        // m/s: how fast the car rolls behind the menu and at every start
// on: the clock runs (from the white line in the tunnel). t: its seconds, those lost on the pavement included. endless: driving on after a free drive, without clock or points
const game = { state: "menu", mode: "guided", t: 0, clock: 0, on: false, endless: false, startAt: null };
const car = { x: 0, z: 0, th: 0, ph: 0, v: 0, steer: 0, crashes: 0, reds: 0, top: 0, onRoute: 0, moving: 0, shake: 0, lift: 0, w: 0, still: 0, odo: 0, wheel: 0, slip: 0, brk: 0, cobble: false, echo: null };
let W, P, D, nodes, route, cum, wpIdx, traffic, spot, life, dachshund, hero, skids, smoke, ride, splits, map, flashT = 0;
const points = createPoints({ $, car, game }), boards = createBoards({ $, show, store, fmt, goal: TARGET_SECONDS }), ahead = { route: null, cum: null, i: 0, s: 0 }; // ahead: how far along the route, for the map
window.__rdv = { game, car, R, createEngine, points, startMetres, get splits() { return splits; }, get map() { return map; }, get cum() { return cum; }, get route() { return route; }, get world() { return W; }, get props() { return P; }, get traffic() { return traffic; }, project, unproject, terrain };

document.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => begin(b.dataset.mode)));
// The address may name a place (?start=Stand Tora, or latitude,longitude,heading,name): the button then starts there. For looking at new work.
const asked = new URLSearchParams(location.search).get("start"), wanted = asked && (/^[\d.]+,/.test(asked) ? (([lat, lon, deg, label]) => ({ lat: +lat, lon: +lon, deg: +deg, label }))(asked.split(",")) : asked);
if (asked) { const [b, s] = $("random").children; b.textContent = wanted.label || asked; s.textContent = "start the free drive here"; }
$("random").addEventListener("click", async () => { if (wanted) { await ready; return begin("free", findStart(W, nodes, wanted)); } const at = randomStart(store.get("rdv-last-start", "")); store.set("rdv-last-start", at.label); begin("free", at); });
$("retry").addEventListener("click", () => { show("finish", false); startRun(); });
$("keep").addEventListener("click", () => { show("finish", false); game.endless = true; points.stop(); game.state = "drive"; hud(); });
$("menu").addEventListener("click", toMenu);
$("resume").addEventListener("click", togglePause);
$("pmenu").addEventListener("click", toMenu);
$("prestart").addEventListener("click", () => { show("pause", false); startRun(); });
$("toscores").addEventListener("click", () => show("scores")); $("closescores").addEventListener("click", () => show("scores", false));
$("mute").addEventListener("click", (e) => { audio.toggleMute(); setMuteIcon(); e.currentTarget.blur(); });
if (matchMedia("(any-pointer: coarse)").matches && !matchMedia("(any-pointer: fine)").matches) show("nokeys"); // a touch screen and no mouse: most likely no keyboard either. The first key pressed takes the line away
setMuteIcon(); keyLabels();

// ---------- loading: starts as soon as the page opens ----------
// The sun is drawn as three lights, one for each layer of shadows, and a surface should take only the light of its own layer. Up to
// 23 December 2026 the game drew a few pictures while it was still loading, so these surfaces were prepared before the layers were set up
// and have taken all three ever since: brighter in the sun, and lit from 32 m on where they should be in shade. That is the picture the author
// knows and approved, so it stays until a change is chosen. The address ending ?sun=one shows the right light everywhere.
const SUN_THRICE = new URLSearchParams(location.search).get("sun") === "one" ? [] : "frStone frGlass frRail frBars frSign eggPlain eggSign yard asphalt cobble sidewalk granite gutter grass paint fac0 fac1 fac2 fac3 shop court plaster stone mansard zinc railing fence water bronze gilt pool vdSign lemStone lemSign".split(" ");
let loadError = null;
const ready = (async () => {
  const msg = say, step = async (m) => { msg(m); await breathe(); };
  await bring(window.RDV_FILES); D = await loadMap(msg); alignRohan(D);
  const roads = unpackRoads(D);
  nodes = buildGraph(roads);
  await loadPhotos();
  smoothEdges.on = quality !== "low"; const mats = makeMaterials();
  R.hold = true; // the sky is on screen; from here on nothing is drawn until everything is in place
  W = await buildWorld(scene, D, roads, mats, msg);
  R.blocks = W;
  buildJunctions(D, nodes, W);
  { const [px, pz] = project(PARK.lat, PARK.lon); W.park = [px, pz]; spot = buildSpot(scene, px, pz, (PARK.deg * Math.PI) / 180); window.__rdv.spot = spot; }
  await step("Planting trees and lamps…"); P = buildProps(scene, D, W, quality);
  await step("Opening the shops…");
  await loadLogos();
  const shopMats = buildBusinesses(scene, D);
  life = createLife(scene, W, quality, audio); window.__rdv.life = life; dachshund = createDachshund(scene, W, quality !== "low"); window.__rdv.dachshund = dachshund;
  hero = buildMercedes(); hero.group.visible = false; scene.add(hero.group); window.__rdv.hero = hero;
  ride = createRide(W.liftAt); window.__rdv.ride = ride; window.__rdv.step = (dt, inp) => { physics(dt, inp); collide(); }; // step: for tests
  skids = createSkids(scene, (x, z) => roadY(x, z) + (car.under ? 0 : W.liftAt(x, z))); smoke = createTyreSmoke(scene, (x, z) => roadY(x, z) + (car.under ? 0 : W.liftAt(x, z))); Object.assign(window.__rdv, { skids, lights, smoke, flags });
  R.setupMaterials([...Object.values(mats).filter((m) => m.isMaterial), ...P.mats, ...shopMats, ...life.mats, ...dachshund.mats, ...hero.mats, ...W.dauphineSign], new Set(SUN_THRICE.length ? [...SUN_THRICE.map((k) => mats[k]), ...P.mats.filter((m) => m !== P.carMats.paint && m !== P.carMats.trim)] : []));
  const r = computeRoute(nodes, ROUTE, project);
  route = r.line;
  cum = [0]; for (let i = 1; i < route.length; i++) cum.push(cum[i - 1] + Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]));
  // where along the route each named waypoint sits
  wpIdx = r.snapped.map((n) => { let bi = 0, bd = Infinity; route.forEach((p, i) => { const d = Math.hypot(p[0] - n.x, p[1] - n.z); if (d < bd) { bd = d; bi = i; } }); return bi; });
  for (let i = 1; i < wpIdx.length; i++) wpIdx[i] = Math.max(wpIdx[i], wpIdx[i - 1]);
  traffic = createTraffic(scene, nodes, W, P, 20);
  splits = createSplits({ $, fmt, places: ROUTE, wpIdx, route, cum, goal: TARGET_SECONDS });
  map = createMinimap($("compass"), D, roads, unflat); Object.assign(ahead, { route, cum });
  points.rules = createRules({ route, liftAt: W.liftAt, roads: (x, z, r) => W.roadGrid.query(x, z, r) });
  window.__rdv.starts = STARTS; window.__rdv.start = (where, mode = "free") => { if (game.state !== "menu") toMenu(); return begin(mode, findStart(W, nodes, where)); }; // for tests: a free drive from a named place, a street or { lat, lon, deg }
  D.bld = D.surf = D.roads = null; // no longer needed
  await step("Sending Paris to the graphics card…"); await R.warm(); await handOver(R.renderer, scene, quality); R.hold = false;
  toMenu(); // the car rolls through the tunnel behind the title
  msg("Paris is ready."); audio.prepare();
  document.body.classList.add("ready");
  setTimeout(() => $("still").classList.add("gone"), 700); // the still picture of the tunnel gives way to the tunnel itself, once exposure and shadows have settled
})().catch((e) => { loadError = e; console.error(e.stack || e); $("prep").textContent = "Could not prepare the map: " + e.message; });

// A graphics card that runs out of memory drops the picture for good. Say so, instead of leaving a black screen.
R.renderer.domElement.addEventListener("webglcontextlost", () => {
  loadError = new Error("The graphics card has let go of the picture, most often because it ran out of memory. Close other tabs and programs, reload this page, and choose Medium or Low picture quality.");
  game.state = "lost"; audio.silence(); for (const id of ["view", "still", "title", "scores", "hud", "pause", "finish"]) show(id, false); document.querySelector("#loading .spin").style.display = "none";
  show("loading"); $("loadmsg").textContent = ""; $("loaderr").textContent = loadError.message; show("loaderr"); show("reload");
});
$("reload").addEventListener("click", () => location.reload());

let leaving = 0, waiting = false;
async function begin(mode, at = null) { // at: { x, z, th, label }, or nothing for the tunnel
  if (game.state !== "menu" || waiting) return;
  audio.start(); document.activeElement?.blur(); show("scores", false); // Space, the handbrake, must not press the button again
  if (!document.body.classList.contains("ready")) {
    waiting = true; show("title", false); show("loaderr", false); show("loading"); await ready; waiting = false;
    if (loadError) { $("loadmsg").textContent = ""; $("loaderr").textContent = loadError.message; show("loaderr"); return; }
    show("loading", false); show("title", false); // the end of loading put the title up again
  } else { $("title").classList.add("leaving"); leaving = setTimeout(() => show("title", false), 600); }
  $("still").classList.add("gone"); game.mode = mode; game.startAt = at; startRun(!at);
}
// The title over the car rolling through the tunnel for ever.
function toMenu() {
  clearTimeout(leaving); audio.silence(); for (const id of ["pause", "finish", "hud", "scores"]) show(id, false);
  game.state = "menu"; game.startAt = null; for (const c of traffic.cars) c.mesh.visible = false;
  W.startLine.visible = false; toStart(); $("title").classList.remove("leaving"); show("title");
}
// One frame of it. After each step of the tunnel the car is set back by one, to where everything looks the same (src/peripherique.js).
const roll = { s: 0, steer: false, n: 0 }; // n: pictures drawn
// The road bends where the player takes over: the car goes on following it until he first touches the steering, or to the end of the bend.
function follow(dt, inp) {
  const s = car.under ? startMetres(car.x, car.z) : null; if (inp.steer || inp.hb || s === null || s > APPROACH - 8 || car.v < 1) { roll.steer = car.v < 1 && s !== null && !inp.steer; return; }
  const c = cruise(s), side = (car.x - c.x) * Math.cos(c.th) + (car.z - c.z) * Math.sin(c.th), turn = angDiff(c.th - side * 0.03, car.th) * Math.min(1, dt * 12); car.th += turn; car.ph += turn;
}
function rollOn(dt) {
  roll.n++;
  roll.s += ROLL * dt; if (roll.s >= LOOP + STEP) { // the outside camera, which trails the car, goes back with it
    roll.s -= STEP; stepBack(); const c = Math.cos(setBack.turn), k = Math.sin(setBack.turn);
    for (const [X, Y, Z] of [["x", "y", "z"], ["tx", "ty", "tz"]]) { const x = chase[X] - setBack.x, z = chase[Z] - setBack.z; chase[X] = setBack.x + x * c + z * k; chase[Z] = setBack.z - x * k + z * c; chase[Y] -= setBack.drop; } chase.yaw -= setBack.turn;
  }
  Object.assign(car, cruise(roll.s)); car.ph = car.th; car.odo += ROLL * dt; car.wheel += ROLL * dt; car.wheelR = (car.wheelR || 0) + ROLL * dt; settle();
}

// Height of the road under the car: the street, or a tunnel floor when the car is already down there.
const roadY = (x, z) => (isLow(car.y, x, z) ? tunnelFloor(x, z) : null) ?? terrain(x, z);
function settle() { // after every move; a jump to another place starts afresh, in the tunnel where there is one
  if (Math.hypot(car.x - (car.yx ?? 1e9), car.z - (car.yz ?? 1e9)) > 15) car.y = onTerrace(car.x, car.z) ? 1e3 : 0; // over the underpass of the Tuileries one arrives in the garden
  car.y = roadY(car.x, car.z); car.yx = car.x; car.yz = car.z; car.under = isLow(car.y, car.x, car.z) && tunnelFloor(car.x, car.z) !== null;
}
function toStart() { // a jump, softened by a short dip to black
  const at = game.startAt; if (!at) roll.s = LOOP + 1;
  Object.assign(car, at ? { x: at.x, z: at.z, th: at.th } : cruise(roll.s)); car.ph = car.th; settle(); P.update(car.x, car.z, true); chase.on = false;
  const v = $("veil"); v.className = ""; void v.offsetWidth; v.className = "lift";
  Object.assign(ride, { z: 0, pitch: 0, roll: 0, vz: 0, vp: 0, vr: 0, pave: 0 }); Object.assign(car, { v: ROLL, steer: 0, slip: 0, w: 0, lift: 0, shake: 0, spin: 0, brk: 0, locked: false });
}
// The player takes the wheel of a car that is already rolling. rolling: straight from the menu, without any jump.
function startRun(rolling = false) {
  if (!rolling) toStart();
  Object.assign(car, { v: ROLL, steer: 0, crashes: 0, reds: 0, top: 0, onRoute: 0, moving: 0, prog: 0, arrow: 0, still: 0, shiftT: 0, gear: gearbox === "manual" ? 1 : 0 }); // the automatic pulls away in first, by hand 30 km/h is second gear
  roll.steer = !game.startAt; ride.step(car, 1 / 240, car.under); Object.assign(ride, { z: 0, pitch: 0, roll: 0 }); ride.knock(); // the springs start level, wherever the car was before
  traffic.reset(car);
  for (const j of W.junctions) j.last = -99;
  Object.assign(game, { t: 0, state: "drive", on: !!game.startAt, endless: false }); W.startLine.visible = true; spot.group.visible = game.mode === "guided";
  points.reset(); splits.reset(); $("msg").textContent = ""; hud();
}
function hud() { // what is on screen for this way of driving
  const route = game.mode === "guided"; show("hud"); show("arrowbox", route); show("nextst", route); show("revhint", false); show("clock", !game.endless); show("scorebox", !game.endless);
}
// The clock starts at one white line, just past the endless stretch, so that times compare wherever in it the player took over.
function tick(dt) {
  if (game.on) { game.t += dt; return; }
  const s = car.under ? startMetres(car.x, car.z) : null; if (s === null || s >= LINE) game.on = true;
}

function togglePause() {
  if (game.state === "drive") { game.state = "pause"; show("pause"); audio.silence(); }
  else if (game.state === "pause") { game.state = "drive"; show("pause", false); }
}

function resetToRoad() {
  const s = car.under ? startMetres(car.x, car.z) : null, c = s !== null && s < APPROACH ? cruise(s) : null; // the first stretch of the tunnel is on no map
  let r = c ? { x: c.x, z: c.z, heading: c.th } : W.nearestRoad(car.x, car.z);
  if (!r) return;
  if (car.under) Object.assign(car, { yx: r.x, yz: r.z }); // stays below ground, however far the jump
  else if (onTerrace(r.x, r.z)) r = streetNear(car.x, car.z); // in the garden over the underpass: back to the closer end of its street
  let h = r.heading; if (Math.abs(angDiff(h, car.th)) > Math.PI / 2) h += Math.PI;
  Object.assign(car, { x: r.x, z: r.z, th: h, ph: h, v: 0 });
  flash("Back on the road", 1.2);
}
function flash(text, dur = 1.5, cls = "") { const el = $("msg"); el.textContent = text; el.className = cls; flashT = dur; }

// ---------- free camera, for looking around the map ----------
const fly = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, from: "drive" };
function toggleFly() {
  if (game.state === "fly") { game.state = "drive"; show("flyhelp", false); document.exitPointerLock?.(); return; }
  Object.assign(fly, { x: camera.position.x, y: camera.position.y + 6, z: camera.position.z, yaw: car.th, pitch: -0.05 });
  game.state = "fly"; audio.silence(); show("flyhelp");
}
// for the test script and for checking places: put the free camera at a latitude / longitude
window.__rdv.lookFrom = (lat, lon, height, yawDeg, pitchDeg = 0) => { const [x, z] = project(lat, lon); Object.assign(fly, { x, z, y: terrain(x, z) + height, yaw: (yawDeg * Math.PI) / 180, pitch: (pitchDeg * Math.PI) / 180 }); game.state = "fly"; audio.silence(); show("flyhelp"); show("hud", false); show("title", false); show("still", false); P.update(x, z, true); };
R.renderer.domElement.addEventListener("click", () => { if (game.state === "fly") R.renderer.domElement.requestPointerLock?.(); });
addEventListener("mousemove", (e) => { if (game.state !== "fly" || document.pointerLockElement !== R.renderer.domElement) return; fly.yaw += e.movementX * 0.0022; fly.pitch = Math.max(-1.5, Math.min(1.5, fly.pitch - e.movementY * 0.0022)); });
function updateFly(dt) {
  const sp = (keys.ShiftLeft || keys.ShiftRight ? 160 : 28) * dt, fx = Math.sin(fly.yaw), fz = -Math.cos(fly.yaw);
  const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  if (keys.ArrowLeft) fly.yaw -= dt * 1.4; if (keys.ArrowRight) fly.yaw += dt * 1.4;
  fly.x += (fx * f - fz * s) * sp * Math.cos(fly.pitch); fly.z += (fz * f + fx * s) * sp * Math.cos(fly.pitch);
  const up = keys.KeyE || keys.Space || keys.PageUp, down = keys.KeyQ || keys.KeyC || keys.PageDown || keys.ControlLeft || keys.ControlRight;
  fly.y += Math.sin(fly.pitch) * f * sp + ((up ? 1 : 0) - (down ? 1 : 0)) * sp;
  fly.y = Math.max(terrain(fly.x, fly.z) + 0.5, Math.min(900, fly.y));
  camera.position.set(fly.x, fly.y, fly.z); camera.rotation.set(fly.pitch, -fly.yaw, 0);
  const [lat, lon] = unproject(fly.x, fly.z), r = W.nearestRoad(fly.x, fly.z, 60);
  $("flypos").textContent = `${lat.toFixed(5)}, ${lon.toFixed(5)}${r && r.road.label ? "  ·  " + r.road.label : ""}  ·  ${Math.round(fly.y - terrain(fly.x, fly.z))} m above ground`;
}

// ---------- car physics ----------
const VMAX = 63; // m/s, about 227 km/h
const lockAt = (v) => 0.6 / (1 + Math.abs(v) / 11); // how far the front wheels turn (radians), less at speed
function physics(dt, inp) {
  const kmh = car.v * 3.6;
  car.steer += (inp.steer - car.steer) * Math.min(1, dt * (Math.abs(inp.steer) > Math.abs(car.steer) ? 17 / (1 + Math.abs(car.v) / 45) : 16)); // light and quick, a little calmer at speed
  let a = 0;
  let gp = 1;
  const manual = gearbox === "manual" && !auto.on && car.v >= 0;
  if (manual) {
    const r = kmh / GEARS[car.gear];
    gp = car.shiftT > 0 ? 0 : pull(car.gear === 0 ? Math.max(r, 0.6) : r, car.gear); // power is cut while the clutch is down; in first the clutch slips off the line
    car.shiftT = Math.max(0, (car.shiftT || 0) - dt);
    if (!inp.thr && r > 0.3) a -= 0.3 * (r + 0.4) * (5 - car.gear); // engine braking, stronger in low gears
  }
  const ahead = Math.cos(car.slip || 0); // in a slide the engine pushes along the car, not along its path
  if (inp.thr > 0) a += ahead * (car.v >= 0 ? inp.thr * 4.6 * gp * (manual ? 1 : Math.pow(Math.max(0, 1 - car.v / VMAX), 0.7)) : inp.thr * 9);
  const burn = inp.hb && inp.thr > 0 && car.v > -0.5 ? 1 : 0; car.spin = (car.spin || 0) + (burn - (car.spin || 0)) * Math.min(1, dt * (burn ? 5 : 9)); // handbrake and accelerator together: the rear wheels spin on the spot
  if (inp.brk > 0) a += car.v > 0.5 ? -inp.brk * 9.5 * ride.grip : -inp.brk * 3.5; // braking, then reverse once stopped
  if (car.v < -9) a = Math.max(a, 0);
  a -= Math.sign(car.v) * (0.35 + 0.00045 * car.v * car.v);
  a -= Math.sign(car.v) * 0.9 * ride.pave; // dragging along the pavement
  const fx = Math.sin(car.th), fz = -Math.cos(car.th);
  settle();
  const slope = (roadY(car.x + fx * 3, car.z + fz * 3) - roadY(car.x - fx * 3, car.z - fz * 3)) / 6;
  const long = a, hill = -9.81 * Math.max(-0.3, Math.min(0.3, slope)) * 0.9; a += hill;
  if (inp.hb) a -= Math.sign(car.v) * 3 * ride.grip;
  if (burn && a > 0) a *= 0.25 + 0.75 * Math.min(1, car.v / 4); // from a standstill the car only creeps forward behind its spinning wheels
  if (ride.push && car.v) { const d = Math.sign(car.v), pull = a * d; a -= d * (pull > 0 ? Math.min(ride.push, pull * 0.8) : ride.push); } // a kerb slows the car, but never beats the engine
  let nv = car.v + a * dt;
  if ((car.v > 0 && nv < 0) || (car.v < 0 && nv > 0)) nv = 0; // braking stops the car; holding the brake from a standstill then reverses
  if (!inp.thr && !inp.brk && Math.abs(nv) < 0.3) nv = 0;      // parked: does not creep
  car.acc = nv || car.v ? (nv - car.v) / dt - (nv ? hill : 0) : 0; // what the body feels
  car.v = nv;
  // steering and tyres: src/ride.js
  const rub = ride.corner(car, dt, lockAt(car.v), long, !!inp.hb) * dt; car.v = Math.abs(car.v) > rub ? car.v - Math.sign(car.v) * rub : 0;
  car.brk = inp.brk; car.locked = !!inp.hb && Math.abs(car.v) > 1;
  car.x += Math.sin(car.ph) * car.v * dt;
  car.z += -Math.cos(car.ph) * car.v * dt;
  settle(); ride.step(car, dt, car.under);
  car.top = Math.max(car.top, kmh);
}

let crash = null;
function collide() { // the blows themselves: src/crash.js
  crash ||= createCrash({ car, W, ride, alone: () => auto.on, traffic: () => traffic, solid: (s) => (s.data === "tun" ? car.under : s.data === "top" ? !isLow(car.y, car.x, car.z) : !car.under), // below ground only the tunnel's own walls count
    touched: (s, x, z) => { if (s.mesh) points.touch(s); else car.touch = s.data + " @" + unproject(x, z).map((v) => v.toFixed(5)).join(","); } });
  const { hit, what, scrape } = crash.step(ride.dt);
  if (hit > 6) { audio.hit("crash", hit / 20); car.shake = Math.max(car.shake, Math.min(1, 0.4 + hit / 25)); if (crash.fresh()) { car.crashes++; flash("CRASH", 1.2, "bad"); points.crash(); auto.log.push({ t: +game.t.toFixed(1), what, at: unproject(car.x, car.z).map((v) => +v.toFixed(5)), street: W.nearestRoad(car.x, car.z, 40)?.road.label || "", prog: car.prog }); } }
  else if (hit > 0.5) { car.shake = Math.max(car.shake, hit / 25); audio.hit("scrape", 0.3 + hit / 8); } else if (scrape > 2) audio.hit("scrape", Math.min(0.45, scrape / 50));
}

// ---------- autopilot, for testing: follows the route and records every crash ----------
const auto = { on: false, speed: 17, hold: 7, thr: 0.8, scale: 6, log: [], stuckAt: -1, stuckT: 0 };
window.__rdv.auto = auto;
// The fastest it may go now and still brake in time for the bends of the next 90 metres (auto.hold: sideways m/s² it allows itself; the tyres hold about 12).
function bendSpeed(s) {
  const at = (d) => { let j = Math.max(0, car.prog - 3); while (j < route.length - 2 && cum[j + 1] < d) j++; const t = Math.max(0, Math.min(1, (d - cum[j]) / Math.max(0.01, cum[j + 1] - cum[j]))); return [route[j][0] + (route[j + 1][0] - route[j][0]) * t, route[j][1] + (route[j + 1][1] - route[j][1]) * t]; };
  let v = 99; for (let d = 0; d < 90; d += 6) { const a = at(s + d - 9), b = at(s + d), c = at(s + d + 9), turn = Math.abs(angDiff(Math.atan2(c[0] - b[0], b[1] - c[1]), Math.atan2(b[0] - a[0], a[1] - b[1]))); if (turn > 0.04) v = Math.min(v, Math.sqrt((auto.hold * 13) / turn + 2 * 5 * Math.max(0, d - 5))); }
  return v;
}
function autoStep(dt) {
  const gd = guidance(7, 0.45), target = Math.min(bendSpeed(cum[cum.length - 1] - gd.remaining), auto.speed * Math.max(0.35, 1 - Math.abs(gd.rel) * 1.6));
  const inp = { steer: Math.max(-1, Math.min(1, gd.rel * 2.4)), thr: car.v < target ? auto.thr : 0, brk: car.v > target + 1 ? 0.9 : 0, hb: 0 };
  for (let k = 0; k < 2; k++) { physics(dt / 2, inp); collide(); }
  tick(dt);
  if (car.prog > auto.stuckAt || Math.hypot(car.x - (auto.sx ?? 1e9), car.z - (auto.sz ?? 1e9)) > 25) { auto.stuckAt = car.prog; auto.stuckT = 0; auto.sx = car.x; auto.sz = car.z; car.touch = ""; }
  else if ((auto.stuckT += dt) > 7) { // not getting anywhere: note it and hop a little further along the route
    auto.log.push({ t: +game.t.toFixed(1), what: "STUCK " + (car.touch || "nothing"), at: unproject(car.x, car.z).map((v) => +v.toFixed(5)), street: W.nearestRoad(car.x, car.z, 40)?.road.label || "", prog: car.prog });
    const i = Math.min(route.length - 3, car.prog + 6), p = route[i], q = route[i + 1];
    Object.assign(car, { x: p[0], z: p[1], th: Math.atan2(q[0] - p[0], -(q[1] - p[1])), v: 0, prog: i }); car.ph = car.th; auto.stuckAt = i; auto.stuckT = 0;
  }
  const end = route[route.length - 1]; if (Math.hypot(car.x - end[0], car.z - end[1]) < 20) { auto.on = false; auto.done = true; }
}

// ---------- route guidance ----------
function guidance(look = 30, lookV = 0.6) {
  let bi = car.prog || 0, bd = Infinity, bp = null, bs = Infinity;
  const i0 = Math.max(0, bi - 4), i1 = Math.min(route.length - 1, bi + 50), cur = bi;
  for (let i = i0; i < i1; i++) {
    const a = route[i], b = route[i + 1];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz;
    let t = L > 0 ? ((car.x - a[0]) * dx + (car.z - a[1]) * dz) / L : 0; t = Math.max(0, Math.min(1, t));
    const px = a[0] + t * dx, pz = a[1] + t * dz, d = Math.hypot(car.x - px, car.z - pz);
    const score = d + (i < cur ? 12 : 0);
    if (score < bs) { bs = score; bd = d; bi = i; bp = [px, pz, t]; }
  }
  if (bd > 80) for (let i = 0; i < route.length - 1; i++) { const d = Math.hypot(car.x - route[i][0], car.z - route[i][1]); if (d < bd) { bd = d; bi = i; bp = [route[i][0], route[i][1], 0]; } } // lost: search everywhere
  car.prog = bi;
  const s = cum[bi] + (cum[bi + 1] - cum[bi]) * (bp ? bp[2] : 0);
  let tgt;
  if (bd > 40) tgt = bp;
  else {
    const want = s + look + Math.abs(car.v) * lookV; let j = bi; while (j < route.length - 1 && cum[j + 1] < want) j++;
    const a = route[j], b = route[Math.min(route.length - 1, j + 1)], seg = Math.max(0.01, cum[Math.min(route.length - 1, j + 1)] - cum[j]);
    const t = Math.min(1, Math.max(0, (want - cum[j]) / seg));
    tgt = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }
  const rel = angDiff(Math.atan2(tgt[0] - car.x, -(tgt[1] - car.z)), car.th);
  let next = ROUTE.length - 1; for (let k = 0; k < wpIdx.length; k++) if (wpIdx[k] > bi) { next = k; break; }
  return { off: bd, rel, next, remaining: cum[cum.length - 1] - s };
}

let FAR = quality === "high" ? 1700 : quality === "medium" ? 1300 : 900; // how far the city is drawn
const FAR0 = FAR; window.__rdv.setFar = (v) => { FAR = v || FAR0; };

// ---------- main loop ----------
let last = performance.now(), sigTick = 0, plaqueTick = 0, liftSm = 0, echoTick = 0;
// How close the facades are on either side, for the echo: d the mean distance (m), k 0..1 how enclosed.
function facades() {
  const fx = Math.sin(car.th), fz = -Math.cos(car.th); let L = 40, Rr = 40;
  for (const s of W.colliders.query(car.x, car.z, 30)) {
    if (s.data !== (car.under ? "tun" : "b")) continue;
    const dx = s.bx - s.ax, dz = s.bz - s.az, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((car.x - s.ax) * dx + (car.z - s.az) * dz) / l2));
    const px = s.ax + dx * t - car.x, pz = s.az + dz * t - car.z, d = Math.hypot(px, pz), side = fx * pz - fz * px; // > 0: on the right
    if (Math.abs(px * fx + pz * fz) > d * 0.8) continue; // ahead or behind, not beside
    if (side > 0) Rr = Math.min(Rr, d); else L = Math.min(L, d);
  }
  const k = Math.max(0, Math.min(1, (30 - L) / 24)) * 0.5 + Math.max(0, Math.min(1, (30 - Rr) / 24)) * 0.5;
  return { d: (Math.min(L, 30) + Math.min(Rr, 30)) / 2, k };
}
// Outside view: a camera behind and above the car, as in racing games. Its heading follows the car's direction of travel
// through a spring (a slide shows the car's side), it stays behind when reversing, and it is pulled in front of any wall
// or building between it and the car (narrow streets).
const chase = { x: 0, y: 0, z: 0, yaw: 0, d: 6, on: false };
function segT(px, pz, dx, dz, s) { // where the line p + t d (0..1) crosses segment s, or null
  const ex = s.bx - s.ax, ez = s.bz - s.az, den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) return null;
  const t = ((s.ax - px) * ez - (s.az - pz) * ex) / den, u = ((s.ax - px) * dz - (s.az - pz) * dx) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : null;
}
function chaseCam(dt, sp, carY, jit) {
  const want = car.v < -0.4 ? car.th : Math.abs(car.v) > 1.5 ? car.ph : car.th, dist = 6.1 + sp * 2.2, h = 1.85 + sp * 0.35;
  if (!chase.on) chase.yaw = car.th;
  chase.yaw += angDiff(want, chase.yaw) * Math.min(1, dt * 3.5);
  const bx = -Math.sin(chase.yaw), bz = Math.cos(chase.yaw);
  const stops = car.under ? (s) => s.data === "tun" : (s) => s.data === "b" || s.data === "wall"; // walls and fences of the street above do not reach down here
  let free = dist;
  for (const s of W.colliders.query(car.x + (bx * dist) / 2, car.z + (bz * dist) / 2, dist / 2 + 1)) {
    if (!stops(s)) continue;
    const t = segT(car.x, car.z, bx * dist, bz * dist, s); if (t !== null) free = Math.min(free, t * dist - 0.45 - s.r);
  }
  free = Math.max(1.3, free);
  chase.d = free < chase.d ? free : chase.d + (free - chase.d) * Math.min(1, dt * 2); // in at once, out gently
  const close = Math.max(0, 1 - chase.d / dist), tx = car.x + bx * chase.d, tz = car.z + bz * chase.d;
  const ty = Math.max(roadY(tx, tz) + 0.6, carY + h + close * 1.1);
  if (!chase.on || Math.hypot(tx - chase.x, tz - chase.z) > 40) { chase.x = chase.tx = tx; chase.y = chase.ty = ty; chase.z = chase.tz = tz; chase.on = true; } // first frame, or after a jump
  // The camera trails its target as if on a spring. Worked out exactly for a target that moved steadily during the frame: the usual
  // shortcut lets the distance depend on how long the frame took, and the car then hops to and fro in the picture.
  const e = Math.exp(-dt * 12), g = dt > 0 ? (1 - e) / (12 * dt) : 1, far = Math.hypot(tx - chase.tx, tz - chase.tz) > 40, lag = (at, was, to) => { const v = far ? 0 : to - was; return to - v * g - (was - at) * e; };
  chase.x = lag(chase.x, chase.tx, tx); chase.y = lag(chase.y, chase.ty, ty); chase.z = lag(chase.z, chase.tz, tz); chase.tx = tx; chase.ty = ty; chase.tz = tz;
  { // the smoothed position can lag round a corner of a building: if a wall is in the way, go straight to the safe spot
    const dx = chase.x - car.x, dz = chase.z - car.z, L = Math.hypot(dx, dz);
    for (const s of W.colliders.query(car.x + dx / 2, car.z + dz / 2, L / 2 + 1)) if (stops(s) && segT(car.x, car.z, dx, dz, s) !== null) { chase.x = tx; chase.z = tz; chase.y = Math.max(chase.y, ty); break; }
  }
  camera.position.set(chase.x, chase.y + jit * 0.5, chase.z);
  const fx = Math.sin(car.th), fz = -Math.cos(car.th);
  camera.lookAt(car.x + fx * 2.5, carY + 0.95 + close * 0.2, car.z + fz * 2.5);
}
// Smooth value noise, for the car's movement over the road surface.
const vh = (i) => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };
const vnoise = (t) => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return vh(i) * (1 - u) + vh(i + 1) * u - 0.5; };
function frame(now) {
  requestAnimationFrame(frame);
  if (now - last < R.gap) return; // screens of 120 Hz and more: take every second turn. A steady 60 looks smoother than a rate that jumps between 40 and 120
  const began = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (R.hold) return;
  if (!W || !route) { R.render(dt, 0); return; }
  game.clock += dt;
  if (game.state === "menu") rollOn(dt);
  if (game.state === "drive") {
    const inp = readInput(); tick(dt); if (roll.steer && !auto.on) follow(dt, inp);
    if (auto.on) { for (let k = 0; k < auto.scale && auto.on; k++) autoStep(1 / 60); }
    else for (let k = 0; k < 4; k++) { physics(dt / 4, inp); collide(); }
    traffic.update(dt, car, game.clock);
    // kerbs: a thump when an axle climbs or drops off the pavement (the movement itself: src/ride.js)
    const knock = ride.knock(); if (knock && Math.abs(car.v) > 0.8) { car.shake = Math.max(car.shake, Math.min(0.08, Math.abs(car.v) / 160) * knock); audio.hit("kerb", (0.15 + Math.min(1, Math.abs(car.v) / 20) * 0.85) * knock); }
    car.lift = ride.lift;
    // red lights
    if (game.state === "drive" && car.v > 4) for (const j of W.junctions) {
      if (Math.abs(j.x - car.x) > 30 || Math.abs(j.z - car.z) > 30 || game.t - j.last < 12) continue;
      for (const n of j.nodes) if (Math.hypot(n.x - car.x, n.z - car.z) < 7) {
        j.last = game.t;
        if (W.phaseState(j, j.phaseOf(Math.sin(car.ph), -Math.cos(car.ph)), game.clock) === 2) { car.reds++; flash("FEU ROUGE !", 1, "bad"); points.red(j); }
        break;
      }
    }
    // guidance and finish
    const gd = guidance(); ahead.i = car.prog; ahead.s = cum[cum.length - 1] - gd.remaining;
    if (game.state === "drive") { points.update(dt, traffic.cars, ride.pave); if (game.mode === "guided") splits.update(car, gd, game.t); }
    if (game.state === "drive" && Math.abs(car.v) > 2) { car.moving += dt; if (gd.off < 30) car.onRoute += dt; }
    const sd = Math.hypot(car.x - spot.x, car.z - spot.z), near = sd < 70;
    if (game.mode === "guided") {
      const rel = near ? angDiff(Math.atan2(spot.x - car.x, -(spot.z - car.z)), car.th) : gd.rel;
      car.arrow += angDiff(rel, car.arrow) * Math.min(1, dt * 5);
      $("arrow").style.transform = `rotate(${car.arrow}rad)`;
      $("arrow").classList.toggle("off", !near && gd.off > 40);
      $("nextst").textContent = near ? "Park in the glowing bay, facing the view" : gd.off > 40 ? "Off route: follow the arrow" : "Next: " + ROUTE[gd.next].n + "  ·  " + (gd.remaining / 1000).toFixed(1) + " km";
    }
    // Lelouch's route ends once the car stands still inside the bay, the free drive when its time is up
    if (game.state === "drive" && game.mode === "guided" && game.on && sd < 2.2 && Math.abs(car.v) < 1.2) finish();
    if (game.state === "drive" && game.mode === "free" && !game.endless && game.t >= TARGET_SECONDS) finish();
    const b = W.bounds;
    if (car.x < b.minx - 40 || car.x > b.maxx + 40 || car.z < b.minz - 40 || car.z > b.maxz + 40) resetToRoad();
    // reverse: make it obvious
    car.still = Math.abs(car.v) < 0.4 && !(car.spin > 0.05) && game.state === "drive" ? car.still + dt : 0;
    show("revhint", game.state === "drive" && (car.still > 1.6 || car.v < -0.4));
    $("revhint").textContent = car.v < -0.4 ? (view === "chase" ? "REVERSE" : "REVERSE  ·  rear view") : `Hold ${label.KeyS} or ↓ to reverse`;
    // HUD
    const left = game.mode === "free" ? Math.ceil(Math.max(0, TARGET_SECONDS - game.t) * 10) / 10 : null;
    $("time").textContent = fmt(left ?? game.t); $("time").className = !game.on ? "wait" : (left === null ? game.t > TARGET_SECONDS : left <= 15) ? "late" : "";
    $("target").textContent = !game.on ? "from the white line" : left === null ? "/ 8:39" : "left";
    const kmh = Math.abs(car.v * 3.6);
    $("speed").textContent = Math.round(kmh);
    const thr = game.state === "drive" ? inp.thr : 0;
    const manual = gearbox === "manual" && !auto.on;
    if (!manual) {
      if (kmh < 8) car.gear = 0;
      const r0 = (REDLINE * kmh) / GEARS[car.gear];
      if (r0 > REDLINE * 0.97 && car.gear < 4) { car.gear++; audio.shift(); }
      else if (car.gear > 0 && (REDLINE * kmh) / GEARS[car.gear - 1] < (thr > 0.5 ? REDLINE * 0.88 : REDLINE * 0.6)) { car.gear--; audio.shift(); }
    }
    let rpm = Math.max(IDLE, (REDLINE * kmh) / GEARS[car.gear]);
    if (kmh < 25 && (!manual || car.gear === 0)) rpm = Math.max(rpm, IDLE + thr * REDLINE * 0.38); // clutch slip off the line
    if (car.spin > 0.05 && game.state === "drive") rpm = Math.max(rpm, IDLE + car.spin * (REDLINE * (0.8 + 0.03 * Math.sin(game.clock * 9)) - IDLE)); // the engine races while the wheels spin
    if (rpm > REDLINE) rpm = REDLINE - Math.random() * 250; // limiter
    { // rev counter and shift light
      const rf = Math.min(1, rpm / REDLINE); $("tachfill").style.width = (rf * 100).toFixed(1) + "%";
      $("shiftlight").classList.toggle("on", manual && car.gear < GEARS.length - 1 && rf > 0.9 && (rf > 0.97 || Math.floor(game.clock * 8) % 2 === 0));
      show("shiftlight", manual);
    }
    $("gear").textContent = car.v < -0.4 ? "R" : String(car.gear + 1);
    $("gear").classList.toggle("rev", car.v < -0.4);
    $("stats").textContent = `Crashes ${game.endless ? car.crashes : points.n.crash}  ·  Red lights ${game.endless ? car.reds : points.n.red}`;
    audio.set(game.state === "drive" ? rpm : IDLE, thr);
    car.odo += Math.abs(car.v) * dt; car.wheel += car.v * dt; const spin = game.state === "drive" ? car.spin || 0 : 0; if (spin > 0.05) car.wheelR = (car.wheelR || 0) + (car.v + 17 * spin) * dt; else if (!car.locked) car.wheelR = (car.wheelR || 0) + car.v * dt;
    skids.update(car, car.locked && game.state === "drive", (car.cobble ? 0.6 : 1) * (auto.on ? 0 : 1), spin);
    smoke.update(dt, car, !car.under ? 1 : tunnelLit(car.x, car.z) ? 0.4 : 0.12, view === "chase"); if (spin > 0.4) car.shake = Math.max(car.shake, 0.16 * spin); // the whole car trembles
    if ((echoTick -= dt) <= 0) { echoTick = 0.2; car.cobble = !!W.nearestRoad(car.x, car.z, 30)?.road.cobble; car.echo = facades(); }
    audio.road(car.v, car.slip || 0, game.state === "drive" ? car.brk || 0 : 0, car.cobble, car.echo, car.locked && game.state === "drive", spin);
    if ((plaqueTick -= dt) <= 0) { plaqueTick = 0.4; const r = W.nearestRoad(car.x, car.z, 30); $("plaque").textContent = r && r.road.label ? r.road.label.replace(/^(R|AV|BD|PL|QU|PRV|IMP|SQ|PAS|ALL) /, (m) => ({ "R ": "Rue ", "AV ": "Avenue ", "BD ": "Boulevard ", "PL ": "Place ", "QU ": "Quai ", "PRV ": "Parvis ", "IMP ": "Impasse ", "SQ ": "Square ", "PAS ": "Passage ", "ALL ": "Allée " }[m])) : ""; show("plaque", !!$("plaque").textContent); }
  }
  if (spot) spot.update(game.clock, Math.hypot(camera.position.x - spot.x, camera.position.z - spot.z));
  if ((sigTick -= dt) <= 0) { sigTick = 0.25; P.signalColors(game.clock); }
  if (flashT > 0) { flashT -= dt; if (flashT <= 0) $("msg").textContent = ""; }

  // ---- camera ----
  let sp = 0;
  if (game.state === "fly") updateFly(dt);
  else {
    const rev = car.v < -0.4 && game.state === "drive";
    const fx = Math.sin(car.th), fz = -Math.cos(car.th), side = rev ? -1 : 1;
    const cx = car.x + fx * 2.3 * side, cz = car.z + fz * 2.3 * side;
    settle();
    const hF = roadY(car.x + fx * 2.6, car.z + fz * 2.6), hB = roadY(car.x - fx * 2.6, car.z - fz * 2.6);
    car.shake = Math.max(0, car.shake - dt * 2.2);
    sp = Math.abs(car.v) / VMAX;
    // the car moving over the road: a slow heave on any street, a fast drumming on setts (both follow distance travelled,
    // so they speed up with the car), and a decaying jolt after kerbs and crashes
    const o = car.odo, mv = Math.min(1, Math.abs(car.v) / 8), cob = car.cobble ? 1 : 0;
    const heave = vnoise(o / 3.1) * 0.005 * mv + vnoise(o / 0.9 + 40) * 0.0015 * mv * (1 + cob * 3); // the springs (src/ride.js) do the rest
    const jit = vnoise(o / 2.3 + 80) * 0.0015 * mv + (vnoise(o / 0.14 + 120) * 0.0018 + vnoise(o / 0.37 + 160) * 0.002) * mv * cob
      + (Math.sin(game.clock * 37) * 0.6 + (Math.random() - 0.5)) * 0.03 * car.shake;
    liftSm += (car.lift - liftSm) * Math.min(1, dt * 5); // the outside camera rises gently, so that the car is seen to bounce
    const carY = car.y + liftSm, slopeUp = Math.atan((hF - hB) / 5.2), chaseOn = view === "chase";
    if (hero) {
      hero.group.visible = chaseOn;
      if (chaseOn) hero.update({ x: car.x, z: car.z, th: car.th, stand: ride.stance(car, dt, roadY, W, heave * 0.8 + jit * 0.3, jit * 0.6, jit * 0.4), steer: car.steer, lock: lockAt(car.v), odo: car.wheel, odoRear: car.wheelR || 0, lit: lights.on,
        braking: (car.brk || 0) > 0.1 && car.v > 0.5 && game.state === "drive", reversing: rev });
    }
    lights.update(car.x, car.y + ride.z, car.z, car.th, slopeUp + ride.pitch);
    let fov;
    if (chaseOn) { chaseCam(dt, sp, carY, jit); fov = 58 + sp * 14; }
    else {
      camera.position.set(cx, roadY(cx, cz) + ride.z + ride.pitch * 2.3 * side + 0.62 + heave + jit * 2, cz);
      camera.rotation.set((slopeUp + ride.pitch) * side + jit - sp * 0.008, -car.th + (rev ? Math.PI : 0), ride.roll * side + jit);
      fov = 52 + sp * 13; // vertical field of view in degrees: about what the eye takes in, widening a little with speed
    }
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
  }
  if (map && $("hud").style.display !== "none") { // map and compass: the way the camera looks is up
    const flying = game.state === "fly", hd = flying ? fly.yaw : view === "chase" ? chase.yaw : car.th + (car.v < -0.4 && game.state === "drive" ? Math.PI : 0), deg = ((((hd * 180) / Math.PI) % 360) + 360) % 360;
    map.update(dt, flying ? fly.x : car.x, flying ? fly.z : car.z, hd, flying ? hd : car.th, flying ? 0 : car.v, !flying && !!car.under, game.mode === "guided" ? ahead : null);
    $("heading").textContent = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(deg / 45) % 8] + " " + Math.round(deg) + "°";
  }
  const menu = game.state === "menu"; // deep in the tunnel there is nothing of the city to see: leave it out and keep the machine cool
  if (!menu) P.update(camera.position.x, camera.position.z);
  waterClock.value = (now / 1000) % 3600; W.sails?.(waterClock.value, camera.position.x, camera.position.z, FAR); // the Moulin Rouge turns
  if (!menu) life.update(dt, car, camera.position, game.clock, game.state === "drive"); dachshund.update(dt, car, camera.position);
  const far = menu && roll.n > 40 ? 170 : FAR; W.cull(camera.position.x, camera.position.z, far, Math.min(far, FAR * 0.26)); // the first pictures, still covered, draw the city once: otherwise the first one after the click would come late
  R.dark = car.under && game.state !== "fly" && !tunnelLit(car.x, car.z); // deep blacks in the unlit tunnel, as in the film
  R.render(dt, game.state === "fly" ? 0 : sp);
  R.work += (performance.now() - began - R.work) * 0.05;
}
requestAnimationFrame(frame);

// ---------- finish ----------
function finish() {
  game.state = "done"; audio.silence();
  const guided = game.mode === "guided", t = game.t, d = t - TARGET_SECONDS, n = points.n, pts = points.total();
  $("fwhere").textContent = guided ? "Sacré-Cœur" : game.startAt ? "8 minutes 39 in Paris, from " + game.startAt.label : "8 minutes 39 in Paris";
  $("ftime").innerHTML = guided ? `${fmt(t)}<small> · ${minus(pts)} points</small>` : `${minus(pts)}<small> points</small>`;
  $("fverdict").textContent = !guided ? (n.crash ? "Time is up." : "Time is up, and not a scratch.") : d <= 0 ? `You beat 8:39 by ${(-d).toFixed(1)} s. C'était un rendez-vous.` : `${d.toFixed(1)} s too late. She has gone home.`;
  $("fverdict").className = !guided ? "" : d <= 0 ? "good" : "bad";
  if (guided && Math.abs(angDiff(car.th, spot.th)) < 0.6) $("fverdict").textContent += " Parked facing the view, like Lelouch.";
  const adher = car.moving > 0 ? Math.round((100 * car.onRoute) / car.moving) : 0;
  $("fstats").innerHTML = points.table() + `<div>Top speed ${Math.round(car.top)} km/h${guided ? ` · on Lelouch's route ${adher}% of the time` : ""}</div>`;
  boards.offer(game.mode, { ...(guided ? { t } : {}), pts, crashes: n.crash, reds: n.red, eggs: n.eggs, date: new Date().toISOString().slice(0, 10), ...(game.startAt ? { place: game.startAt.label } : {}), ...(gearbox === "manual" ? { gb: "M" } : {}) },
    view === "chase" ? "Driven from behind the car: not counted on the board." : !guided && pts <= 0 ? "No points for the board this time." : "");
  show("keep", !guided); show("finish"); show("hud", false);
}
