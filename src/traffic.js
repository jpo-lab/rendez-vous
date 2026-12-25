// Traffic lights (junction timing) and the few cars on the road at 5 a.m.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { terrain } from "./data.js";
import { hash } from "./world.js";
import { carMesh, buildModel, WASHER } from "./cars.js";
import { body, walls, meet } from "./crash.js";

const CYCLE = 54;

// Groups the surveyed signal poles into junctions on the street graph.
export function buildJunctions(D, nodes, W) {
  const cell = 60, grid = new Map();
  for (const n of nodes.values()) {
    n.deg = new Set(n.e.map((e) => e.to)).size;
    if (n.deg < 3) continue; // only real junctions; mid-block crossings are ignored
    const k = Math.floor(n.x / cell) * 4096 + Math.floor(n.z / cell); let l = grid.get(k); if (!l) grid.set(k, (l = [])); l.push(n);
  }
  const near = (x, z, R) => { const out = []; for (let i = Math.floor((x - R) / cell); i <= Math.floor((x + R) / cell); i++) for (let j = Math.floor((z - R) / cell); j <= Math.floor((z + R) / cell); j++) for (const n of grid.get(i * 4096 + j) || []) { const d = Math.hypot(n.x - x, n.z - z); if (d < R) out.push([d, n]); } return out.sort((a, b) => a[0] - b[0]); };
  const dirOf = (n, e) => { // direction of a street leaving node n, looked at a few metres out
    let cur = e, from = n, len = 0; while (len < 12 && cur.to.deg === 2) { len += cur.len; const nx = cur.to.e.find((q) => q.to !== from && q.road === cur.road); if (!nx) break; from = cur.to; cur = nx; }
    const dx = cur.to.x - n.x, dz = cur.to.z - n.z, l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l];
  };
  W.junctions = [];
  D.signals.forEach((s, si) => {
    const poles = []; let cx = 0, cz = 0;
    for (let i = 0; i < s.p.length; i += 2) { const x = s.p[i] / 100, z = s.p[i + 1] / 100; poles.push({ x, z }); cx += x; cz += z; }
    cx /= poles.length; cz /= poles.length;
    const cands = near(cx, cz, 45); if (!cands.length) return;
    const main = cands[0][1];
    // main axis: the widest street through the junction
    let best = null; for (const e of main.e) if (!best || e.road.w > best.road.w) best = e;
    const ax = dirOf(main, best);
    const j = { id: si, x: main.x, z: main.z, axis: ax, offset: hash(si * 13 + 5) * CYCLE, poles, last: -99 };
    j.phaseOf = (dx, dz) => (Math.abs(dx * ax[0] + dz * ax[1]) > 0.62 ? 0 : 1);
    // every junction node within reach of one of the poles obeys this signal
    const seen = new Set([main]); main.sig = j;
    for (const p of poles) for (const [, n] of near(p.x, p.z, 22)) if (!seen.has(n) && !n.sig) { seen.add(n); n.sig = j; }
    j.nodes = [...seen];
    // each pole controls the approach it stands beside, and faces the cars coming along it
    for (const p of poles) {
      let bd = Infinity, dir = ax;
      for (const n of j.nodes) for (const e of n.e) {
        const d = dirOf(n, e), t = (p.x - n.x) * d[0] + (p.z - n.z) * d[1]; if (t < -2) continue;
        const perp = Math.abs((p.x - n.x) * d[1] - (p.z - n.z) * d[0]) + Math.max(0, t - 40) * 0.5;
        if (perp < bd) { bd = perp; dir = d; }
      }
      p.j = j; p.phase = j.phaseOf(dir[0], dir[1]); p.th = Math.atan2(dir[0], -dir[1]); // faces outwards along that street
    }
    W.junctions.push(j);
  });
  // 0 green, 1 amber, 2 red
  W.phaseState = (j, phase, clock) => { const t = (clock + j.offset + (phase ? CYCLE / 2 : 0)) % CYCLE; return t < 22 ? 0 : t < 25 ? 1 : 2; };
}

export function createTraffic(scene, nodes, W, P, count = 20) {
  const carNodes = [...nodes.values()].filter((n) => n.e.some((e) => !e.road.ped && e.fwd && e.road.lvl === 0 && e.road.w >= 5));
  const cars = [], weigh = (m) => 112 * m.L * m.W * (m.spec?.van ? 1.82 : 1.46); // kg: a Clio comes to 1,190, a Kangoo to 1,680
  for (let i = 0; i < count; i++) {
    const mi = [0, 1, 2, 4, 5, 6, 1, 0, 7, 3][i % 10], model = P.models[mi];
    const mesh = carMesh(model, model.cols[(i * 7) % model.cols.length], P.carMats);
    mesh.visible = false; scene.add(mesh);
    cars.push(body({ mesh, model, x: 1e9, z: 1e9, th: 0, v: 0, e: null, half: model.L / 2, wide: model.W / 2, m: weigh(model) }));
  }
  // two street-washing trucks creeping along the right-hand kerb, amber light flashing, spraying the gutter
  const wm = buildModel(WASHER), beaconMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.6, 0.2) });
  const sprayMat = new THREE.MeshBasicMaterial({ color: 0xdfe8ee, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide });
  for (let i = 0; i < 2; i++) {
    const mesh = carMesh(wm, WASHER.cols[0], P.carMats);
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.14, 10), beaconMat); beacon.position.set(0, 2.53, -wm.L / 2 + 0.9); mesh.add(beacon);
    const spray = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.7), sprayMat); spray.position.set(0.95, 0.25, -wm.L / 2 - 0.45); spray.rotation.set(-1.25, 0.5, 0); mesh.add(spray);
    mesh.visible = false; scene.add(mesh);
    cars.push(body({ mesh, model: wm, x: 1e9, z: 1e9, th: 0, v: 0, e: null, half: wm.L / 2, wide: wm.W / 2, m: 3500, washer: true, beacon, spray }));
  }
  const usable = (e) => e.road.lvl >= 0 && e.fwd && !e.road.ped && e.road.w >= 5;

  // ---- cars that were hit (src/crash.js) ----
  // They slide, spin and roll to a stop, flash their hazard lights, wait a moment and drive on; if they stand askew or on a pavement, they stay until nobody looks.
  const strays = [], hazard = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 1.35, 0.1) }), MOST = 10; // strays: parked cars knocked out of their places
  const still = (s) => s.data !== "tun" && s.data !== "top", seen = [];
  function lampsOf(o) { // four amber lamps on the corners, made when first needed
    if (o.hazard || !o.model.F) return; const { F, spec, L } = o.model, g = [], x = o.wide - 0.15, deep = (at) => { let d = 0.02; while (d < 0.6 && F.hw(at(d)) < x) d += 0.01; return d; };
    const yf = spec.body.face.lamp.eyes[0][1], lens = spec.body.back.lamp.lens, yb = lens.reduce((a, q) => a + q[1], 0) / lens.length, zf = -L / 2 + deep((d) => d), zb = L / 2 - deep((d) => L - d) - 0.07; // the tail leans forward above the bumper
    for (const sd of [-1, 1]) for (const [y, z] of [[yf, zf], [yb, zb]]) { const q = new THREE.SphereGeometry(0.05, 8, 6); q.scale(1.1, 0.7, 0.6); q.translate(sd * x, y, z); g.push(q); }
    o.hazard = new THREE.Mesh(mergeGeometries(g), hazard); o.hazard.visible = false; o.mesh.add(o.hazard);
  }
  function loosen(o) { // from now on a blow decides where it goes
    if (!o.loose) { o.loose = { rest: 0, t: 0, y: null, p: 0, r: 0, tip: 0, vt: 0, dip: 0, vd: 0 }; o.v = 0; o.safe = null; lampsOf(o); o.mesh.rotation.order = "YXZ"; }
    const l = o.loose, dx = o.ux - (l.ux || 0), dz = o.uz - (l.uz || 0), c = Math.cos(o.th), s = Math.sin(o.th); l.vt = clamp(l.vt - (dx * c + dz * s) * 0.05, 0.5); l.vd = clamp(l.vd + (dx * s - dz * c) * 0.03, 0.3); l.ux = o.ux; l.uz = o.uz; l.rest = 0; // it rocks on its springs
  }
  function wake(seg) { // a parked car is hit: it leaves the row and becomes a body of its own
    if (!P.parked) return null; if (strays.length >= MOST) { const k = strays.findIndex((o) => o.loose.rest > 1 && o.far > 60); if (k < 0) return null; home(k); }
    const q = P.parked.at(seg.car), mesh = carMesh(q.model, q.color, P.carMats); for (const m of mesh.children) if (m.material === P.carMats.led || m.material === P.carMats.tail) m.visible = false; // nobody in it: no lights
    const o = body({ mesh, model: q.model, x: q.x, z: q.z, th: q.th, v: 0, e: null, half: q.model.L / 2, wide: q.model.W / 2, m: weigh(q.model), seg, far: 0 }); scene.add(mesh); loosen(o); strays.push(o); seg.off = true; P.parked.put(seg.car, false); lie(o, 1); return o;
  }
  function home(k) { // back to its parking space, out of sight
    const o = strays.splice(k, 1)[0]; scene.remove(o.mesh); o.mesh.traverse((m) => { if (m.isInstancedMesh) m.dispose(); else if (m.isMesh && m.material !== P.carMats.ground.mat) m.geometry.dispose(); }); o.seg.off = false; P.parked.put(o.seg.car, true);
  }
  function near(x, z) { seen.length = 0; for (const l of [cars, strays]) for (const o of l) if (o.mesh.visible && (o.e || o.loose) && Math.abs(o.x - x) < 9 && Math.abs(o.z - z) < 9) seen.push(o); return seen; }
  const clamp = (v, m) => Math.max(-m, Math.min(m, v)), level = (x, z) => terrain(x, z) + W.liftAt(x, z);
  function lie(o, k) { // stands on the ground under its wheels, pavement or street
    const l = o.loose, c = Math.cos(o.th), s = Math.sin(o.th), a = o.half * 0.6, r = o.wide * 0.8, h = [[a, -r], [a, r], [-a, -r], [-a, r]].map(([f, q]) => level(o.x + s * f + c * q, o.z - c * f + s * q)), y = (h[0] + h[1] + h[2] + h[3]) / 4;
    if (l.y === null) k = 1; l.y = (l.y ?? 0) + (y - (l.y ?? 0)) * k; l.p += (Math.atan((h[0] + h[1] - h[2] - h[3]) / 4 / a) - l.p) * k; l.r += (Math.atan((h[1] + h[3] - h[0] - h[2]) / 4 / r) - l.r) * k;
    o.mesh.position.set(o.x, l.y + 0.8 * o.wide * Math.abs(l.tip) + 0.6 * o.half * Math.abs(l.dip), o.z); o.mesh.rotation.set(l.p + l.dip, -o.th, l.r + l.tip); // as it rocks, its low side stays on the road
  }
  function slide(o, dt) {
    const l = o.loose, n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const s = Math.sin(o.th), c = Math.cos(o.th), f = o.ux * s - o.uz * c, r = o.ux * c + o.uz * s, less = (v, a) => Math.sign(v) * Math.max(0, Math.abs(v) - a * h), F = less(f, o.seg ? 6 : 3.5), R = less(r, 7.5); // brakes, and tyres scrubbing sideways
      o.ux = F * s + R * c; o.uz = -F * c + R * s; o.w = clamp(less(o.w, 4) * Math.exp(-h * 1.2), 6); o.x += o.ux * h; o.z += o.uz * h; o.th += o.w * h;
      if (Math.abs(F) + Math.abs(R) > 0.02 || o.w) { walls(o, W, still, (q, vn) => { if (vn < 1.5) return false; const p = wake(q); return !!p; });
        for (const q of near(o.x, o.z).slice()) if (q !== o) { if (!q.loose) { q.ux = Math.sin(q.th) * q.v; q.uz = -Math.cos(q.th) * q.v; q.w = 0; } if (meet(o, q)) loosen(q); } }
      l.vt += (-l.tip * 190 - l.vt * 5) * h; l.tip = clamp(l.tip + l.vt * h, 0.07); l.vd += (-l.dip * 170 - l.vd * 5) * h; l.dip = clamp(l.dip + l.vd * h, 0.035);
    }
    l.ux = o.ux; l.uz = o.uz; l.t += dt; l.rest = Math.hypot(o.ux, o.uz) < 0.15 && Math.abs(o.w) < 0.05 ? l.rest + dt : 0; lie(o, Math.min(1, dt * 14));
  }
  function driveOn(o) { // is it close enough to its lane, and more or less facing along it?
    const a = o.a, b = o.e?.to; if (!b || !a) return false; const L = o.e.len || 1, dx = (b.x - a.x) / L, dz = (b.z - a.z) / L, s = (o.x - a.x) * dx + (o.z - a.z) * dz, off = Math.abs((o.x - a.x) * dz - (o.z - a.z) * dx);
    if (s < 0 || s > L || off > o.e.road.w / 2 + 1 || Math.sin(o.th) * dx - Math.cos(o.th) * dz < 0.6 || W.liftAt(o.x, o.z)) return false;
    o.s = s; o.v = 0; o.ease = 0; o.loose = null; if (o.hazard) o.hazard.visible = false; return true;
  }
  function wreck(o, dt, car, clock) { // everything about a car that was hit, once for each picture
    slide(o, dt); const l = o.loose, dx = o.x - car.x, dz = o.z - car.z, d = Math.hypot(dx, dz), hid = d > 150 || (d > 40 && dx * Math.sin(car.th) - dz * Math.cos(car.th) < -25); o.far = hid ? d : 0;
    if (o.hazard) o.hazard.visible = l.t > 0.4 && (!o.seg || l.t < 12) && clock % 0.8 < 0.42;
    if (l.rest < 5) return; if (!o.seg && d > 7 && driveOn(o)) return; return hid && l.rest > 8;
  }

  function respawn(o, px, pz) {
    if (o.hazard) o.hazard.visible = false; o.loose = null; o.ease = undefined; o.safe = null;
    for (let k = 0; k < 40; k++) {
      const n = carNodes[Math.floor(Math.random() * carNodes.length)], d = Math.hypot(n.x - px, n.z - pz);
      if (o.washer ? d < 80 || d > 350 : d < 160 || d > 600) continue;
      const opts = n.e.filter(usable); if (!opts.length) continue;
      Object.assign(o, { a: n, e: opts[Math.floor(Math.random() * opts.length)], s: 0, v: o.washer ? 2.5 : 8, vt: o.washer ? 2.4 + Math.random() * 0.6 : 9 + Math.random() * 6 });
      place(o); return;
    }
    o.e = null; o.mesh.visible = false; o.x = o.z = 1e9;
  }
  function place(o) {
    const a = o.a, b = o.e.to, L = o.e.len || 1, t = Math.min(1, o.s / L), dx = (b.x - a.x) / L, dz = (b.z - a.z) / L;
    const lane = o.washer ? Math.max(0, o.e.road.w / 2 - 1.35) : o.e.road.oneway ? Math.min(1.6, o.e.road.w / 4 - 0.6) * (o.side || 0) : Math.min(2.2, o.e.road.w / 4); // keep right on two-way streets; washers hug the kerb
    const tx = a.x + (b.x - a.x) * t - dz * lane, tz = a.z + (b.z - a.z) * t + dx * lane, tth = Math.atan2(dx, -dz);
    if (o.x > 1e8) { o.x = tx; o.z = tz; o.th = tth; }
    // ease towards the lane position so that corners are not instant
    const k = o.ease ?? 0.25; o.x += (tx - o.x) * k; o.z += (tz - o.z) * k; // slowly at first for one that is coming back from an accident
    let d = tth - o.th; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; o.th += d * 0.8 * k;
    const s = Math.sin(o.th) * 1.3, c = Math.cos(o.th) * 1.3, yf = terrain(o.x + s, o.z - c), yb = terrain(o.x - s, o.z + c), y = terrain(o.x, o.z), up = Math.abs(yf - yb) < 1 ? Math.atan((yf - yb) / 2.6) : 0; // along the slope of the street
    o.mesh.rotation.order = "YXZ"; o.mesh.position.set(o.x, up ? (yf + yb) / 2 : y, o.z); o.mesh.rotation.set(up, -o.th, 0); o.mesh.visible = true;
  }
  function update(dt, car, clock) {
    for (let k = strays.length - 1; k >= 0; k--) if (wreck(strays[k], dt, car, clock)) home(k);
    for (const o of cars) {
      if (o.loose && o.e) { if (wreck(o, dt, car, clock)) { o.x = 1e9; respawn(o, car.x, car.z); } continue; }
      if (o.ease !== undefined) { o.ease = Math.max(0, o.ease + dt * 0.05); if (o.ease >= 0.25) o.ease = undefined; }
      if (o.washer) { o.beacon.visible = Math.floor(clock * 2.6 + (o === cars[cars.length - 1] ? 0.5 : 0)) % 2 === 0; o.spray.material.opacity = 0.25 + Math.random() * 0.12; }
      if (!o.e || Math.hypot(o.x - car.x, o.z - car.z) > 700) { o.x = 1e9; respawn(o, car.x, car.z); continue; }
      let vt = o.vt; const b = o.e.to, rem = o.e.len - o.s;
      if (b.sig && rem < 28) { const L = o.e.len || 1, st = W.phaseState(b.sig, b.sig.phaseOf((b.x - o.a.x) / L, (b.z - o.a.z) / L), clock); if (st > 0) vt = Math.max(0, (rem - 7) * 0.8); }
      if (b.deg > 2 && rem < 14) vt = Math.min(vt, 6); // slow for junctions
      const fx = Math.sin(o.th), fz = -Math.cos(o.th), px = car.x - o.x, pz = car.z - o.z, ahead = px * fx + pz * fz, side = Math.abs(px * fz - pz * fx);
      if (ahead > 0 && ahead < 18 && side < 2.6) vt = 0; // brake for the player
      for (const q of strays) { const qx = q.x - o.x, qz = q.z - o.z, ah = qx * fx + qz * fz; if (ah > 0 && ah < 12 && Math.abs(qx * fz - qz * fx) < 1.8) vt = 0; }
      for (const q of cars) { if (q === o || !q.e) continue; const qx = q.x - o.x, qz = q.z - o.z, ah = qx * fx + qz * fz; if (ah > 0 && ah < 12 && Math.abs(qx * fz - qz * fx) < 2.2) vt = Math.min(vt, Math.max(0, q.v - 1)); }
      o.v += Math.max(-9 * dt, Math.min(2.6 * dt, vt - o.v));
      o.s += Math.max(0, o.v) * dt;
      while (o.e && o.s >= o.e.len) {
        o.s -= o.e.len; const prev = o.a; o.a = o.e.to;
        const opts = o.a.e.filter((e) => usable(e) && e.to !== prev);
        if (!opts.length) { o.e = null; o.mesh.visible = false; o.x = o.z = 1e9; break; }
        // mostly straight on
        const pdx = o.a.x - prev.x, pdz = o.a.z - prev.z; let best = opts[0], bs = -2;
        for (const e of opts) { const s = ((e.to.x - o.a.x) * pdx + (e.to.z - o.a.z) * pdz) / ((e.len || 1) * (Math.hypot(pdx, pdz) || 1)) + Math.random() * 0.7; if (s > bs) { bs = s; best = e; } }
        o.e = best;
      }
      if (o.e) place(o);
    }
  }
  return { cars, strays, near, loosen, wake, update, reset: (car) => { while (strays.length) home(0); cars.forEach((o) => { o.x = 1e9; respawn(o, car.x, car.z); }); } };
}
