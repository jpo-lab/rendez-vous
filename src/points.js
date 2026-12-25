// Points, counted in both modes, and the seconds and points that a drive on the pavement or against the traffic costs.
// Lelouch's route is ranked by time, with the points beside it; the free drive lasts as long as his film and is ranked by points.
import { BUSINESSES } from "./businesses.js";
import { project } from "./data.js";
import { esc, minus } from "./boards.js";

const RED = 25, CRASH = 50, EGG = 250, WRONG = 25;
const FAST = 130 / 3.6;          // from here each second pays a point, in any gear (24 December 2026: 110 was too easy)
const GAP = 1.5, REL = 30 / 3.6; // near miss: metres of air between the bodies, least speed difference (m/s); the player has to be moving this fast too
const EGG_R = 25;                // metres from the front: in its street, at any speed
const missPay = (rel) => Math.min(100, 50 + 5 * Math.round(Math.max(0, rel * 3.6 - 60) / 10)); // 50 up to a difference of 60 km/h, 100 from 160
// Hidden places: every business whose name begins like this (src/businesses.js), whatever its capitals and signs. One without an entry is left out.
const EGGS = ["bread&roses", "19 Saint Roch", "Stand Tora", "Harry's New York Bar", "École alsacienne"], plain = (s) => s.normalize("NFD").toLowerCase().replace(/[^a-z0-9]/g, "");

// ---------- two cars seen from above ----------
// Each is a box with rounded ends. The gap between the bodies in metres (below 0: they touch), and the way from the other car to the player's.
const HL = 2.53, HW = 0.94, A = { gap: 0, nx: 0, nz: 0 }; let bd = 0; // half the length and width of the Mercedes
function corner(px, pz, ax, az, bx, bz, side) {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L)) : 0, ex = px - ax - dx * t, ez = pz - az - dz * t, d = Math.hypot(ex, ez);
  if (d < bd) { bd = d; A.nx = ex * side; A.nz = ez * side; }
}
export function apart(car, o) { // the result is reused: read it at once
  const a = HL - HW, b = Math.max(0, o.half - o.wide), ax = Math.sin(car.th) * a, az = -Math.cos(car.th) * a, bx = Math.sin(o.th) * b, bz = -Math.cos(o.th) * b;
  const px = car.x + ax, pz = car.z + az, qx = car.x - ax, qz = car.z - az, rx = o.x + bx, rz = o.z + bz, sx = o.x - bx, sz = o.z - bz;
  bd = Infinity; corner(px, pz, rx, rz, sx, sz, 1); corner(qx, qz, rx, rz, sx, sz, 1); corner(rx, rz, px, pz, qx, qz, -1); corner(sx, sz, px, pz, qx, qz, -1);
  const l = bd || 1; A.nx /= l; A.nz /= l; A.gap = bd - HW - o.wide; return A;
}

// ---------- the score ----------
export function createPoints({ $, car, game }) {
  const eggs = EGGS.map((n) => ({ n, found: false, at: BUSINESSES.filter((b) => b.lat && plain(b.name).startsWith(plain(n))).map((b) => project(b.lat, b.lon)) })).filter((e) => e.at.length);
  const n = { red: 0, crash: 0, miss: 0, missPts: 0, eggs: 0, fast: 0, wrong: 0, pave: 0 }, held = [], S = { on: false, n, eggs, rules: null }; // rules: src/rules.js, once the map is there
  let drawn = "", crashed = -9;
  const line = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };
  S.total = () => n.red * RED + n.missPts + n.eggs * EGG + Math.floor(n.fast) - n.crash * CRASH - n.wrong * WRONG;
  S.reset = () => {
    S.on = true; for (const k in n) n[k] = 0; S.rules?.reset(); for (const o of S.cars || []) o.pass = null;
    for (const e of eggs) e.found = false; for (const j of held) j.paid = false; held.length = 0; drawn = ""; crashed = -9;
    $("notes").textContent = ""; line("fast", ""); line("pave", ""); draw();
  };
  S.stop = () => { S.on = false; line("fast", ""); line("pave", ""); };
  function draw() { const t = minus(S.total()); if (t !== drawn) $("score").textContent = drawn = t; }
  function note(pts, text) {
    const d = document.createElement("div"), box = $("notes"); d.textContent = (pts < 0 ? "−" : "+") + Math.abs(pts) + "  " + text; d.className = pts < 0 ? "lost" : pts >= EGG ? "found" : "";
    d.addEventListener("animationend", () => d.remove()); box.prepend(d); while (box.children.length > 4) box.lastChild.remove(); draw();
  }
  const live = () => S.on && game.on; // nothing counts before the clock runs
  // A junction pays again only once the car has left it: no circling at a red light.
  S.red = (j) => { if (!live() || j.paid) return; j.paid = true; held.push(j); n.red++; note(RED, "feu rouge"); };
  S.crash = () => { // blows within the same second are one accident; a crash also takes back the near miss that led to it
    if (!live()) return; for (const o of S.cars || []) if (o.pass?.t) { o.pass.t = 0; o.pass.open = false; }
    if (game.t - crashed < 1) return; crashed = game.t; n.crash++; note(-CRASH, "accident");
  };
  S.touch = (o) => { if (S.on) { const p = (o.pass ||= { open: true, t: 0, rel: 0, gap: 9, paid: -99 }); p.t = 0; p.open = false; } }; // scraped along it: no near miss
  function misses(cars) {
    S.cars = cars;
    for (const o of cars) {
      const p = (o.pass ||= { open: true, t: 0, rel: 0, gap: 9, paid: -99 });
      const d = o.e && o.mesh.visible ? Math.hypot(o.x - car.x, o.z - car.z) : 1e9;
      if (d > 25 && game.t - p.paid > 10) p.open = true; // once for each pass: the two cars have to part first
      if (p.open && d < 9 && o.v > 3 && car.v > REL && !car.under) { // washing trucks creep along at less than 3 m/s and do not count
        const rel = Math.hypot(Math.sin(car.ph) * car.v - Math.sin(o.th) * o.v, Math.cos(car.ph) * car.v - Math.cos(o.th) * o.v), gap = apart(car, o).gap;
        if (rel > REL && gap > 0 && gap < GAP) { p.gap = p.t ? Math.min(p.gap, gap) : gap; p.rel = p.t ? Math.max(p.rel, rel) : rel; p.t = game.t; }
      }
      if (p.t && game.t - p.t > 1) { const pay = missPay(p.rel); p.t = 0; p.open = false; p.paid = game.t; n.miss++; n.missPts += pay; note(pay, "de justesse"); } // paid a moment later: it may still end in a crash
    }
  }
  S.update = (dt, cars, pave) => { // pave: how much of the car stands on a pavement
    if (!live()) return;
    for (let i = held.length - 1; i >= 0; i--) if (Math.hypot(held[i].x - car.x, held[i].z - car.z) > 45) { held[i].paid = false; held.splice(i, 1); }
    for (const e of eggs) if (!e.found) for (const p of e.at) if (Math.hypot(p[0] - car.x, p[1] - car.z) < EGG_R) { e.found = true; n.eggs++; note(EGG, "trouvé : " + e.n); break; }
    misses(cars);
    const fast = car.v > FAST; if (fast) n.fast += dt; line("fast", fast ? "Above 130 km/h  +1 per second" : "");
    const lost = S.rules.pavement(car, pave, dt); n.pave += lost; game.t += lost; line("pave", lost ? "On the pavement: the clock runs twice as fast" : ""); // in both modes: on the route the time grows, in the free drive what is left melts
    if (game.mode === "guided" && S.rules.oneWay(car, dt)) { n.wrong++; note(-WRONG, "sens interdit"); }
    draw();
  };
  // How the points came about, for the finish screen.
  S.table = () => {
    const row = (what, how, p) => `<tr><td>${what}</td><td>${how}</td><td>${minus(p)}</td></tr>`, s = n.pave.toFixed(1);
    return '<table class="count">' + row("Red lights run", `${n.red} × ${RED}`, n.red * RED) + row("Near misses", n.miss, n.missPts) + row("Hidden places", `${n.eggs} of ${eggs.length}`, n.eggs * EGG) + row("Above 130 km/h", `${Math.floor(n.fast)} s`, Math.floor(n.fast))
      + (game.mode === "guided" ? row("Wrong way", `${n.wrong} × ${WRONG}`, -n.wrong * WRONG) : "") + row("Crashes", `${n.crash} × ${CRASH}`, -n.crash * CRASH) + "</table>"
      + `<div>${n.pave < 0.05 ? "Not a moment on the pavement." : game.mode === "guided" ? `Pavement: ${s} s added to the time.` : `Pavement: ${s} s taken from the clock.`}</div>` + (n.eggs ? `<div>Found: ${eggs.filter((e) => e.found).map((e) => esc(e.n)).join(", ")}</div>` : "");
  };
  return S;
}
