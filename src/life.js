// The city waking up at dawn: water running in some gutters, street sweepers working them, early walkers, runners, couples and
// dogs on the pavements, people standing in talk, cyclists, pigeons that take off as the car comes and others wheeling over the
// roofs, dry leaves in the wind. Everything near the camera only, drawn as instances; the bodies are in src/people.js.
// People always get out of the way: they jump clear when the car's path is about to reach them, and are never
// obstacles (2026-12-01).
import * as THREE from "three";
import { terrain } from "./data.js";
import { hash } from "./world.js";
import { createPeople, look, dogLook, bikeLook, cadence } from "./people.js";
import { WIND } from "./flags.js";
import { createBarman } from "./barman.js";

const rnd = Math.random, pick = (a) => a[Math.floor(rnd() * a.length)];
const GREEN = 0x2f6b3a, FLUO = 0xb8d43a; // [Unverified] Paris street cleaners' green work clothes with light-green bands
const PIGEON = [0xa3a9b3, 0x939aa4, 0x868c96, 0xb3b6bc, 0x7a7f88, 0xcfcac2, 0x958779];

// a wet gutter: whole stretches of street, about a quarter of them
const wetAt = (x, z) => hash(Math.floor(x / 70) * 7919 + Math.floor(z / 70) * 104729 + 13) < 0.27;

function rippleNormals() { // a small tiling normal map of water running along the gutter (x = along)
  const W = 128, H = 32, c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d"), im = g.createImageData(W, H), h = (x, y) => Math.sin((x / W) * Math.PI * 8 + Math.sin((y / H) * Math.PI * 2) * 1.5) * 0.6 + Math.sin((x / W) * Math.PI * 22 + (y / H) * Math.PI * 4) * 0.3;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = h(x + 1, y) - h(x - 1, y), dy = h(x, y + 1) - h(x, y - 1), n = Math.hypot(dx, dy, 1), i = (y * W + x) * 4;
    im.data[i] = (-dx / n * 0.5 + 0.5) * 255; im.data[i + 1] = (-dy / n * 0.5 + 0.5) * 255; im.data[i + 2] = (1 / n * 0.5 + 0.5) * 255; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

function im(geo, mat, n, cast) {
  const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = true;
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, new THREE.Color()); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
  return m;
}
const pivotTop = (geo, h) => geo.translate(0, -h / 2, 0); // limbs hang from their top end

export function createLife(scene, W, quality, audio) {
  const mats = [], hi = quality === "high", low = quality === "low";
  const NP = low ? 18 : hi ? 46 : 34, NF = low ? 2 : hi ? 6 : 4, NB = 11, NR = low ? 1 : hi ? 5 : 3, NSKY = low ? 1 : 2, NS = 13, NL = low ? 0 : hi ? 90 : 50; // people, pigeon flocks, birds per flock, cyclists, flocks in the air and their birds, leaves
  const body = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
  const bird = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, side: THREE.DoubleSide });
  mats.push(body, bird);

  // ---------- people; tools of the sweepers, bread ----------
  const crowd = createPeople(scene, body, NP + Math.ceil(NP / 4) + NR, hi);
  const barman = W.barman && createBarman(scene, W.barman, mats); // the smoker at the door of Harry's New York Bar
  const P = {
    stick: im(pivotTop(new THREE.CylinderGeometry(0.016, 0.016, 1.45, 5), 1.45), body, 8, false), brush: im(new THREE.BoxGeometry(0.42, 0.08, 0.14), body, 8, false),
    bread: im(new THREE.CylinderGeometry(0.03, 0.03, 0.62, 6), body, NP, false), band: im(new THREE.CylinderGeometry(0.19, 0.19, 0.07, 10).scale(1, 1, 0.7), body, 8, false),
  };
  for (const m of Object.values(P)) scene.add(m);
  // ---------- dry leaves and scraps of paper ----------
  const leafG = new THREE.PlaneGeometry(0.075, 0.055, 2, 1); leafG.rotateX(-Math.PI / 2); { const q = leafG.attributes.position; for (let i = 0; i < q.count; i++) if (Math.abs(q.getX(i)) > 0.01) q.setY(i, 0.016); leafG.computeVertexNormals(); }
  const leafM = im(leafG, bird, Math.max(1, NL), false), leaves = Array.from({ length: NL }, () => ({ on: false })); scene.add(leafM);

  // ---------- pigeons ----------
  const bodyG = new THREE.SphereGeometry(0.075, 8, 6); bodyG.scale(0.95, 0.85, 1.7);
  const headG = new THREE.SphereGeometry(0.04, 6, 5); headG.translate(0, 0.07, -0.12);
  const wingG = new THREE.PlaneGeometry(0.24, 0.11); wingG.rotateX(-Math.PI / 2); wingG.translate(0.12, 0, 0.01);
  const ALLB = NF * NB + NSKY * NS, B = { body: im(bodyG, bird, ALLB, hi), head: im(headG, bird, ALLB, false), wing: im(wingG, bird, ALLB * 2, false) };
  for (const m of Object.values(B)) scene.add(m);

  // ---------- water in the gutters ----------
  const nrm = rippleNormals(); nrm.repeat.set(1 / 2.5, 1);
  const water = new THREE.MeshStandardMaterial({ color: 0x223035, roughness: 0.06, metalness: 0, envMapIntensity: 1.8, normalMap: nrm, normalScale: new THREE.Vector2(0.22, 0.22),
    transparent: true, opacity: 0.78, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  mats.push(water);
  const wMesh = new THREE.Mesh(new THREE.BufferGeometry(), water); wMesh.frustumCulled = false; wMesh.receiveShadow = true; scene.add(wMesh);
  let wx = 1e9, wz = 1e9;
  function buildWater(x, z) {
    const pos = [], uv = [], idx = [];
    for (const s of W.kerbs.query(x, z, 180)) {
      const mx = (s.ax + s.bx) / 2, mz = (s.az + s.bz) / 2; if (!wetAt(mx, mz) || (mx - x) ** 2 + (mz - z) ** 2 > 180 * 180) continue;
      const { nx, nz, len } = s.data, ha = terrain(s.ax, s.az), hb = terrain(s.bx, s.bz), down = ha >= hb ? 1 : -1; // the texture runs downhill
      const ua = down > 0 ? 0 : len, ub = down > 0 ? len : 0, i = pos.length / 3, o0 = 0.03, o1 = 0.3;
      pos.push(s.ax + nx * o0, ha + 0.017, s.az + nz * o0, s.bx + nx * o0, hb + 0.017, s.bz + nz * o0, s.bx + nx * o1, hb + 0.017, s.bz + nz * o1, s.ax + nx * o1, ha + 0.017, s.az + nz * o1);
      uv.push(ua, 0, ub, 0, ub, 1, ua, 1);
      idx.push(i, i + 2, i + 1, i, i + 3, i + 2);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    g.computeVertexNormals(); for (let i = 0; i < pos.length / 3; i++) g.attributes.normal.setXYZ(i, 0, 1, 0); // flat
    wMesh.geometry.dispose(); wMesh.geometry = g; wx = x; wz = z;
  }

  // ---------- spawning on the pavements ----------
  let cand = [], candAt = [1e9, 1e9];
  function candidates(x, z) { if (Math.hypot(x - candAt[0], z - candAt[1]) > 25) { cand = [...W.kerbs.query(x, z, 170)]; candAt = [x, z]; } return cand; }
  // a point `off` metres in from the kerb (negative: out in the gutter), t metres along segment s
  const spot = (s, t, off) => { const L = s.data.len, f = Math.max(0, Math.min(1, t / L)); return [s.ax + (s.bx - s.ax) * f - s.data.nx * off, s.az + (s.bz - s.az) * f - s.data.nz * off]; };
  function findSpot(x, z, rMin, rMax, wantWet) {
    const c = candidates(x, z);
    for (let k = 0; k < 60 && c.length; k++) {
      const s = pick(c), mx = (s.ax + s.bx) / 2, mz = (s.az + s.bz) / 2, d = Math.hypot(mx - x, mz - z);
      if (d < rMin || d > rMax || (wantWet && !wetAt(mx, mz))) continue;
      return s;
    }
    return null;
  }

  // the kerb piece that carries on from `s` at its end (fwd) or its start
  function nextKerb(s, fwd) {
    const ex = fwd ? s.bx : s.ax, ez = fwd ? s.bz : s.az;
    for (const q of W.kerbs.query(ex, ez, 0.5)) if (q !== s && (fwd ? Math.hypot(q.ax - ex, q.az - ez) : Math.hypot(q.bx - ex, q.bz - ez)) < 0.3) return q;
    return null;
  }
  const wetSeg = (q) => wetAt((q.ax + q.bx) / 2, (q.az + q.bz) / 2);
  // A walking line along the pavement `off` metres in from the kerb, following the kerb up to `reach` metres each way
  // from piece s (only through wet gutters for a sweeper). Returns points and cumulative lengths.
  function walkPath(s, off, reach, wetOnly) {
    const segs = [s];
    for (let q = s, L = 0, k = 0; k < 60 && L < reach; k++) { q = nextKerb(q, true); if (!q || segs.includes(q) || (wetOnly && !wetSeg(q))) break; segs.push(q); L += q.data.len; }
    for (let q = s, L = 0, k = 0; k < 60 && L < reach; k++) { q = nextKerb(q, false); if (!q || segs.includes(q) || (wetOnly && !wetSeg(q))) break; segs.unshift(q); L += q.data.len; }
    const pts = [];
    for (const q of segs) for (const [x, z] of [[q.ax, q.az], [q.bx, q.bz]]) {
      const P = [x - q.data.nx * off, z - q.data.nz * off], l = pts[pts.length - 1];
      if (!l || Math.hypot(P[0] - l[0], P[1] - l[1]) > 0.35) pts.push(P); else { l[0] = (l[0] + P[0]) / 2; l[1] = (l[1] + P[1]) / 2; } // corners: one point
    }
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts, cum, len: cum[cum.length - 1] };
  }
  // point and direction at distance u along a walking line
  function along(w, u) {
    let i = 1; while (i < w.cum.length - 1 && w.cum[i] < u) i++;
    const a = w.pts[i - 1], b = w.pts[i], l = w.cum[i] - w.cum[i - 1] || 1, f = Math.max(0, Math.min(1, (u - w.cum[i - 1]) / l));
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, (b[0] - a[0]) / l, (b[1] - a[1]) / l];
  }

  const people = [], MAXSW = low ? 1 : hi ? 4 : 3; // sweepers at most at a time
  const amid = (what) => people.filter((q) => q.on && q[what]).length;
  function spawnPerson(p, x, z, rMin, rMax) {
    const nSw = people.filter((q) => q !== p && q.on && q.sw).length;
    const sweeper = nSw < MAXSW && rnd() < 0.25, s = (sweeper && findSpot(x, z, rMin, rMax, true)) || findSpot(x, z, rMin, rMax, false);
    if (!s) { p.on = false; return; }
    const sw = sweeper && wetSeg(s), roll = rnd();
    const jog = !sw && roll < 0.09 && amid("jog") < 4, dog = !sw && !jog && roll < 0.2 && amid("dog") < 6, stand = !sw && !jog && !dog && roll < 0.42, mate = !sw && !jog && !dog && rnd() < (stand ? 0.6 : 0.24);
    let off = sw ? -0.22 : (mate && !stand ? 0.7 : 0.8) + rnd() * (mate ? 0.7 : 1.5);
    if (!sw) { const t = s.data.len / 2; for (let k = 0; k < 4; k++) { const [px, pz] = spot(s, t, off + (mate ? 0.62 : 0)); if (W.liftAt(px, pz) > 0.05) break; off *= 0.6; } }
    const w = walkPath(s, off, sw ? 40 : 90, sw);
    if (w.len < (sw || stand ? 4 : 12)) { p.on = false; return; } // too short a stretch: try again later
    const u = rnd() * w.len, [bx, bz, tx, tz] = along(w, u), dir = rnd() < 0.5 ? 1 : -1, L = look(sw ? "man" : jog ? "jogger" : undefined), old = L.hair === 0x8a8580 || L.hair === 0xb5b1aa;
    if (sw) Object.assign(L, { top: GREEN, sleeve: GREEN, legs: GREEN, skirt: 0, bag: 0, pack: 0, hat: 0 });
    Object.assign(p, {
      on: true, s, w, u, dir, sw, jog, stand, L, dog: dog ? dogLook() : null, mate: mate ? look() : null, speed: sw ? 0.22 : jog ? 2.7 + rnd() * 0.7 : old ? 0.75 + rnd() * 0.25 : mate || dog ? 1 + rnd() * 0.25 : 1.15 + rnd() * 0.45, ph: rnd() * 10, k: L.k, bx, bz, x: bx, z: bz, yaw: Math.atan2(-tx * dir, -tz * dir),
      arms: stand && mate ? "talk" : stand ? pick(["phone", "read", "read", "hips", ""]) : dog ? "leash" : !jog && !mate && rnd() < 0.09 ? "phone" : "", bread: !sw && !jog && !dog && !L.bag && rnd() < 0.24, face: rnd() < 0.6 ? 1 : -1, sway: rnd() * 6, dx: 0, dz: 0, jump: 0, jx: 0, jz: 0, wait: 0,
    });
  }
  // cyclists: along the kerb on their right, far enough out to pass the parked cars
  const riders = Array.from({ length: NR }, () => ({ on: false }));
  function spawnRider(p, x, z, rMin, rMax) {
    p.on = false; const s = findSpot(x, z, rMin, rMax, false); if (!s) return; const { nx, nz } = s.data, dir = (s.bz - s.az) * nx - (s.bx - s.ax) * nz > 0 ? 1 : -1, w = walkPath(s, -(2.7 + rnd() * 0.4), 160, false); if (w.len < 60) return;
    for (let t = 0; t <= 1; t += 0.1) { const [a, b] = along(w, w.len * t); if (W.liftAt(a, b) > 0.05) return; } // the line would cut across a pavement or an island
    const mid = w.pts.length > 1 ? along(w, w.len / 2) : null; if (!mid || Math.hypot(mid[0] - x, mid[1] - z) > 260) return;
    const u = w.len * (dir > 0 ? rnd() * 0.5 : 1 - rnd() * 0.5), [bx, bz, tx, tz] = along(w, u); if (Math.hypot(bx - x, bz - z) < rMin) return;
    Object.assign(p, { on: true, s, w, u, dir, L: look("rider"), col: bikeLook(), speed: 3.6 + rnd() * 2, gone: 0, bx, bz, x: bx, z: bz, yaw: Math.atan2(-tx * dir, -tz * dir), dx: 0, dz: 0, jump: 0, jx: 0, jz: 0, tilt: 0 });
  }
  for (let i = 0; i < NP; i++) people.push({ on: false });

  const flocks = [];
  for (let i = 0; i < NF; i++) flocks.push({ on: false, birds: Array.from({ length: NB }, () => ({})) });
  function spawnFlock(f, x, z, rMin, rMax) {
    const s = findSpot(x, z, rMin, rMax, false); if (!s) { f.on = false; return; }
    const [cx, cz] = spot(s, s.data.len / 2, 1.1 + rnd() * 0.8);
    Object.assign(f, { on: true, s, x: cx, z: cz, fly: 0, n: 6 + Math.floor(rnd() * (NB - 5)) });
    f.birds.forEach((b) => Object.assign(b, { x: cx + (rnd() - 0.5) * 2.6, z: cz + (rnd() - 0.5) * 2.6, y: 0, yaw: rnd() * 6.28, ph: rnd() * 10, vx: 0, vy: 0, vz: 0, col: pick(PIGEON), turn: rnd() * 3 }));
  }

  // pigeons on the wing: wide circles over the roofs
  const sky = Array.from({ length: NSKY }, () => ({ on: false, birds: Array.from({ length: NS }, () => ({ a: (rnd() - 0.5) * 0.7, r: (rnd() - 0.5) * 9, h: (rnd() - 0.5) * 5, ph: rnd() * 9, col: pick(PIGEON) })) }));

  const D = new THREE.Object3D(), C = new THREE.Color(), V = new THREE.Vector3();
  const put = (mesh, i, col) => { D.updateMatrix(); mesh.setMatrixAt(i, D.matrix); mesh.setColorAt(i, C.setHex(col)); };
  // world position of a point (lx, ly, lz) in a body facing `yaw` at (x, y, z); forward is -z
  const local = (x, y, z, yaw, lx, ly, lz) => { const c = Math.cos(yaw), s = Math.sin(yaw); return [x + lx * c + lz * s, y + ly, z - lx * s + lz * c]; };
  let refreshT = 0;

  function update(dt, car, cam, clock, driving) {
    const camx = cam.x, camz = cam.z;
    if (Math.hypot(camx - wx, camz - wz) > 50) buildWater(camx, camz);
    if (!low) nrm.offset.x = -clock * 0.9;
    // keep people and flocks around the camera
    if ((refreshT -= dt) <= 0) {
      refreshT = 0.5;
      for (const p of people) if (!p.on || Math.hypot(p.x - camx, p.z - camz) > 190) spawnPerson(p, camx, camz, p.on ? 90 : 12, 160);
      for (const p of riders) if (!p.on || Math.hypot(p.x - camx, p.z - camz) > 210) spawnRider(p, camx, camz, p.on ? 100 : 30, 180);
      for (const q of sky) if (!q.on || Math.hypot(q.x - camx, q.z - camz) > 260) { const a = rnd() * 6.28, d = 60 + rnd() * 110; Object.assign(q, { on: true, x: camx + Math.sin(a) * d, z: camz + Math.cos(a) * d, R: 24 + rnd() * 26, a: rnd() * 6.28, w: (rnd() < 0.5 ? 1 : -1) * (0.2 + rnd() * 0.1) }); q.y = terrain(q.x, q.z) + 34 + rnd() * 16; }
      for (const f of flocks) if (!f.on || (f.fly > 5 && Math.hypot(f.x - camx, f.z - camz) > 40) || Math.hypot(f.x - camx, f.z - camz) > 220) spawnFlock(f, camx, camz, f.on ? 100 : 25, 170);
    }
    const cv = driving ? car.v : 0, vx = Math.sin(car.ph) * cv, vz = -Math.cos(car.ph) * cv, sp = Math.abs(cv);

    // ---- people ----
    let nb = 0, ns = 0; crowd.begin();
    // jumping clear: only when the car is really coming at them, its path over the next 0.8 s passing within 2 m; and the last resort: never let the car touch anyone
    function dodge(p, x, z, wide) {
      if (sp > 1.5 && !p.jump) {
        const ax = car.x, az = car.z, bx = ax + vx * 0.8, bz = az + vz * 0.8, qx = x + p.dx, qz = z + p.dz, L2 = (bx - ax) ** 2 + (bz - az) ** 2 || 1;
        const tt = Math.max(0, Math.min(1, ((qx - ax) * (bx - ax) + (qz - az) * (bz - az)) / L2)), cx = ax + (bx - ax) * tt, cz = az + (bz - az) * tt, d = Math.hypot(qx - cx, qz - cz);
        if (d < wide && tt > 0) {
          let ux = qx - cx, uz = qz - cz; if (Math.hypot(ux, uz) < 0.2) { ux = -p.s.data.nx; uz = -p.s.data.nz; } // dead ahead: away from the road
          const m = Math.hypot(ux, uz) || 1, push = (wide + 0.9 - d) / 0.45;
          p.jump = 0.55; p.jx = (ux / m) * push; p.jz = (uz / m) * push;
        }
      }
      if (p.jump) { p.jump = Math.max(0, p.jump - dt); if (p.jump > 0.1) { p.dx += p.jx * dt; p.dz += p.jz * dt; } }
      else { p.dx *= 1 - Math.min(1, dt * 0.4); p.dz *= 1 - Math.min(1, dt * 0.4); } // back to their own line
    }
    function keepOff(p, x, z, gap) { // distance to the car's centre line, 2.2 m either side of its middle
      if (!driving) return; const fx = Math.sin(car.th), fz = -Math.cos(car.th), rx = x + p.dx - car.x, rz = z + p.dz - car.z, a = Math.max(-2.2, Math.min(2.2, rx * fx + rz * fz));
      const qx = rx - fx * a, qz = rz - fz * a, d = Math.hypot(qx, qz); if (d < gap) { const k = (gap - d) / (d || 1); p.dx += qx * k; p.dz += qz * k; }
    }
    const turnTo = (p, want, rate) => { let dy = want - p.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; const q = Math.max(-rate * dt, Math.min(rate * dt, dy)); p.yaw += q; return q; };
    const level = (x, z) => terrain(x, z) + W.liftAt(x, z);
    for (const p of people) {
      if (!p.on) continue;
      // walk along the pavement line; turn back only at the end of the stretch (it runs up to 90 m each way)
      if (p.stand) p.sway += dt; else if (p.wait > 0) p.wait -= dt; // standing a moment at the end of the stretch, then turning back
      else if (!p.jump) {
        p.u += p.dir * p.speed * dt;
        if (p.u < 0 || p.u > p.w.len) { p.dir = -p.dir; p.u = Math.max(0, Math.min(p.w.len, p.u)); p.wait = p.sw || p.jog ? 0 : 1.5 + rnd() * 3; }
      }
      const [tx0, tz0, tx, tz] = along(p.w, p.u), ease = Math.min(1, dt * 5);
      p.bx += (tx0 - p.bx) * ease; p.bz += (tz0 - p.bz) * ease; // rounds the corners of the line
      const ex = -p.s.data.nx, ez = -p.s.data.nz, side = Math.sign(-tz * ex + tx * ez) || 1, mx = -tz * side * 0.62, mz = tx * side * 0.62; // the companion walks on the side of the houses
      dodge(p, p.bx, p.bz, 2); keepOff(p, p.bx, p.bz, 1.6); if (p.mate) keepOff(p, p.bx + mx, p.bz + mz, 1.6);
      const x = p.bx + p.dx, z = p.bz + p.dz; p.x = x; p.z = z;
      if (Math.hypot(x - camx, z - camz) > 170) continue;
      // facing: where they walk (or away from the car mid-jump), turning at most 4 rad/s; those who stand look at each other or at the street
      const want = p.jump ? Math.atan2(-p.jx, -p.jz) + Math.PI : p.stand ? (p.mate ? Math.atan2(-mx, -mz) : Math.atan2(-p.s.data.nx * p.face, -p.s.data.nz * p.face)) : Math.atan2(-tx * p.dir, -tz * p.dir);
      turnTo(p, want, p.jump ? 9 : 4); const yaw = p.yaw, k = p.k, still = p.stand || p.wait > 0, hop = p.jump ? Math.sin((1 - p.jump / 0.55) * Math.PI) * 0.35 : 0, y = level(x, z);
      const swing = p.jump ? 0.7 : p.sw ? 0.12 : p.jog ? 0.62 : still ? 0.05 : 0.24 + p.speed * 0.15;
      if (p.jump) p.ph += dt * 14; else if (p.sw) p.ph += dt * 3; else if (p.stand && p.arms === "talk") p.ph += dt * 1.1; else if (still) p.ph -= Math.sin(p.ph) * Math.min(1, dt * 6) * 0.5; // legs come together when standing
      else p.ph += dt * cadence(p.speed, swing, k) * (p.jog ? 0.78 : 1); // a runner leaves the ground between two steps
      const pose = { ph: p.ph, swing, run: p.jog && !p.jump ? 1 : 0, hop, lean: p.jog ? 0.14 : p.sw ? 0.2 : p.speed < 1 && !p.stand ? 0.1 : 0.03, arms: p.jump ? "up" : p.sw ? "sweep" : p.arms, turn: p.stand ? Math.sin(p.sway * 0.31) * 0.6 : Math.sin(p.ph * 0.13) * 0.22, nod: p.arms === "read" ? 0.42 : p.sw ? 0.2 : 0 };
      const { hand, hy } = crowd.walker(x, y, z, yaw, p.L, pose);
      if (p.mate) { const X = x + mx, Z = z + mz; crowd.walker(X, level(X, Z), Z, p.stand && !p.jump ? yaw + Math.PI : yaw, p.mate, { ...pose, ph: p.ph + (p.stand ? 2 : 0.6), turn: p.stand ? Math.sin(p.sway * 0.23 + 1) * 0.3 : side * p.dir * 0.35 * Math.max(0, Math.sin(p.ph * 0.07)) }); }
      if (p.dog) { const [X, , Z] = local(x, 0, z, yaw, -0.42, 0, -0.95); crowd.dog(X, level(X, Z), Z, yaw + (still ? 0.7 : 0), p.dog, p.ph * 1.9, still ? 0 : 1, hand); }
      if (p.sw) { // broom held in front, swept from side to side
        D.scale.set(k, k, k); D.rotation.set(-0.2, yaw, 0, "YXZ"); D.position.set(...local(x, y, z, yaw, 0, hy + 0.3 * k, -0.05)); put(P.band, ns, FLUO);
        const sweep = Math.sin(p.ph) * 0.45, hx = local(x, y, z, yaw, 0.12 * k, 1.05 * k, -0.32);
        D.scale.set(1, 1, 1); D.rotation.set(-0.62, yaw, sweep, "YXZ"); D.position.set(...hx); put(P.stick, ns, 0x6a5a3e);
        V.set(0, -1.45, 0).applyMatrix4(D.matrix); D.position.copy(V); D.rotation.set(0, yaw + sweep * 0.6, 0, "YXZ"); D.position.y = Math.max(D.position.y, y + 0.04); put(P.brush, ns, 0x3f8a3a);
        ns++;
      } else if (p.bread) { D.scale.set(1, 1, 1); D.rotation.set(Math.PI / 2 - 0.25, yaw, 0, "YXZ"); D.position.set(...local(x, y, z, yaw, -0.25 * k, 1.2 * k, 0.02)); put(P.bread, nb, 0xc8924e); nb++; }
    }
    // ---- cyclists ----
    for (const p of riders) {
      if (!p.on) continue; const near = driving && sp > 3 && Math.hypot(p.x - car.x, p.z - car.z) < 9; p.u += p.dir * p.speed * dt * (near ? 0.8 : 1); p.gone += p.speed * dt;
      if (p.u < 0 || p.u > p.w.len) { p.on = false; if (Math.hypot(p.x - camx, p.z - camz) < 90) { p.on = true; p.u = Math.max(0, Math.min(p.w.len, p.u)); p.speed = Math.max(0, p.speed - dt * 3); } else continue; } // stops at the end of the line while somebody could see it vanish
      const [tx0, tz0, tx, tz] = along(p.w, p.u), ease = Math.min(1, dt * 3.5); p.bx += (tx0 - p.bx) * ease; p.bz += (tz0 - p.bz) * ease; dodge(p, p.bx, p.bz, 2.3); keepOff(p, p.bx, p.bz, 1.9);
      const x = p.bx + p.dx, z = p.bz + p.dz, q = turnTo(p, Math.atan2(-(tx * p.dir) - p.jx * (p.jump ? 0.1 : 0), -(tz * p.dir) - p.jz * (p.jump ? 0.1 : 0)), 2.2); p.x = x; p.z = z; p.tilt += (Math.max(-0.3, Math.min(0.3, (q / (dt || 1)) * 0.28)) - p.tilt) * Math.min(1, dt * 5);
      if (Math.hypot(x - camx, z - camz) < 200) crowd.rider(x, level(x, z), z, p.yaw, p.L, p.col, p.gone, p.tilt);
    }
    barman?.update(crowd, dt, car, cam, clock, driving);
    crowd.end();
    P.stick.count = P.brush.count = P.band.count = ns; P.bread.count = nb;
    for (const m of Object.values(P)) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }

    // ---- dry leaves: they lie, slide when a gust comes, and whirl up behind and beside the car ----
    if (NL) {
      const gust = Math.max(0, Math.sin(clock * 0.41) + Math.sin(clock * 0.97 + 1.3) * 0.6 - 0.55); let n = 0;
      for (const f of leaves) {
        if (!f.on || Math.hypot(f.x - camx, f.z - camz) > 48) { const s = findSpot(camx, camz, f.on ? 24 : 2, 46, false); if (!s) { f.on = false; continue; } const [x, z] = spot(s, rnd() * s.data.len, rnd() < 0.75 ? -0.1 - rnd() ** 2 * 3 : rnd() * 1.6); Object.assign(f, { on: true, x, z, h: 0, vx: 0, vy: 0, vz: 0, a: rnd() * 6.28, t: 0, wa: 0, wt: 0, k: 0.7 + rnd() * 0.8, light: rnd(), col: rnd() < 0.12 ? 0xcfcabd : pick([0x6b4f2a, 0x7d6130, 0x5a4526, 0x8a7038, 0x4f5a2c]) }); }
        const rx = f.x - car.x, rz = f.z - car.z, d = Math.hypot(rx, rz);
        if (driving && sp > 5 && d < 3.4) { const e = (1 - d / 3.4) * Math.min(1, sp / 18); f.vx += (vx * 0.55 + (rx / (d || 1)) * 5) * e * dt * 9; f.vz += (vz * 0.55 + (rz / (d || 1)) * 5) * e * dt * 9; f.vy += (3 + rnd() * 4) * e * dt * 10; f.wa = (rnd() - 0.5) * 16; f.wt = (rnd() - 0.5) * 16; }
        const up = f.h > 0.004, push = gust * (0.6 + f.light) * (up ? 2.4 : f.light > 0.45 ? 1.5 : 0); if (push > 0.05) { f.vx += (WIND[0] * push - f.vx) * dt * 2; f.vz += (WIND[1] * push - f.vz) * dt * 2; if (!up) { f.wa = push * 2.5; if (rnd() < dt * push) { f.vy = 0.5 + rnd() * 0.8; f.wt = (rnd() - 0.5) * 9; } } }
        const drag = Math.exp(-dt * (up ? 1.1 : 5)); f.vx *= drag; f.vz *= drag; f.vy = Math.max(-0.9, f.vy - dt * 2.6); f.x += f.vx * dt; f.z += f.vz * dt; f.h += f.vy * dt; if (f.h <= 0) { f.h = 0; f.vy = 0; f.wt = 0; f.t *= Math.exp(-dt * 8); f.wa *= Math.exp(-dt * 3); } else f.t += f.wt * dt; f.a += f.wa * dt;
        D.scale.set(f.k, f.k, f.k); D.rotation.set(f.t, f.a, f.t * 0.6, "YXZ"); D.position.set(f.x, level(f.x, f.z) + 0.012 + f.h, f.z); put(leafM, n++, f.col);
      }
      leafM.count = n; leafM.instanceMatrix.needsUpdate = leafM.instanceColor.needsUpdate = true;
    }

    // ---- pigeons ----
    let nB = 0, nW = 0;
    for (const f of flocks) {
      if (!f.on) continue;
      const dc = Math.hypot(f.x - car.x, f.z - car.z);
      if (!f.fly && driving && ((dc < 22 && sp > 2) || (dc < 32 && sp > 14))) { // take off, away from the car
        f.fly = 0.001;
        const ux = (f.x - car.x) / (dc || 1), uz = (f.z - car.z) / (dc || 1);
        for (const b of f.birds) { const a = (rnd() - 0.5) * 1.6, c = Math.cos(a), s = Math.sin(a), h = 4 + rnd() * 4; b.vx = (ux * c - uz * s) * h; b.vz = (uz * c + ux * s) * h; b.vy = 3 + rnd() * 2.5; }
        if (audio) audio.hit("flutter", Math.max(0.15, 1 - Math.hypot(f.x - camx, f.z - camz) / 40));
      }
      if (f.fly) f.fly += dt;
      if (Math.hypot(f.x - camx, f.z - camz) > 200) continue;
      const g0 = terrain(f.x, f.z) + W.liftAt(f.x, f.z);
      for (let i = 0; i < f.n; i++) {
        const b = f.birds[i];
        let pitch = 0, flap;
        if (f.fly) {
          b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt; b.vy = Math.max(0.6, b.vy - dt * 1.6);
          b.yaw = Math.atan2(-b.vx, -b.vz); pitch = -0.35; b.ph += dt * 13; flap = Math.sin(b.ph) * 0.9;
        } else {
          b.ph += dt * (2 + (i % 3)); pitch = Math.max(0, Math.sin(b.ph)) * 0.5; flap = -0.15; // pecking
          if ((b.turn -= dt) < 0) { b.turn = 1 + rnd() * 3; b.yaw += (rnd() - 0.5) * 2; }
          const st = Math.max(0, Math.sin(b.ph * 0.37)) * 0.18 * dt; b.x -= Math.sin(b.yaw) * st; b.z -= Math.cos(b.yaw) * st;
        }
        const y = (f.fly ? 0 : terrain(b.x, b.z) + W.liftAt(b.x, b.z)) + (f.fly ? g0 + b.y : 0) + 0.07;
        D.scale.set(1, 1, 1); D.rotation.set(pitch, b.yaw, 0, "YXZ"); D.position.set(b.x, y, b.z); put(B.body, nB, b.col); put(B.head, nB, b.col === 0xcfcac2 ? 0xbdb8b0 : 0x6f7680); nB++;
        for (const sd of [-1, 1]) {
          D.scale.set(sd * (f.fly ? 1 : 0.55), 1, f.fly ? 1 : 0.9); D.rotation.set(pitch, b.yaw, flap * sd, "YXZ");
          D.position.set(...local(b.x, y + 0.03, b.z, b.yaw, sd * 0.05, 0, 0.0)); put(B.wing, nW, b.col); nW++;
        }
      }
    }
    for (const q of sky) { // the flock leans into its circle; the birds beat their wings in bursts and glide between
      if (!q.on) continue; q.a += q.w * dt;
      for (const b of q.birds) { const a = q.a + b.a * (12 / q.R), R = q.R + b.r, x = q.x + Math.cos(a) * R, z = q.z + Math.sin(a) * R, d = Math.sign(q.w), yaw = Math.atan2(Math.sin(a) * d, -Math.cos(a) * d), burst = Math.sin(clock * 0.7 + b.ph) > -0.35; b.f = (b.f ?? 0) + dt * (burst ? 15 : 2); const flap = burst ? Math.sin(b.f) * 0.8 : 0.22, y = q.y + b.h + Math.sin(clock * 0.5 + b.ph) * 0.8;
        D.scale.set(1.15, 1.15, 1.15); D.rotation.set(0, yaw, d * 0.35, "YXZ"); D.position.set(x, y, z); put(B.body, nB, b.col); put(B.head, nB, 0x6f7680); nB++;
        for (const sd of [-1, 1]) { D.scale.set(sd * 1.25, 1, 1.15); D.rotation.set(0, yaw, flap * sd + d * 0.35, "YXZ"); D.position.set(...local(x, y + 0.03, z, yaw, sd * 0.05, 0, 0)); put(B.wing, nW, b.col); nW++; } }
    }
    B.body.count = B.head.count = nB; B.wing.count = nW;
    for (const m of Object.values(B)) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  }
  const counts = () => ({ walkers: amid("on"), runners: amid("jog"), dogs: amid("dog"), couples: amid("mate"), standing: amid("stand"), cyclists: riders.filter((p) => p.on).length, people: people.filter((p) => p.on).length, sweepers: people.filter((p) => p.on && p.sw).length, flocks: flocks.filter((f) => f.on).length, flying: flocks.filter((f) => f.on && f.fly).length });
  const hide = (h) => { for (const m of [...crowd.all, ...Object.values(P), ...Object.values(B), leafM, wMesh]) m.visible = !h; barman?.hide(h); };
  return { mats, update, people, riders, flocks, sky, leaves, counts, hide, barman };
}
