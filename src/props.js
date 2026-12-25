// Street furniture drawn as instances near the camera: trees, lamp posts, parked cars, traffic lights.
import { coletteLamp } from "./place-colette.js";
import { petitLamp, petitLampHeight } from "./petit-palais.js";
import { vendomeSquare } from "./vendome.js";
import { oldLantern, rostralLamp, bridgeLamp } from "./concorde.js";
import { triniteLamp } from "./trinite-square.js";
import { pigalleTree } from "./pigalle.js";
import { ceTree } from "./ce-fountains.js";
import { sacreParvis } from "./sacre-coeur.js";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { terrain, underDeck } from "./data.js";
import { hash } from "./world.js";
import { clearRohanKerb, onBoulevard } from "./fronts.js";
import { rochKerb } from "./roch-streets.js";
import * as T from "./textures.js";
import { MODELS, buildModel, carMaterials } from "./cars.js";
import { photo } from "./photo.js";
import { avenueTree, avenueLampAt, avenueTreeModel, ivyRing } from "./champs-avenue.js";
import { avenueLamp, lanternPost, steelMast, twinLantern, trafficLight, LAMPS } from "./street-kit.js";

// A set of things, of which only those within `radius` of the camera are drawn.
class Near {
  constructor(n, cell, radius, max) { this.n = n; this.cell = cell; this.radius = radius; this.max = max; this.grid = new Map(); this.x = new Float32Array(n); this.z = new Float32Array(n); this.cx = 1e9; this.cz = 1e9; this.shown = []; }
  add(i, x, z) { this.x[i] = x; this.z[i] = z; const k = Math.floor(x / this.cell) * 4096 + Math.floor(z / this.cell); let l = this.grid.get(k); if (!l) this.grid.set(k, (l = [])); l.push(i); }
  // Returns the list of indices to draw if the camera moved far enough to refresh, else null.
  refresh(x, z, force = false) {
    if (!force && Math.hypot(x - this.cx, z - this.cz) < this.cell * 0.4) return null;
    this.cx = x; this.cz = z; const out = [], R = this.radius, c = this.cell;
    for (let i = Math.floor((x - R) / c); i <= Math.floor((x + R) / c); i++) for (let j = Math.floor((z - R) / c); j <= Math.floor((z + R) / c); j++) {
      const l = this.grid.get(i * 4096 + j); if (!l) continue;
      for (const k of l) if ((this.x[k] - x) ** 2 + (this.z[k] - z) ** 2 < R * R) out.push(k);
    }
    if (out.length > this.max) { out.sort((a, b) => (this.x[a] - x) ** 2 + (this.z[a] - z) ** 2 - ((this.x[b] - x) ** 2 + (this.z[b] - z) ** 2)); out.length = this.max; }
    return (this.shown = out);
  }
}
function instanced(geo, mat, max, cast = false, colors = false) {
  const m = new THREE.InstancedMesh(geo, mat, max);
  m.count = 0; m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = !mat.isMeshBasicMaterial;
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  if (colors) { m.setColorAt(0, new THREE.Color(1, 1, 1)); m.instanceColor.setUsage(THREE.DynamicDrawUsage); }
  return m;
}

// Things drawn in full near the camera and from a light mesh beyond. What is around changes every 40 m or so (Near); which of
// it is close enough for the full version is settled again every few metres. near and far: for each kind, the meshes to fill.
class Detail {
  constructor(max, radius, near, far, shadows = false) { Object.assign(this, { radius, near, far, shadows, n: 0, kind: new Uint8Array(max), m: new Float32Array(max * 16), c: new Float32Array(max * 3), px: 0, pz: 0 }); }
  begin() { this.n = 0; }
  put(kind, M, color) { const i = this.n++; this.kind[i] = kind; M.toArray(this.m, i * 16); if (color) color.toArray(this.c, i * 3); }
  split(x, z, force) {
    if (!force && (x - this.px) ** 2 + (z - this.pz) ** 2 < 25) return;
    this.px = x; this.pz = z; const nn = this.near.map(() => 0), nf = nn.slice(), R = this.radius ** 2, later = [];
    const write = (meshes, at, i) => { for (const q of meshes) { if (at >= q.instanceMatrix.count) return; q.instanceMatrix.array.set(this.m.subarray(i * 16, i * 16 + 16), at * 16); if (q.instanceColor) q.instanceColor.array.set(this.c.subarray(i * 3, i * 3 + 3), at * 3); } };
    for (let i = 0; i < this.n; i++) {
      const k = this.kind[i], close = this.near[k] && nn[k] < this.near[k][0].instanceMatrix.count && (this.m[i * 16 + 12] - x) ** 2 + (this.m[i * 16 + 14] - z) ** 2 < R;
      if (close) { write(this.near[k], nn[k]++, i); if (this.shadows) later.push(i); } else write(this.far[k], nf[k]++, i);
    }
    const all = nf.slice(); for (const i of later) write(this.far[this.kind[i]], all[this.kind[i]]++, i); // the light mesh also casts the shadow of the near ones
    const sent = (q, n) => { for (const a of [q.instanceMatrix, q.instanceColor]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } };
    this.near.forEach((l, k) => l?.forEach((q) => { q.count = nn[k]; sent(q, nn[k]); }));
    this.far.forEach((l, k) => l.forEach((q) => { q.count = Math.min(nf[k], q.instanceMatrix.count); q.userData.seen = q.count; q.userData.cast = Math.min(all[k], q.instanceMatrix.count); sent(q, q.userData.cast); }));
  }
}

export function buildProps(scene, D, W, quality) {
  const P = { mats: [] };
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), C = new THREE.Color(), YAX = new THREE.Vector3(0, 1, 0);
  const far = quality === "low" ? 0.6 : 1;

  // ---------- trees ----------
  const nT = D.trees.length / 5, trees = new Near(nT, 96, 520 * far, 7000);
  for (let i = 0; i < nT; i++) { const x = D.trees[i * 5] / 100, z = D.trees[i * 5 + 1] / 100; if (underDeck(x, z) || pigalleTree(x, z) || ceTree(x, z)) continue; trees.add(i, x, z); W.colliders.addSeg(x, z, x, z, "t", 0.3); }
  // crown: leaf cards scattered over a ball, all shaded as if they were its surface
  const crownGeo = (() => {
    const r = T.rng(71), pos = [], nor = [], uv = [], idx = [];
    const N = quality === "low" ? 16 : 30;
    for (let k = 0; k < N; k++) {
      const u = r() * 2 - 1, an = r() * Math.PI * 2, s = Math.sqrt(1 - u * u), d = new THREE.Vector3(s * Math.cos(an), u * 0.9 + 0.08, s * Math.sin(an)).normalize();
      const c = d.clone().multiplyScalar(0.55 + r() * 0.35), size = 0.62 + r() * 0.3;
      const t1 = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).cross(d).normalize(), t2 = d.clone().cross(t1).normalize();
      t1.lerp(d, (r() - 0.5) * 0.9).normalize(); // tilt the card so that neighbours cross each other
      const b = pos.length / 3;
      for (const [a, e] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const p = c.clone().addScaledVector(t1, a * size).addScaledVector(t2, e * size), nn = p.clone().normalize().lerp(d, 0.5).normalize();
        pos.push(p.x, p.y, p.z); nor.push(nn.x, nn.y * 0.8 + 0.2, nn.z); uv.push((a + 1) / 2, (e + 1) / 2);
      }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    return g;
  })();
  const leafTex = T.leaves();
  const leafMat = new THREE.MeshStandardMaterial({ map: leafTex, alphaTest: 0.42, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.85, metalness: 0 });
  const barkP = photo("bark", 1.5); if (barkP) for (const t of Object.values(barkP)) t.repeat.set(1.3, 5); // plane-tree bark, photographed
  const trunkMat = new THREE.MeshStandardMaterial({ ...(barkP || T.bark()), roughness: 0.95 });
  const trunkGeo = new THREE.CylinderGeometry(0.72, 1, 1, 7, 1, true); trunkGeo.translate(0, 0.5, 0);
  const crown = instanced(crownGeo, leafMat, trees.max, quality !== "low", true); crown.layers.enable(1); const trunk = instanced(trunkGeo, trunkMat, trees.max, quality !== "low");
  crown.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafTex, alphaTest: 0.42 });
  scene.add(crown, trunk); P.mats.push(leafMat, trunkMat);
  // the clipped plane trees of the Champs-Élysées and the ivy at their feet
  const plane = avenueTreeModel(quality === "low"), foot = ivyRing(), planeTex = T.planeLeaves(), planeMat = new THREE.MeshStandardMaterial({ map: planeTex, color: 0xffffff, vertexColors: true, alphaTest: 0.42, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.8 });
  const paleMat = new THREE.MeshStandardMaterial({ map: T.planeBark(), roughness: 0.95 }), ringMat = new THREE.MeshStandardMaterial({ color: 0x55565a, roughness: 0.8 });
  const crown2 = instanced(plane.crown, planeMat, 440, quality !== "low", true), wood2 = instanced(plane.wood, paleMat, 440, quality !== "low"), rings = instanced(foot.stone, ringMat, 160), ivy = instanced(foot.ivy, planeMat, 160, false, true); crown2.layers.enable(1);
  crown2.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: planeTex, alphaTest: 0.42 }); scene.add(crown2, wood2, rings, ivy); P.mats.push(planeMat, paleMat, ringMat);
  const GEN = [[0.27, 0.42, 0.25], [0.3, 0.5, 0.2], [0.25, 0.45, 0.23], [0.28, 0.4, 0.22], [0.36, 0.35, 0.16]]; // plane, chestnut, lime, other, conifer (hue, sat, light)
  function showTrees(list) {
    let k = 0, a = 0, b = 0; for (const i of list) {
      if (a < 440 && avenueTree(trees.x[i], trees.z[i])) {
        const x = trees.x[i], z = trees.z[i], hs = hash(i * 3 + 1), y = terrain(x, z) + W.liftAt(x, z), s = Math.max(9.5, Math.min(14.5, D.trees[i * 5 + 2] / 10 + 0.8)) / 12.2, w = 0.94 + 0.12 * hs;
        Q.setFromAxisAngle(YAX, -0.449 + (hs > 0.5 ? Math.PI : 0) + (hash(i) - 0.5) * 0.12); M4.compose(V.set(x, y, z), Q, S.set(w, s, w)); crown2.setMatrixAt(a, M4); wood2.setMatrixAt(a, M4);
        crown2.setColorAt(a++, C.setRGB(1.25 + 0.3 * hash(i + 5), 1.25 + 0.2 * hash(i + 9), 1.1));
        if (b < 160 && (x - trees.cx) ** 2 + (z - trees.cz) ** 2 < 32400) { Q.setFromAxisAngle(YAX, hs * 6.28); M4.compose(V, Q, S.set(1, 1, 1)); rings.setMatrixAt(b, M4); ivy.setMatrixAt(b, M4); ivy.setColorAt(b++, C.setRGB(0.42, 0.5, 0.42)); }
        continue;
      }
      const x = trees.x[i], z = trees.z[i], h = D.trees[i * 5 + 2] / 10, circ = D.trees[i * 5 + 3], gen = D.trees[i * 5 + 4], hs = hash(i * 3 + 1);
      const R = Math.max(1.8, Math.min(7.5, h * (gen === 0 ? 0.36 : 0.32))) * (0.9 + hs * 0.25), y = terrain(x, z) + W.liftAt(x, z) - 0.1, th = Math.max(1.6, h - R * 1.25), tr = Math.max(0.09, Math.min(0.55, circ / 628));
      Q.setFromAxisAngle(YAX, hs * 6.28);
      M4.compose(V.set(x, y, z), Q, S.set(tr, th + R * 0.5, tr)); trunk.setMatrixAt(k, M4);
      M4.compose(V.set(x, y + th + R * 0.62, z), Q, S.set(R, R * (gen === 4 ? 1.3 : 0.85), R)); crown.setMatrixAt(k, M4);
      const g = GEN[gen] || GEN[3]; crown.setColorAt(k, C.setHSL(g[0] + (hs - 0.5) * 0.05, g[1], (g[2] + (hash(i) - 0.5) * 0.06) * 2.1)); k++;
    }
    crown2.count = wood2.count = a; rings.count = ivy.count = b; for (const q of [crown2, wood2, rings, ivy]) { q.instanceMatrix.needsUpdate = true; if (q.instanceColor) q.instanceColor.needsUpdate = true; }
    crown.count = trunk.count = k; crown.instanceMatrix.needsUpdate = trunk.instanceMatrix.needsUpdate = true; crown.instanceColor.needsUpdate = true;
  }

  // ---------- lamp posts ----------
  const nL = D.lamps.length / 4, lamps = new Near(nL, 96, 430 * far, 2600);
  for (let i = 0; i < nL; i++) { const x = D.lamps[i * 4] / 100, z = D.lamps[i * 4 + 1] / 100; if (rostralLamp(x, z) || triniteLamp(x, z)) continue; const under = underDeck(x, z) && !bridgeLamp(x, z); if (under || W.opera.lamps.some((q) => q[0] === x && q[1] === z)) { if (!under) W.colliders.addSeg(x, z, x, z, "t", 0.5); continue; } lamps.add(i, x, z); W.colliders.addSeg(x, z, x, z, "t", 0.12); }
  const iron = new THREE.MeshStandardMaterial({ color: 0x1b2420, roughness: 0.55, metalness: 0.6 });
  const lampGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.0, 1.2) });
  P.mats.push(iron);
  // 0: cast-iron lantern post (one metre high, scaled per lamp); 1: plain steel mast with a bracket. Fine ones near the camera, light ones beyond.
  const glowMat = new THREE.MeshBasicMaterial({ color: lampGlow.color, vertexColors: true }), fine = [lanternPost(), steelMast()];
  // 2: the brown cast-iron lantern of Place de la Concorde and its bridge (photos po1, ob1)
  const brown = new THREE.MeshStandardMaterial({ color: 0x4a2a20, roughness: 0.5, metalness: 0.35 }); P.mats.push(brown);
  const turned = (pts, n) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n);
  const postC = turned([[0.036, 0], [0.036, 0.03], [0.026, 0.045], [0.026, 0.12], [0.033, 0.135], [0.02, 0.16], [0.025, 0.2], [0.013, 0.24], [0.0115, 0.68], [0.018, 0.69], [0.018, 0.705], [0.011, 0.72], [0.011, 0.755], [0.02, 0.765], [0.012, 0.78], [0.024, 0.8]], 10), capC = turned([[0.046, 0.895], [0.05, 0.905], [0.042, 0.92], [0.04, 0.945], [0.022, 0.968], [0.022, 0.985], [0.012, 0.99], [0, 1]], 10);
  const barsC = [0, 1, 2, 3].map((k) => { const g = new THREE.CylinderGeometry(0.003, 0.003, 0.1, 4); g.rotateZ(-0.2); g.translate(0.036, 0.847, 0); g.rotateY((k * Math.PI) / 2); return g; }), headC = turned([[0.022, 0.8], [0.04, 0.895]], 8);
  const lampMesh = [...fine.map((f) => [instanced(f.far, iron, lamps.max), instanced(f.farGlow, glowMat, lamps.max)]), [instanced(mergeGeometries([postC, capC, ...barsC]), brown, lamps.max), instanced(headC, lampGlow, lamps.max)]];
  // 3: the black three-lantern post of the avenue between the two palaces (photos f03, g02)
  const lamps3 = [[-0.115, 0.8], [0, 0.865], [0.115, 0.8]], put = (g, x, y) => g.translate(x, y, 0), postD = turned([[0.062, 0], [0.062, 0.03], [0.045, 0.05], [0.045, 0.14], [0.03, 0.165], [0.042, 0.185], [0.024, 0.21], [0.026, 0.3], [0.015, 0.33], [0.0125, 0.7], [0.024, 0.72], [0.013, 0.74], [0.012, 0.86]], 9), headD = [], ironD = [postD];
  for (const [x, y] of lamps3) { headD.push(put(turned([[0.02, 0], [0.041, 0.09]], 8), x, y)); ironD.push(put(turned([[0.004, -0.02], [0.022, 0]], 8), x, y), put(turned([[0.046, 0.088], [0.046, 0.098], [0.036, 0.112], [0.02, 0.125], [0.022, 0.135], [0.006, 0.14]], 8), x, y)); for (let k = 0; k < 4; k++) { const g = new THREE.CylinderGeometry(0.0022, 0.0022, 0.094, 3); g.rotateZ(-0.23); g.translate(0.032, 0.045, 0); g.rotateY((k * Math.PI) / 2); ironD.push(put(g, x, y)); } if (x) ironD.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.7], [x * 0.55, 0.69], [x * 0.95, 0.73], [x, 0.78]].map(([a, b]) => new THREE.Vector3(a, b, 0))), 8, 0.008, 5)); }
  lampMesh.push([instanced(mergeGeometries(ironD.map((g) => (g.index ? g : g))), iron, lamps.max), instanced(mergeGeometries(headD), lampGlow, lamps.max)]);
  lampMesh.push(...fine.map((f) => [instanced(f.near, iron, 160), instanced(f.nearGlow, glowMat, 160)])); // 4 and 5: 0 and 1 close up
  { const f = twinLantern(), umber = new THREE.MeshStandardMaterial({ color: 0x2a201b, roughness: 0.6, metalness: 0.3 }); P.mats.push(umber); lampMesh.push([instanced(f.near, umber, 160), instanced(f.nearGlow, glowMat, 160)], [instanced(f.far, umber, 400), instanced(f.farGlow, glowMat, 400)]); } // 6 and 7: Avenue de l'Opéra, close up and far
  { const f = avenueLamp(); lampMesh.push([instanced(f.near, lampMesh[6][0].material, 160), instanced(f.nearGlow, glowMat, 160)], [instanced(f.far, lampMesh[6][0].material, 400), instanced(f.farGlow, glowMat, 400)]); } // 8 and 9: the Champs-Élysées
  for (const pair of lampMesh) scene.add(pair[0], pair[1]);
  const lampSet = new Detail(lamps.max, 55, [lampMesh[4], lampMesh[5], null, null, lampMesh[6], lampMesh[8]], [...lampMesh.slice(0, 4), lampMesh[7], lampMesh[9]]);
  function showLamps(list) {
    lampSet.begin();
    for (const i of list) {
      const x = lamps.x[i], z = lamps.z[i], champs = D.lamps[i * 4 + 3] === 0 && avenueLampAt(x, z), old = oldLantern(x, z), colette = coletteLamp(x, z), royal = vendomeSquare(x, z), three = colette || royal || petitLamp(x, z), h = champs ? 5 : colette ? 6.4 : royal ? (D.lamps[i * 4 + 2] > 60 ? 9 : 5.6) : three ? petitLampHeight(x, z) : old ? 6 : D.lamps[i * 4 + 2] / 10, twin = !three && !old && D.lamps[i * 4 + 3] === 0 && onBoulevard(x, z) && !clearRohanKerb(x, z), kind = champs ? 5 : twin ? 4 : three ? 3 : old ? 2 : D.lamps[i * 4 + 3], y = terrain(x, z) + W.liftAt(x, z);
      // turn the bracket towards the nearest street
      let rot = hash(i) * 6.28; if (kind === 1) { const r = W.nearestRoad(x, z, 30); if (r) rot = Math.atan2(-(r.z - z), r.x - x); } else if (three) rot = Math.atan2(0.997, 0.0778); else if (twin) rot = Math.atan2(0.961, -0.276);
      Q.setFromAxisAngle(YAX, rot); M4.compose(V.set(x, y, z), Q, royal ? S.set(h * 0.72, h, h * 0.72) : S.set(h, h, h));
      lampSet.put(kind, M4);
    }
    lampSet.split(lamps.cx, lamps.cz, true);
  }

  // ---------- parked cars ----------
  const cmats = carMaterials(); P.carMats = cmats; P.mats.push(cmats.paint, cmats.trim, cmats.near, cmats.far, cmats.glass);
  const models = MODELS.map(buildModel); P.models = models;
  const nC = D.parked.length / 4, cars = new Near(nC, 96, 330 * far, 1500);
  const pick = [0, 0, 0, 1, 1, 1, 2, 2, 3, 4, 5, 6, 6, 7, 8]; // how common each model is at the kerb (order of MODELS in cars.js)
  const carModel = new Uint8Array(nC);
  for (let i = 0; i < nC; i++) {
    const x = D.parked[i * 4] / 100, z = D.parked[i * 4 + 1] / 100, th = D.parked[i * 4 + 2] / 1000, m = pick[D.parked[i * 4 + 3] % pick.length];
    carModel[i] = m;
    if (sacreParvis(x, z)) continue; // the forecourt of the Sacré-Cœur is for people on foot
    // P11 and P26 in references/13-quai-voltaire.md show the gate clear.
    if (W.front13 && Math.hypot(x-1589.42,z-1921.08)<0.4) continue;
    // The two generated parking slots overlap the timber and blue gates.
    if (W.quayWidths?.[9] && Math.hypot(x-1603.56,z-1928.35)<0.4) continue;
    if (W.quayWidths?.[17] && Math.hypot(x-1569.25,z-1910.73)<0.4) continue;
    if (clearRohanKerb(x,z) || rochKerb(x, z) || underDeck(x, z, 0) || (W.park && Math.hypot(x - W.park[0], z - W.park[1]) < 9)) continue;
    cars.add(i, x, z);
    const hl = models[m].L / 2 - 0.75, ux = Math.cos(th), uz = Math.sin(th);
    W.colliders.addSeg(x - ux * hl, z - uz * hl, x + ux * hl, z + uz * hl, "car", 0.78).car = i;
  }
  const NEARBY = 64, carNear = models.map((m) => [instanced(m.near, cmats.near, NEARBY, false, true), instanced(m.glass, cmats.glass, NEARBY)]), carFar = models.map((m) => [instanced(m.far, cmats.far, 420, quality === "high", true)]), ground = instanced(cmats.ground.geo, cmats.ground.mat, cars.max);
  ground.renderOrder = -1; ground.receiveShadow = false;
  for (const [q] of carFar) { q.onBeforeShadow = () => { q.count = q.userData.cast; }; q.onBeforeRender = () => { q.count = q.userData.seen; }; }
  const carMesh = [...carNear, ...carFar, [ground]], carSet = new Detail(cars.max, quality === "low" ? 22 : 40, carNear, carFar, true), QX = new THREE.Quaternion(), XAX = new THREE.Vector3(1, 0, 0);
  for (const q of carMesh.flat()) scene.add(q);
  const away = new Set(); // parked cars that were hit: src/traffic.js draws them while they move
  P.parked = { put(i, on) { if (on) away.delete(i); else away.add(i); showCars(cars.shown); }, at(i) { const s = D.parked[i * 4 + 3], m = models[carModel[i]]; return { model: m, color: m.cols[s % m.cols.length], x: cars.x[i], z: cars.z[i], th: D.parked[i * 4 + 2] / 1000 + Math.PI / 2 - (hash(s) - 0.5) * 0.06 }; } };
  function showCars(list) {
    carSet.begin(); let n = 0;
    for (const i of list) {
      if (away.has(i)) continue;
      const m = carModel[i], x = cars.x[i], z = cars.z[i], th = D.parked[i * 4 + 2] / 1000, seed = D.parked[i * 4 + 3];
      // stand on the slope of the street: the ground under each axle
      const ux = Math.cos(th) * 1.25, uz = Math.sin(th) * 1.25, yf = terrain(x + ux, z + uz), yb = terrain(x - ux, z - uz), lean = QX.setFromAxisAngle(XAX, Math.atan2(yf - yb, 2.5));
      // the baked heading is the angle of the car's forward direction in the x-z plane; models face -Z
      Q.setFromAxisAngle(YAX, -th - Math.PI / 2 + (hash(seed) - 0.5) * 0.06).multiply(lean);
      M4.compose(V.set(x, (yf + yb) / 2, z), Q, S.set(1, 1, 1));
      const cols = models[m].cols; carSet.put(m, M4, C.setHex(cols[seed % cols.length]));
      M4.compose(V.set(x, (yf + yb) / 2 + 0.03, z), Q, S.set(models[m].W + 0.7, 1, models[m].L + 0.6)); ground.setMatrixAt(n++, M4);
    }
    ground.count = n; ground.instanceMatrix.needsUpdate = true; carSet.split(cars.cx, cars.cz, true);
  }

  // ---------- traffic lights ----------
  const sigMat = new THREE.MeshStandardMaterial({ color: 0x1d2a22, roughness: 0.6, metalness: 0.4, side: THREE.DoubleSide }); P.mats.push(sigMat);
  const poles = [];
  for (const j of W.junctions) for (const p of j.poles) poles.push(p);
  const sigs = new Near(poles.length, 96, 300 * far, 700);
  poles.forEach((p, i) => { sigs.add(i, p.x, p.z); W.colliders.addSeg(p.x, p.z, p.x, p.z, "t", 0.1); });
  const bulbGeo = new THREE.CircleGeometry(1, 10), nB = LAMPS.length; bulbGeo.rotateY(Math.PI); // lenses, facing -Z like the rest
  const poleMesh = instanced(trafficLight(), sigMat, sigs.max), bulbs = instanced(bulbGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), sigs.max * nB, false, true);
  scene.add(poleMesh, bulbs);
  const BULB = [[new THREE.Color(0.16, 0.02, 0.015), new THREE.Color(3.4, 0.25, 0.12)], [new THREE.Color(0.15, 0.09, 0.01), new THREE.Color(3.2, 1.7, 0.1)], [new THREE.Color(0.01, 0.13, 0.05), new THREE.Color(0.25, 3.0, 1.1)]]; // red, amber, green: off / on
  function showSignals(list) {
    list.forEach((i, k) => {
      const p = poles[i], y = terrain(p.x, p.z) + W.liftAt(p.x, p.z);
      Q.setFromAxisAngle(YAX, -p.th); M4.compose(V.set(p.x, y, p.z), Q, S.set(1, 1, 1)); poleMesh.setMatrixAt(k, M4);
      const fx = Math.sin(p.th), fz = -Math.cos(p.th);
      LAMPS.forEach(([h, d, r], b) => { M4.compose(V.set(p.x + fx * d, y + h, p.z + fz * d), Q, S.set(r, r, r)); bulbs.setMatrixAt(k * nB + b, M4); });
    });
    poleMesh.count = list.length; bulbs.count = list.length * nB; poleMesh.instanceMatrix.needsUpdate = bulbs.instanceMatrix.needsUpdate = true;
  }
  P.signalColors = (clock) => {
    sigs.shown.forEach((i, k) => { const st = W.phaseState(poles[i].j, poles[i].phase, clock); // 0 green, 1 amber, 2 red
      for (let b = 0; b < nB; b++) bulbs.setColorAt(k * nB + b, BULB[b % 3][st === 2 - (b % 3) ? 1 : 0]); });
    if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true;
  };

  P.update = (x, z, force = false) => {
    let l;
    if ((l = trees.refresh(x, z, force))) showTrees(l);
    if ((l = lamps.refresh(x, z, force))) showLamps(l);
    if ((l = cars.refresh(x, z, force))) showCars(l);
    if ((l = sigs.refresh(x, z, force))) showSignals(l);
    lampSet.split(x, z); carSet.split(x, z);
  };
  P.hide = (h) => { for (const m of [crown, trunk, poleMesh, bulbs, ...lampMesh.flat(), ...carMesh.flat()]) m.visible = !h; };
  P.counts = () => ({ trees: trees.shown.length, lamps: lamps.shown.length, parked: cars.shown.length, signals: sigs.shown.length });
  return P;
}
