// Builds the city from the baked map: ground surfaces from the surveyed kerb lines, buildings with
// their real footprints and heights, roofs, bridges, crossings and markings.
import * as THREE from "three";
import { terrain, ground, land, unflat, project, quayHeight } from "./data.js";
import { breathe } from "./progress.js";
import * as T from "./textures.js";
import { deep, relief } from "./relief.js";
import { photo, antiTile, thinIron } from "./photo.js";
import { street, scan, wearMap } from "./wear.js";
import { HAND_MADE, frameFromParts } from "./landmarks.js";
import { flagMaterial, FLAG_REACH } from "./flags.js";
import { materials as prMaterials } from "./pr-kit.js";
import { buildComedie, comedieBlock } from "./comedie-francaise.js";
import { buildWells, nearWell, wellRamp } from "./champs-stairs.js";
import { buildHarrys } from "./harrys.js";
import { onAvenue } from "./champs-avenue.js";
import { frontStrips, frontEdge } from "./level-pavements.js";
import { lowBlock } from "./low-blocks.js"; // through correctHeights
import { buildOrsay } from "./orsay.js";
import { buildInstitut, institutBlock, farRecord, farEdge } from "./institut.js";
import { buildSeineBridges, seineSpan } from "./seine-bridges.js";
import { champsMaterials } from "./champs-kit.js";
import { blockMaterials } from "./block-kit.js";
import { buildHotelLouvre, hotelBlock } from "./hotel-louvre.js";
import { madeleineEdge } from "./madeleine.js";
import { breteuilEdge, buildFoch, fochBlock } from "./avenue-foch.js";
import { buildSaintRoch, rochBlock, rochEdge } from "./saint-roch.js";
import { buildBalzac, balzacBlock } from "./balzac-corner.js";
import { buildSaintFlorentin, florentinBlock, cornerScrap } from "./saint-florentin.js";
import { buildRochStreets } from "./roch-streets.js";
import { eggMaterials } from "./egg-kit.js";
import { buildOratoire, oratoireBlock } from "./oratoire.js";
import { buildPlaceLouvre, placeLouvreBlock, louvreRailing } from "./place-louvre.js";
import { buildPrintemps, printempsBlock } from "./printemps.js";
import { breadBlock, breadMaterials, buildBreadRoses } from "./bread-roses.js";
import { buildTheatres, theatreBlock } from "./pigalle-theatres.js";
import { boulevardBlock, buildBoulevards } from "./grands-boulevards.js";
import { buildChampsNorth, northBlock } from "./champs-north.js";
import { buildChampsSouth, southBlock } from "./champs-south.js";
import { buildPalaisRoyal, royalBlock, royalEdge } from "./palais-royal.js";
import { buildPlaceColette, coletteFountain, standBlock } from "./place-colette.js";
import { arcMaterials } from "./arc-etoile.js";
import { operaGround } from "./garnier.js";
import { operaBlock } from "./garnier-back.js";
import { buildVendome, vendomeHouse, vendomeWall, vendomeSquare, VENDOME_TOP } from "./vendome.js";
import { sacreFenced, sacreParvis } from "./sacre-coeur.js";
import { tertreBlock, tertreSquare, buildTertre, pierreHouse, pierreRailing } from "./montmartre.js";
import { buildTrinite, triniteBlock } from "./trinite.js";
import { materials as ceMaterials } from "./ce-kit.js";
import { buildCeFountains, ceFountain } from "./ce-fountains.js";
import { buildCeTheatres } from "./ce-theatres.js";
import { buildCePavilions, ceBlock } from "./ce-pavilions.js";
import { buildGalette, galetteBlock, passeWall, trimGalette } from "./galette.js";
import { buildCaulaincourt, caulaincourtDeck, caulaincourtEdge, caulaincourtSpan } from "./caulaincourt.js";
import { buildMoulin, moulinBlock, trimMoulin } from "./moulin-rouge.js";
import { buildPigalle, openStairs, nearStairs, gapEdge, gapTree } from "./pigalle.js";
import { buildGrandPalais, palaisBlock, palaisEdge, palaisPool } from "./grand-palais.js";
import { buildPetitPalais, petitBlock, petitEdge } from "./petit-palais.js";
import { buildTriniteSquare, triniteEdge, triniteLamp, triniteHole } from "./trinite-square.js";
import { cliffDistance, nearMouth, overStart } from "./peripherique.js";
import { quaySide, quayCut, quayDistance, quayLevel, buildQuayWalls, underSplay, lowKerb } from "./quay-walls.js";
import { buildPorteDauphine, tunnelMaterials } from "./porte-dauphine.js";
import { poolMaterial, jetMaterial, jet } from "./water.js";
import { buildTuileries, parkGround, parkSurface, parkOpen, parkBlock, inGarden } from "./tuileries.js";
import { buildCarrousel, palaceWall, palaceBlock } from "./carrousel.js";
import { buildLouvre, louvreBlock, louvreWall, louvreLane, louvreCourt, louvreUV, louvreGround } from "./louvre.js";
import { buildConcorde, concordeFountain, concordeStatue } from "./concorde.js";
import { concordeBlock, concordeWall } from "./concorde-palaces.js";
import { concordeBridge, concordeDeck } from "./concorde-river.js";
import { louvreFrame, buildGuichets } from "./guichets.js";
import { plainBuildings } from "./businesses.js";
import { frontage, buildFront, onBoulevard } from "./fronts.js";
import { rivoliHouse, buildRivoliFront, buildRivoliCorner, buildRivoliLouvre, RIVOLI_EAVES } from "./rivoli.js";
import { rivoliLouvreWall, rivoliInset, rivoliStub } from "./rivoli-louvre.js";
import { quayWall, quayInset, buildLouvreQuay } from "./louvre-quay.js";
import { frontMaterials } from "./front-materials.js";
import { RECORDS } from "./fronts/index.js";
import { recordOf, correctHeights, onRoute, routeSide, prepareFronts, shareLedges, buildStreetFront, keyOf } from "./street-front.js";
import { terraceMaterials } from "./terrace.js";
import { shopAtlas } from "./shopAtlas.js";
import { voltaireWall, buildVoltaire } from "./voltaire.js";
import { quayRecord, buildQuay } from "./quai.js";
import { trimOpera, buildOpera, operaEdge } from "./opera-corners.js";
import { arcadesEdge } from "./clichy-place.js";

// ---------- small helpers ----------
export function hash(n) { let x = Math.imul(n | 0, 2654435761) >>> 0; x = (x ^ (x >>> 16)) >>> 0; return (x % 100000) / 100000; }
function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
  let t = L > 0 ? ((px - ax) * dx + (pz - az) * dz) / L : 0;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * dx, cz = az + t * dz;
  return [Math.hypot(px - cx, pz - cz), cx, cz, t];
}
function pointInRing(x, z, r) {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const xi = r[i][0], zi = r[i][1], xj = r[j][0], zj = r[j][1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
function ringArea(r) { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; }

export class Grid {
  constructor(cell = 20) { this.c = cell; this.m = new Map(); }
  key(i, j) { return i * 100003 + j; }
  addSeg(ax, az, bx, bz, data, r = 0) {
    const c = this.c, s = { ax, az, bx, bz, data, r };
    const i0 = Math.floor((Math.min(ax, bx) - r) / c), i1 = Math.floor((Math.max(ax, bx) + r) / c);
    const j0 = Math.floor((Math.min(az, bz) - r) / c), j1 = Math.floor((Math.max(az, bz) + r) / c);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const k = this.key(i, j); let a = this.m.get(k); if (!a) this.m.set(k, (a = [])); a.push(s);
    }
    return s;
  }
  query(x, z, r) {
    const c = this.c, out = new Set();
    for (let i = Math.floor((x - r) / c); i <= Math.floor((x + r) / c); i++)
      for (let j = Math.floor((z - r) / c); j <= Math.floor((z + r) / c); j++) {
        const a = this.m.get(this.key(i, j)); if (a) for (const s of a) out.add(s);
      }
    return out;
  }
  // The closest segment among those in the cells within r, or null.
  nearest(x, z, r) {
    const c = this.c; let best = null, bd = Infinity;
    for (let i = Math.floor((x - r) / c); i <= Math.floor((x + r) / c); i++)
      for (let j = Math.floor((z - r) / c); j <= Math.floor((z + r) / c); j++) {
        const a = this.m.get(this.key(i, j)); if (!a) continue;
        for (let k = 0; k < a.length; k++) {
          const s = a[k], dx = s.bx - s.ax, dz = s.bz - s.az, L = dx * dx + dz * dz, t = L > 0 ? Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L)) : 0, ex = x - s.ax - t * dx, ez = z - s.az - t * dz, d = ex * ex + ez * ez;
          if (d < bd) { bd = d; best = s; }
        }
      }
    return best;
  }
}

// Growable indexed geometry with compact attributes. Normals and colours take 4 bytes a point, the last one unused: Metal reads
// vertex data in steps of 4, and 3-byte steps make the browser keep a second, converted copy of every buffer.
class Geo {
  // Points and triangles go into pages, each half as large as all before it. One array that is copied each time it is full would leave
  // three times the size of the city behind for the browser to clear up, at the very moment that memory is shortest.
  constructor() { this.pages = []; this.nv = this.v0 = this.v1 = 0; this.tris = []; this.ni = this.i0 = this.i1 = 0; }
  v(x, y, z, nx, ny, nz, u, w, r = 1, g = 1, b = 1) {
    if (this.nv === this.v1) {
      const n = Math.max(64, this.nv >> 1); this.v0 = this.nv; this.v1 += n;
      this.pages.push({ p: (this.p = new Float32Array(n * 3)), n: (this.n = new Int8Array(n * 4)), uv: (this.uv = new Float32Array(n * 2)), c: (this.c = new Uint8Array(n * 4)) });
    }
    const id = this.nv++, k = id - this.v0;
    this.p[k * 3] = x; this.p[k * 3 + 1] = y; this.p[k * 3 + 2] = z;
    this.n[k * 4] = nx * 127; this.n[k * 4 + 1] = ny * 127; this.n[k * 4 + 2] = nz * 127;
    this.uv[k * 2] = u; this.uv[k * 2 + 1] = w;
    this.c[k * 4] = Math.min(255, r * 200); this.c[k * 4 + 1] = Math.min(255, g * 200); this.c[k * 4 + 2] = Math.min(255, b * 200); // 200 = 1.0, leaves headroom for light tints
    return id;
  }
  tri(a, b, c) {
    if (this.ni === this.i1) { const n = Math.max(43, Math.floor(this.ni / 6)) * 3; this.i0 = this.ni; this.i1 += n; this.tris.push((this.i = new Uint32Array(n))); }
    const k = this.ni - this.i0; this.i[k] = a; this.i[k + 1] = b; this.i[k + 2] = c; this.ni += 3;
  }
  // Quad given four corners [x,y,z] in order around the face, a normal, uvs [u0,u1,v0,v1] and bottom/top tints.
  quad(A, B, C, D, nrm, uv, cb = WHITE, ct = cb) {
    const [u0, u1, v0, v1] = uv, [nx, ny, nz] = nrm;
    const a = this.v(A[0], A[1], A[2], nx, ny, nz, u0, v0, cb[0], cb[1], cb[2]), b = this.v(B[0], B[1], B[2], nx, ny, nz, u1, v0, cb[0], cb[1], cb[2]);
    const c = this.v(C[0], C[1], C[2], nx, ny, nz, u1, v1, ct[0], ct[1], ct[2]), d = this.v(D[0], D[1], D[2], nx, ny, nz, u0, v1, ct[0], ct[1], ct[2]);
    // wind the triangles so they face along the normal
    const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = D[0] - A[0], vy = D[1] - A[1], vz = D[2] - A[2];
    if ((uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz >= 0) { this.tri(a, b, c); this.tri(a, c, d); } else { this.tri(a, c, b); this.tri(a, d, c); }
    return a;
  }
  mesh(mat) {
    if (!this.ni) return null;
    const m = new THREE.Mesh(pack([this]).get(this), mat); m.matrixAutoUpdate = false;
    return m;
  }
}
// Turns Geos into geometries, once only: their pages are let go, or a second copy of the city would stay in memory.
// Shapes that come into view together share their buffers, up to the 65,535 points that short triangle numbers can reach: a graphics
// card hands out memory in blocks of 16 KB, so thousands of small buffers take half as much again as they hold.
const LIMIT = 65535;
function pack(geos) {
  const out = new Map(), bins = [], own = new THREE.BufferGeometry();
  for (const g of geos.filter((g) => g.ni).sort((a, b) => b.nv - a.nv)) {
    let b = bins.find((b) => b.nv + g.nv <= LIMIT); if (!b) bins.push((b = { nv: 0, ni: 0, list: [] }));
    b.list.push(g); b.nv += g.nv; b.ni += g.ni;
  }
  for (const b of bins) {
    const p = new Float32Array(b.nv * 3), n = new Int8Array(b.nv * 4), uv = new Float32Array(b.nv * 2), c = new Uint8Array(b.nv * 4), idx = new (b.nv <= LIMIT ? Uint16Array : Uint32Array)(b.ni);
    const shared = { position: new THREE.BufferAttribute(p, 3), normal: inFours(n), uv: new THREE.BufferAttribute(uv, 2), color: inFours(c) }, index = new THREE.BufferAttribute(idx, 1);
    let v = 0, q = 0;
    for (const g of b.list) {
      let at = v, left = g.nv; for (const a of g.pages) { const m = Math.min(left, a.uv.length / 2); p.set(a.p.subarray(0, m * 3), at * 3); n.set(a.n.subarray(0, m * 4), at * 4); uv.set(a.uv.subarray(0, m * 2), at * 2); c.set(a.c.subarray(0, m * 4), at * 4); at += m; left -= m; Object.values(a).forEach(letGo); }
      at = q; left = g.ni; for (const a of g.tris) { const m = Math.min(left, a.length); for (let k = 0; k < m; k++) idx[at + k] = a[k] + v; at += m; left -= m; letGo(a); }
      const s = new THREE.BufferGeometry(); for (const k in shared) s.setAttribute(k, shared[k]);
      s.setIndex(index); s.setDrawRange(q, g.ni);
      own.setAttribute("position", new THREE.BufferAttribute(p.subarray(v * 3, (v + g.nv) * 3), 3)); own.computeBoundingSphere(); own.computeBoundingBox();
      s.boundingSphere = own.boundingSphere.clone(); s.boundingBox = own.boundingBox.clone(); out.set(g, s);
      v += g.nv; q += g.ni; g.pages = g.tris = g.p = g.n = g.uv = g.c = g.i = null;
    }
    freeAfterUpload(out.get(b.list[0]));
  }
  return out;
}
const inFours = (a) => new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(a, 4), 3, 0, true); // three values and one spare byte
const letGo = (a) => a.buffer.transfer?.(0); // hands the memory back at once; the browser's own clearing up can come a gigabyte later
function freeAfterUpload(g) { for (const a of [...Object.values(g.attributes), g.index]) if (a) (a.data ?? a).onUpload(function () { letGo(this.array); this.array = null; }); }
const WHITE = [1, 1, 1];
const UP = [0, 1, 0];

// ---------- materials ----------
export function makeMaterials() {
  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, ...o });
  const off = (f, u = f) => ({ polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: u });
  const facs = [0, 1, 2, 3].map((k) => relief(T.facade(k))), [shop, shopD] = relief(T.shops()), [court, courtD] = relief(T.courtyard()), [mans, mansD] = relief(T.mansard());
  const FD = [0.55, 0.4, 0.45, 0.3]; // depth of each facade type's relief, metres
  const K = 1.25; // vertex colours use 200/255 as "white"
  const col = (v) => new THREE.Color(v, v, v);
  const lit = { emissive: new THREE.Color(1, 1, 1), emissiveIntensity: 2.2 };
  // a photo-scanned material where one is available, else the painted one
  const ph = (name, unit, mix, painted, o) => { const p = photo(name, unit); return p ? antiTile(std({ ...p, roughness: 1, ...o }), mix) : std({ ...painted(), ...o }); };
  const road = scan("asphalt", T.asphalt, 2.4);
  const m = {
    ...terraceMaterials(),
    ...frontMaterials(),
    vitrine: std({ ...shopAtlas(), color: col(K), roughness: 0.35, ...lit }),
    trim: std({ color: col(K), roughness: 0.74 }), csStone: ph("plaster", 3, false, T.plaster, { color: new THREE.Color(K * 2.2, K * 2.45, K * 2.8) }), // csStone: parapets of the Champs-Élysées
    yard: std({ ...T.yard(), color: col(K) }),
    asphalt: street(std({ color: col(K), ...off(-1) }), "road", road, { albedo: 0.112, bumps: 1.5 }),
    cobble: ph("setts", 2.4, false, T.cobble, { color: col(K), ...off(-1) }),
    sidewalk: street(std({ color: col(K), ...off(-2) }), "walk", scan("sidewalk", T.sidewalk, 3), { albedo: 0.155 }),
    champs: street(std({ color: col(K), ...off(-2) }), "champs", scan("sidewalk", T.sidewalk, 3), { albedo: 0.155 }), // pavements of the Champs-Élysées
    slabs: ph("slabs", 2.4, false, T.sidewalk, { color: col(K * 1.1), ...off(-2) }),
    gravel: ph("gravel", 3, true, T.yard, { color: col(K * 1.05), ...off(-2) }),
    granite: street(std({ ...T.granite(), color: col(K), ...off(-3) }), "granite"),
    gutter: street(std({ ...T.gutter(), color: col(K), ...off(-3) }), "gutter"),
    grass: ph("grass", 5, true, T.grass, { color: col(K), ...off(-2) }),
    paint: street(std({ color: col(K), alphaTest: 0.35, alphaToCoverage: true, ...off(-5) }), "paint", road, { albedo: 0.112 }),
    ...Object.fromEntries(facs.map(([t, d], k) => ["fac" + k, deep(std({ ...t, color: col(K), ...lit }), d, FD[k])])),
    shop: deep(std({ ...shop, color: col(K), ...lit }), shopD, 0.45), court: deep(std({ ...court, color: col(K), ...lit }), courtD, 0.3),
    plaster: ph("plaster", 6.3, false, T.plaster, { color: col(K) }),
    stone: ph("blocks", 4, false, T.stone, { color: col(K * 1.05) }),
    mansard: deep(std({ ...mans, color: col(K), metalness: 0.35, ...lit }), mansD, 0.5),
    zinc: std({ ...T.zinc(), color: col(K), metalness: 0.35, side: THREE.DoubleSide }),
    railing: thinIron(std({ map: T.railing(), color: col(K), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.4 }), "railing", 0.4),
    fence: thinIron(std({ map: T.fence(), color: col(K), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.4 }), "fence", 0.3),
    lattice: std({ map: T.lattice(), color: col(K), alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.3 }),
    water: new THREE.MeshStandardMaterial({ color: 0x1f2c2e, roughness: 0.12, metalness: 0.0, envMapIntensity: 1.6 }),
    lantern: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.1, 1.85, 0.82) }),
    bronze: new THREE.MeshStandardMaterial({ vertexColors: true, color: col(K), roughness: 0.45, metalness: 0.85, envMapIntensity: 1.2 }),
    gilt: new THREE.MeshStandardMaterial({ vertexColors: true, color: col(K), roughness: 0.28, metalness: 1, envMapIntensity: 1.8 }),
    pyramid: new THREE.MeshStandardMaterial({ map: T.pyramidGlass(), transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.04, metalness: 0.6, envMapIntensity: 2.2 }),
  };
  // thin ironwork stays visible far away: the further the texture is shrunk, the more opaque its bars count
  m.lattice.userData.hookKey = "lat";
  m.lattice.userData.hook = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <alphatest_fragment>", `{ vec2 dd = fwidth(vMapUv * 256.0); float lod = max(0.0, log2(max(dd.x, dd.y))); diffuseColor.a = clamp(diffuseColor.a * (1.0 + lod * 0.7), 0.0, 1.0); }
    #include <alphatest_fragment>`); };
  m.lattice.onBeforeCompile = m.lattice.userData.hook; m.lattice.customProgramCacheKey = () => "lat";
  for (const k of ["slabs", "gravel", "cobble", "granite", "grass", "yard", "plaster", "stone", "fac0", "fac1", "fac2", "fac3", "shop", "court", "mansard", "zinc"]) m[k].normalScale = new THREE.Vector2(1, 1);
  m.glass = [m.fac0, m.fac1, m.fac2, m.fac3, m.shop, m.court, m.mansard]; // their dark panes mirror the sky
  for (const g of m.glass) g.envMapIntensity = 1.5;
  return m;
}
// which materials cast / receive shadows
const FARCAST = new Set(["fac0", "fac1", "fac2", "fac3", "court", "plaster", "stone", "mansard", "zinc", "limestone", "opStone", "arcStone", "lvStone", "scStone", "mtStone", "ccStone", "frStone", "prSteel"]); // walls and roofs: the only things whose shadows matter far away
const DETAIL = new Set(["granite", "gutter", "paint", "railing", "fence", "frBars", "frSign"]);
const CAST = new Set(["mrPlain", "brPaint", "vdBronze", "prSteel", "prBead", "arcStone", "gaCrazy", "gaCourse", "gaHedge", "mrFlood", "canopy", "limestone", "opStone", "opPlain", "opGilt", "lvStone", "lvPlain", "lvMetal", "scStone", "scPlain", "scTile", "mtTile", "mtStone", "mtRender", "ccStone", "ccPlain", "ccBand", "ccGlyph", "ccBronze", "ccGold", "fac0", "fac1", "fac2", "fac3", "shop", "court", "plaster", "stone", "mansard", "zinc", "bronze", "gilt", "vitrine", "trim", "valance"]);
CAST.add("eggPlain").add("eggPaint");

const BAY = 3.2, SHOP = 4.3, MANS = 3.3, KERB = 0.15, MAXE = 12;

// ---------- the world ----------
export async function buildWorld(scene, D, roads, mats, onProgress) {
  const W = { colliders: new Grid(16), roadGrid: new Grid(24), mats, lifts: new Map(), box: D.box.map((v) => v / 100) };
  const tick = async (msg) => { onProgress(msg); await breathe(); };
  const [bx0, bz0, bx1, bz1] = W.box;
  W.bounds = { minx: bx0, maxx: bx1, minz: bz0, maxz: bz1 };

  // chunks of merged geometry, for culling
  const CS = 256, chunks = new Map();
  const geo = (x, z, key) => {
    const k = Math.floor(x / CS) * 4096 + Math.floor(z / CS);
    let c = chunks.get(k); if (!c) chunks.set(k, (c = {}));
    return c[key] || (c[key] = new Geo());
  };

  // ---- streets: lookup grid, surface type ----
  // Streets that were still paved with granite setts in 1976 (best guess, to be checked against the film).
  const SETTS = ["avenue des champs elysees", "place vendome", "place de la concorde", "place charles de gaulle", "place du carrousel", "rue de rohan", "rue norvins", "place du tertre", "rue saint eleuthere", "rue azais", "rue lepic", "avenue junot", "rue du mont cenis", "rue des saules", "rue cortot", "rue saint rustique", "rue du calvaire", "rue poulbot", "rue gabrielle", "rue ravignan", "rue de l'abreuvoir", "rue girardon", "rue du chevalier de la barre", "rue du cardinal guibert", "parvis du sacre coeur", "place marcel ayme", "rue saint vincent", "rue du cardinal dubois", "cours la reine", "place de l'opera"];
  for (const r of roads) {
    r.cobble = r.sett || SETTS.some((s) => r.name.includes(s));
    for (let i = 0; i < r.pts.length - 1; i++) W.roadGrid.addSeg(r.pts[i][0], r.pts[i][1], r.pts[i + 1][0], r.pts[i + 1][1], r);
  }
  W.nearestRoad = (x, z, maxR = 240) => {
    for (let rad = 30; rad <= maxR; rad *= 2) {
      const s = W.roadGrid.nearest(x, z, rad); if (!s) continue;
      const [d, cx, cz] = segDist(x, z, s.ax, s.az, s.bx, s.bz);
      return { d, x: cx, z: cz, heading: Math.atan2(s.bx - s.ax, -(s.bz - s.az)), road: s.data };
    }
    return null;
  };
  const cobbleAt = (x, z) => { const s = W.roadGrid.nearest(x, z, 30); return !!s && s.data.cobble; };

  // ---- passages under buildings ----
  const allPassages = D.passages.map((p) => ({ a: [p[0] / 100, p[1] / 100], b: [p[2] / 100, p[3] / 100], w: p[4] / 100 }));
  const louvre = louvreFrame(allPassages);
  const passages = louvre ? allPassages.filter(p => !louvre.inside(p.a) || !louvre.inside(p.b)) : allPassages;
  const passGrid = new Grid(40);
  for (const p of passages) passGrid.addSeg(p.a[0], p.a[1], p.b[0], p.b[1], p, p.w);
  // intervals [s0, s1] along wall a->q that a passage cuts open
  function openings(a, q, L) {
    const out = [];
    for (const s of passGrid.query((a[0] + q[0]) / 2, (a[1] + q[1]) / 2, L / 2 + 2)) {
      const p = s.data, dx = q[0] - a[0], dz = q[1] - a[1], ex = p.b[0] - p.a[0], ez = p.b[1] - p.a[1], den = dx * ez - dz * ex;
      if (Math.abs(den) < 1e-6) continue;
      const t = ((p.a[0] - a[0]) * ez - (p.a[1] - a[1]) * ex) / den, u = ((p.a[0] - a[0]) * dz - (p.a[1] - a[1]) * dx) / den;
      if (u < -0.05 || u > 1.05) continue;
      const sin = Math.abs(den) / (L * Math.hypot(ex, ez)), half = p.w / 2 / Math.max(0.35, sin), c = t * L;
      if (c + half < 0 || c - half > L) continue;
      out.push([Math.max(0, c - half), Math.min(L, c + half)]);
    }
    return out.sort((x, y) => x[0] - y[0]);
  }

  // ---------- ground surfaces ----------
  // Triangulate a polygon, split long edges so the surface can follow the terrain, and emit it.
  // Streets are drawn in flat pieces up to 12 m long: where the ground bends they lie up to 20 cm above or below the height the physics uses. The car seen from
  // outside stands on the road one sees (W.drawnAt; src/ride.js): while loading, only the coarse triangles are noted; W.drawnNear splits those round the car once more, a few for each picture.
  const outlines = new Grid(80), far = 45; let skin = new Grid(12), kept = 0, last = null, todo = [], fresh = true;
  const ghost = { h: [], v(x, y) { return this.h.push(y) - 1; }, tri() {} }; // stands in for the picture while splitting
  const note = (vs, tris, level, ...more) => { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; const p = new Float64Array(vs.length * 2); vs.forEach(([x, z], i) => { p[i * 2] = x; p[i * 2 + 1] = z; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }); outlines.addSeg(x0, z0, x1, z1, { p, t: new Uint32Array(tris.flat()), level, more, done: null, bits: new Set() }); };
  const flat = (P, H, lift) => { // pieces more than 1.5 cm out are kept
    let out = 0; for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; out = Math.max(out, Math.abs(terrain((P[i][0] + P[j][0]) / 2, (P[i][1] + P[j][1]) / 2) + lift - (H[i] + H[j]) / 2)); } if (out < 0.015 || out > 0.8) return;
    const x = P.map((p) => p[0]), z = P.map((p) => p[1]); skin.addSeg(Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z), { P, H, lift }); kept++;
  };
  W.drawnNear = (x, z) => {
    const t0 = performance.now(), off = (x0, z0, x1, z1) => Math.max(x0 - x, x - x1, z0 - z, z - z1, 0), moved = last ? Math.hypot(x - last[0], z - last[1]) : 1e9, away = (v) => off(Math.min(v[0][0], v[1][0], v[2][0]), Math.min(v[0][1], v[1][1], v[2][1]), Math.max(v[0][0], v[1][0], v[2][0]), Math.max(v[0][1], v[1][1], v[2][1]));
    if (moved > 8) { // look again which triangles are near, the nearest last in the list
      last = [x, z]; fresh = moved > 30; todo = []; if (kept > 60000) { skin = new Grid(12); kept = 0; for (const l of outlines.m.values()) for (const s of l) { s.data.done = null; s.data.bits.clear(); } }
      for (const s of outlines.query(x, z, far)) { const { p, t } = s.data; if (off(s.ax, s.az, s.bx, s.bz) > far) continue; const done = (s.data.done ||= new Uint8Array(t.length / 3));
        for (let i = 0; i < done.length; i++) { if (done[i]) continue; const a = t[i * 3] * 2, b = t[i * 3 + 1] * 2, c = t[i * 3 + 2] * 2, d = off(Math.min(p[a], p[b], p[c]), Math.min(p[a + 1], p[b + 1], p[c + 1]), Math.max(p[a], p[b], p[c]), Math.max(p[a + 1], p[b + 1], p[c + 1])); if (d < far) todo.push({ q: s.data, i, d, v: [[p[a], p[a + 1]], [p[b], p[b + 1]], [p[c], p[c + 1]]] }); }
        for (const v of s.data.bits) { const d = away(v); if (d < far) todo.push({ q: s.data, i: -1, d, v }); } }
      todo.sort((a, b) => b.d - a.d);
    }
    while (todo.length) {
      const { q, i, d, v } = todo.pop(); if (i < 0 ? !q.bits.delete(v) : q.done[i]) continue; if (i >= 0) q.done[i] = 1;
      const big = Math.max(...v.map((a, k) => Math.hypot(a[0] - v[(k + 1) % 3][0], a[1] - v[(k + 1) % 3][1]))) > 30, bits = surface(null, ...q.more, { level: q.level, vs: v, big }); ghost.h.length = 0;
      if (big) for (const v of bits) { q.bits.add(v); const d = away(v); if (d < far) { let k = todo.length; while (k && todo[k - 1].d < d) k--; todo.splice(k, 0, { q, i: -1, d, v }); } } // a long one: one cut at a time, and only what is near
      if (performance.now() - t0 > (fresh && d < 6 ? 60 : 1)) break;
    }
  };
  W.drawnAt = (x, z, y, up) => { // y: the true height there, up: how much of it is pavement; the answer never strays far from it
    let top = -1e9; for (const { data: { P: [a, b, c], H, lift } } of skin.query(x, z, 0)) { if (Math.abs(lift - up) > 0.07) continue; const d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]), u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (z - a[1])) / d, v = ((b[0] - a[0]) * (z - a[1]) - (x - a[0]) * (b[1] - a[1])) / d;
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001) top = Math.max(top, H[0] + (H[1] - H[0]) * u + (H[2] - H[0]) * v); }
    return Math.abs(top - y) < 0.4 ? top : y;
  };
  function surface(rings, lift, pick, uvScale, tint = WHITE, below = null, part = null) { // part: one coarse triangle, only to learn its heights (W.drawnNear)
    let tris = [[0, 1, 2]], vs = part?.vs;
    if (!part) {
    rings = openStairs(rings); // metro stairs of Place Pigalle
    const contour = rings[0].map((p) => new THREE.Vector2(p[0], p[1])), holes = rings.slice(1).map((r) => r.map((p) => new THREE.Vector2(p[0], p[1])));
    try { tris = THREE.ShapeUtils.triangulateShape(contour, holes); } catch { return; }
    vs = [].concat(...rings);
    }
    const own = vs.length;
    const mid = new Map();
    const midpoint = (a, b) => { const k = a < b ? a * 1e6 + b : b * 1e6 + a; let m = mid.get(k); if (m === undefined) { m = vs.length; vs.push([(vs[a][0] + vs[b][0]) / 2, (vs[a][1] + vs[b][1]) / 2]); mid.set(k, m); } return m; };
    const long = (a, b) => { const l = (vs[a][0] - vs[b][0]) ** 2 + (vs[a][1] - vs[b][1]) ** 2; return l > MAXE * MAXE || (l > 9 && quayDistance((vs[a][0] + vs[b][0]) / 2, (vs[a][1] + vs[b][1]) / 2) < 2 + Math.sqrt(l) / 2) || (l > 2 && Math.abs(cliffDistance((vs[a][0] + vs[b][0]) / 2, (vs[a][1] + vs[b][1]) / 2)) < 8); };
    const out = [], stack = tris.map((t) => [t[0], t[1], t[2]]);
    while (stack.length) {
      if (part?.big && stack.length > 1) return stack.map((t) => t.map((i) => vs[i]));
      const [a, b, c] = stack.pop();
      const ab = long(a, b), bc = long(b, c), ca = long(c, a), n = ab + bc + ca;
      if (!n) { out.push(a, b, c); continue; }
      if (n === 3) { const x = midpoint(a, b), y = midpoint(b, c), z = midpoint(c, a); stack.push([a, x, z], [x, b, y], [z, y, c], [x, y, z]); }
      else if (n === 1) { if (ab) { const x = midpoint(a, b); stack.push([a, x, c], [x, b, c]); } else if (bc) { const x = midpoint(b, c); stack.push([a, b, x], [a, x, c]); } else { const x = midpoint(c, a); stack.push([a, b, x], [x, b, c]); } }
      else { // two long edges
        if (!ab) { const x = midpoint(b, c), y = midpoint(c, a); stack.push([y, x, c], [a, b, x], [a, x, y]); }
        else if (!bc) { const x = midpoint(c, a), y = midpoint(a, b); stack.push([a, y, x], [y, b, c], [y, c, x]); }
        else { const x = midpoint(a, b), y = midpoint(b, c); stack.push([x, b, y], [a, x, y], [a, y, c]); }
      }
    }
    if (pick === "sidewalk" && vs.some((p) => onAvenue(p[0], p[1], 50))) pick = (x, z) => (onAvenue(x, z, 50) ? "champs" : "sidewalk");
    const idx = new Map(), level = part ? part.level : quayLevel(out.map((i) => vs[i])); if (!part) note(vs.slice(0, own), tris, level, lift, pick, uvScale, tint, below); // (geo, vertex) -> index
    for (let t = 0; t < out.length; t += 3) {
      const a = vs[out[t]], b = vs[out[t + 1]], c = vs[out[t + 2]], cx = (a[0] + b[0] + c[0]) / 3, cz = (a[1] + b[1] + c[1]) / 3;
      if (Math.abs(cliffDistance(cx, cz)) < 2) { const d = [a, b, c].map((p) => cliffDistance(p[0], p[1])); if (Math.min(...d) < 0 && Math.max(...d) > 0) continue; } // no slope across a wall
      const key = typeof pick === "string" || part ? pick : pick(cx, cz), g = part ? ghost : geo(cx, cz, key);
      if (level && quayDistance(cx, cz) < (level < 0 ? 40 : 9)) { // beside a quay wall: each surveyed surface belongs to the street above, or to the bank below
        const T = [a, b, c].map((p) => ({ p, d: quayCut(p[0], p[1]) })), o = [], cut = level === 1 && T.some((q) => q.d < -0.02);
        for (let i = 0; i < 3; i++) { const A = T[i], B = T[(i + 1) % 3]; if (!cut || A.d >= 0) o.push(A.p); if (cut && A.d * B.d < 0) { const q = A.d / (A.d - B.d); o.push([A.p[0] + (B.p[0] - A.p[0]) * q, A.p[1] + (B.p[1] - A.p[1]) * q]); } }
        if (o.length < 3) continue; const ids = o.map((p) => g.v(p[0], quayHeight(p[0], p[1], level) + lift, p[1], 0, 1, 0, p[0] / uvScale, p[1] / uvScale, tint[0], tint[1], tint[2])), up = (o[1][1] - o[0][1]) * (o[2][0] - o[0][0]) - (o[1][0] - o[0][0]) * (o[2][1] - o[0][1]) >= 0;
        if (part) { const H = o.map((p) => quayHeight(p[0], p[1], level) + lift); for (let i = 1; i + 1 < o.length; i++) flat([o[0], o[i], o[i + 1]], [H[0], H[i], H[i + 1]], lift); }
        for (let i = 1; i + 1 < o.length; i++) if (up) g.tri(ids[0], ids[i], ids[i + 1]); else g.tri(ids[0], ids[i + 1], ids[i]);
        continue;
      }
      let m = idx.get(g); if (!m) idx.set(g, (m = new Map()));
      const id = [0, 1, 2].map((k) => { const vi = out[t + k]; let i = m.get(vi); if (i === undefined) { const p = vs[vi]; i = g.v(p[0], (concordeDeck(p[0], p[1]) ?? (below && below(p[0], p[1]) ? ground(p[0], p[1]) : terrain(p[0], p[1]))) + lift, p[1], 0, 1, 0, p[0] / uvScale, p[1] / uvScale, tint[0], tint[1], tint[2]); m.set(vi, i); } return i; });
      if (part) { if (!below) flat([a, b, c], id.map((k) => g.h[k]), lift); continue; }
      // face up
      const ux = b[0] - a[0], uz = b[1] - a[1], vx = c[0] - a[0], vz = c[1] - a[1];
      if (uz * vx - ux * vz >= 0) g.tri(id[0], id[1], id[2]); else g.tri(id[0], id[2], id[1]);
    }
    return level;
  }
  // points along a->b so that no piece is longer than MAXE (same midpoints as the surface split)
  function splitEdge(a, b, out = [a]) {
    if ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 > MAXE * MAXE) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; splitEdge(a, m, out); splitEdge(m, b, out); } else out.push(b);
    return out;
  }
  const gateList = []; { const g = (D.garden && D.garden.gates) || []; for (let i = 0; i < g.length; i += 2) gateList.push([g[i] / 100, g[i + 1] / 100]); }
  const nearGate = (x, z) => gateList.some((q) => Math.hypot(q[0] - x, q[1] - z) < 5);
  const liftGrid = new Grid(24);
  W.opera = { walls: [], lamps: [] }; for (let i = 0; i < D.lamps.length; i += 4) { const x = D.lamps[i] / 100, z = D.lamps[i + 1] / 100; if (operaGround(x, z) && D.lamps[i + 3] === 0 && D.lamps[i + 2] === 50) W.opera.lamps.push([x, z]); }
  prepareFronts(); W.generic = []; W.kerbs = new Grid(24); // pavement kerbs (road side normal nx, nz), for gutter water and people (src/life.js)
  function raised(polys, key, lift, tint, keepKerbs = false) {
    for (const p of polys) {
      const rings = p.r.map(unflat);
      const bank = surface(rings, lift, key, 3, tint) === -1; // on the low quay, which passes under the bridges
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const q of rings[0]) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
      liftGrid.addSeg(x0, z0, x1, z1, { rings, lift, bank });
      if (!p.k) continue;
      const r = rings[0];
      for (let i = 0; i < r.length; i++) {
        const f = p.k[i]; if (f === "0") continue;
        if (lowKerb(r[i], r[(i + 1) % r.length])) continue;
        const a = r[i], b = r[(i + 1) % r.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.05) continue;
        const nx = dz / L, nz = -dx / L, pts = splitEdge(a, b);
        let s = hash(i * 7 + Math.round(a[0] * 10)) * 4;
        for (let k = 0; k < pts.length - 1; k++) {
          const u = pts[k], v = pts[k + 1], l = Math.hypot(v[0] - u[0], v[1] - u[1]), hu = terrain(u[0], u[1]), hv = terrain(v[0], v[1]), mx = (u[0] + v[0]) / 2, mz = (u[1] + v[1]) / 2;
          if (f === "1") { // kerb stone face and top, and the gutter beside it
            if (keepKerbs && l > 0.5) W.kerbs.addSeg(u[0], u[1], v[0], v[1], { nx, nz, len: l });
            const gk = geo(mx, mz, "granite");
            gk.quad([u[0], hu - 0.02, u[1]], [v[0], hv - 0.02, v[1]], [v[0], hv + lift, v[1]], [u[0], hu + lift, u[1]], [nx, 0, nz], [s, s + l, 0, 0.16], [0.8, 0.8, 0.8], WHITE);
            gk.quad([u[0], hu + lift + 0.004, u[1]], [v[0], hv + lift + 0.004, v[1]], [v[0] - nx * 0.3, hv + lift + 0.004, v[1] - nz * 0.3], [u[0] - nx * 0.3, hu + lift + 0.004, u[1] - nz * 0.3], UP, [s, s + l, 0.2, 0.5]);
            geo(mx, mz, "gutter").quad([u[0], hu + 0.012, u[1]], [v[0], hv + 0.012, v[1]], [v[0] + nx * 0.42, hv + 0.012, v[1] + nz * 0.42], [u[0] + nx * 0.42, hu + 0.012, u[1] + nz * 0.42], UP, [s, s + l, 0, 0.42]);
          } else if ((f === "2" || f === "3") && (nearGate(mx, mz) || parkOpen(mx, mz) || caulaincourtEdge(mx, mz) || passeWall(mx, mz) || operaEdge(mx, mz) || arcadesEdge(mx, mz) || gapEdge(mx, mz) || frontEdge(mx, mz))) { // an open gate (Jardin du Luxembourg), or the Tuileries, which has its own
          } else if ((f === "2" || f === "3") && (royalEdge(mx, mz) || farEdge(mx, mz) || rochEdge(mx, mz) || cornerScrap(mx, mz) || madeleineEdge(mx, mz) || breteuilEdge(mx, mz) || rivoliStub(mx, mz))) { // src/palais-royal.js
          } else if ((f === "2" || f === "3") && (palaisEdge(mx, mz) || petitEdge(mx, mz))) { if ((palaisEdge(mx, mz) || petitEdge(mx, mz)) === 2) { (W.palais ??= { edges: [] }).edges.push([u, v]); W.colliders.addSeg(u[0], u[1], v[0], v[1], "wall"); } // src/grand-palais.js
          } else if ((f === "2" || f === "3") && triniteEdge(mx, mz)) { (W.trinite ??= { edges: [] }).edges.push([u, v]); // stone balustrade: src/trinite-square.js
          } else if (f === "2" && !sacreFenced(mx, mz) && !pierreRailing(mx, mz) && !louvreRailing(mx, mz)) { // private ground: garden wall, sometimes with a railing on top
            if (operaGround(mx, mz)) W.opera.walls.push([u, v]); else { // src/garnier.js draws its own balustrade
            const hw = 1.1 + 1.4 * (hash(Math.round(a[0] / 30) * 31 + Math.round(a[1] / 30)) > 0.45 ? 1 : 0.0), gk = geo(mx, mz, "plaster"), t2 = [0.86, 0.84, 0.8];
            gk.quad([u[0], hu + lift - 0.1, u[1]], [v[0], hv + lift - 0.1, v[1]], [v[0], hv + lift + hw, v[1]], [u[0], hu + lift + hw, u[1]], [-nx, 0, -nz], [s / 6.4, (s + l) / 6.4, 0, hw / 6.2], [0.6, 0.58, 0.55], t2);
            gk.quad([u[0] + nx * 0.25, hu + lift + hw, u[1] + nz * 0.25], [v[0] + nx * 0.25, hv + lift + hw, v[1] + nz * 0.25], [v[0], hv + lift + hw, v[1]], [u[0], hu + lift + hw, u[1]], UP, [s / 6.4, (s + l) / 6.4, 0, 0.05], t2);
            if (hw < 2) geo(mx, mz, "fence").quad([u[0], hu + lift + hw, u[1]], [v[0], hv + lift + hw, v[1]], [v[0], hv + lift + hw + 1.3, v[1]], [u[0], hu + lift + hw + 1.3, u[1]], [-nx, 0, -nz], [s / 1.5, (s + l) / 1.5, 0, 0.87]);
            }
            W.colliders.addSeg(u[0], u[1], v[0], v[1], "wall");
          } else if (f === "3" || f === "2") { // park, or the churchyard of the Sacré-Cœur: iron railing on a low stone kerb
            geo(mx, mz, "stone").quad([u[0], hu + lift - 0.1, u[1]], [v[0], hv + lift - 0.1, v[1]], [v[0], hv + lift + 0.35, v[1]], [u[0], hu + lift + 0.35, u[1]], [-nx, 0, -nz], [s / 4, (s + l) / 4, 0, 0.11], [0.7, 0.7, 0.7], WHITE);
            geo(mx, mz, "fence").quad([u[0], hu + lift + 0.35, u[1]], [v[0], hv + lift + 0.35, v[1]], [v[0], hv + lift + 1.85, v[1]], [u[0], hu + lift + 1.85, u[1]], [-nx, 0, -nz], [s / 1.5, (s + l) / 1.5, 0, 1]);
            W.colliders.addSeg(u[0], u[1], v[0], v[1], "wall");
          }
          s += l;
        }
      }
    }
  }

  wearMap(D, roads);
  Object.assign(mats, tunnelMaterials()); mats.pool = poolMaterial(); mats.jet = jetMaterial(); mats.flag = flagMaterial();
  await tick("Laying the streets…");
  const parkLawns = parkGround(surface, mats);
  for (const p of D.surf.ch) surface(p.r.map(unflat), 0, parkSurface(unflat(p.r[0])) ? "slabs" : (x, z) => (cobbleAt(x, z) || underSplay(x, z) || onAvenue(x, z, 13.5) ? "cobble" : "asphalt"), 2.4);
  for (const p of D.surf.am) surface(p.r.map(unflat), 0.01, "cobble", 2.4);
  await tick("Laying the pavements…");
  const inVendome = (p) => { const r = unflat(p.r[0]), n = r.filter((q) => vendomeSquare(q[0], q[1], 1.5)).length; return n > r.length * 0.6; }; // paved all over in one kind of sett, with hardly a kerb
  raised(D.surf.tr.filter((p) => !inVendome(p)), "sidewalk", KERB, WHITE, true); raised(D.surf.tr.filter(inVendome), "cobble", 0.05, WHITE);
  const setts = (p) => { const r = unflat(p.r[0]), [x, z] = r.reduce((a, q) => [a[0] + q[0] / r.length, a[1] + q[1] / r.length], [0, 0]); return r.length === 12 && tertreSquare(x, z); }; // the middle of Place du Tertre is paved in setts
  const royal = (p) => unflat(p.r[0]).length > 12 && inVendome(p); // the two halves of Place Vendôme; the small one is the yard of its column
  raised(D.surf.tp.filter((p) => !setts(p) && !royal(p)), "sidewalk", KERB, [1.06, 1.04, 0.98]); raised(D.surf.tp.filter(royal), "cobble", 0.05, WHITE); raised(D.surf.tp.filter(setts), "cobble", KERB, [1, 1, 1]);
  for (const r of frontStrips()) surface([r], KERB - 0.03, "sidewalk", 3);
  raised(D.surf.il, "sidewalk", KERB, [1.12, 1.12, 1.1]);
  raised(D.surf.es, "sidewalk", KERB, [0.95, 0.93, 0.9]);
  raised(D.surf.ra.filter((p) => !wellRamp(unflat(p.r[0]))), "sidewalk", KERB, [0.8, 0.8, 0.8]);
  for (const p of D.surf.ev) { const rs = p.r.map(unflat), park = parkSurface(rs[0]), basin = triniteHole(rs[0]); if (basin) rs.push(basin); surface(rs, park ? 0.03 : 0.05, park ? "sand" : "grass", park ? 3 : 5, WHITE, caulaincourtDeck); }

  for (const p of D.surf.pl || []) surface(p.r.map(unflat), 0.02, "slabs", 2.4); // paved courts
  if (D.garden) { // Jardin du Luxembourg: gravel walks everywhere, lawns and beds on top
    for (const rs of D.garden.gravel) surface(rs.map(unflat), 0.03, "gravel", 3);
    for (const rs of D.garden.lawn) surface(rs.map(unflat), 0.07, "grass", 5);
  }
  // height of the pavement above the roadway at a point (0 on the roadway)
  W.liftAt = (x, z) => {
    for (const s of liftGrid.query(x, z, 0.1)) { if (x < s.ax || x > s.bx || z < s.az || z > s.bz) continue; const rs = s.data.rings; if (s.data.bank && quaySide(x, z) < 1e8 && quaySide(x, z) > 0) continue; if (pointInRing(x, z, rs[0]) && !rs.slice(1).some((r) => pointInRing(x, z, r))) return s.data.lift; }
    return 0;
  };

  // ---- streets outside the City of Paris survey: a plain strip of road ----
  for (const r of roads) {
    if (!r.ribbon) continue;
    const hw = r.w / 2, key = r.cobble ? "cobble" : "asphalt";
    for (let i = 0; i < r.pts.length - 1; i++) {
      const pts = splitEdge(r.pts[i], r.pts[i + 1]);
      for (let k = 0; k < pts.length - 1; k++) {
        const a = pts[k], b = pts[k + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = (-dz / L) * hw, nz = (dx / L) * hw, ya = terrain(a[0], a[1]) + 0.03, yb = terrain(b[0], b[1]) + 0.03;
        geo(a[0], a[1], key).quad([a[0] + nx, ya, a[1] + nz], [b[0] + nx, yb, b[1] + nz], [b[0] - nx, yb, b[1] - nz], [a[0] - nx, ya, a[1] - nz], UP, [0, L / 4, 0, r.w / 4]);
      }
    }
    for (const p of r.pts) { // round the joints
      const y = terrain(p[0], p[1]) + 0.028, g = geo(p[0], p[1], key), c = g.v(p[0], y, p[1], 0, 1, 0, p[0] / 4, p[1] / 4);
      let prev = -1, first = -1;
      for (let k = 0; k <= 10; k++) { const an = (k / 10) * Math.PI * 2, x = p[0] + Math.cos(an) * hw, z = p[1] + Math.sin(an) * hw, v = g.v(x, y, z, 0, 1, 0, x / 4, z / 4); if (prev >= 0) g.tri(c, v, prev); else first = v; prev = v; }
      void first;
    }
  }

  // ---- lane markings ----
  await tick("Painting the road markings…");
  for (const r of roads) {
    if (r.cobble || r.ribbon || r.ped || r.w < 8.4 || r.lvl !== 0 || r.kind === 2) continue;
    const lanes = Math.max(2, Math.round((r.w - (r.w > 9.5 ? 4 : 0)) / 3.3)), offs = [];
    if (r.oneway) for (let k = 1; k < lanes; k++) offs.push((k / lanes - 0.5) * (r.w - (r.w > 9.5 ? 4 : 0)));
    else { offs.push(0); if (lanes >= 4) offs.push(-(r.w - 4) / 4, (r.w - 4) / 4); }
    let acc = 0; const total = r.pts.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - r.pts[i - 1][0], p[1] - r.pts[i - 1][1]) : 0), 0);
    for (let i = 0; i < r.pts.length - 1; i++) {
      const a = r.pts[i], b = r.pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.01) continue;
      const ux = dx / L, uz = dz / L;
      for (let s = Math.ceil(acc / 13) * 13 - acc; s < L; s += 13) {
        const at = acc + s; if (at < 11 || at > total - 14) continue;
        const e = Math.min(L, s + 3);
        for (const o of offs) {
          const x0 = a[0] + ux * s - uz * o, z0 = a[1] + uz * s + ux * o, x1 = a[0] + ux * e - uz * o, z1 = a[1] + uz * e + ux * o, y0 = terrain(x0, z0) + 0.025, y1 = terrain(x1, z1) + 0.025, w = 0.07; if (onAvenue(x0, z0) || onAvenue(x1, z1)) continue; // cobbled all over
          geo(x0, z0, "paint").quad([x0 - uz * w, y0, z0 + ux * w], [x1 - uz * w, y1, z1 + ux * w], [x1 + uz * w, y1, z1 - ux * w], [x0 + uz * w, y0, z0 - ux * w], UP, [0, 1.5, 0, 0.1]);
        }
      }
      acc += L;
    }
  }
  // ---- pedestrian crossings: one stripe every metre across the street ----
  for (let i = 0; i < D.zebra.length; i += 5) {
    const cx = D.zebra[i] / 100, cz = D.zebra[i + 1] / 100, an = D.zebra[i + 2] / 1000, al = D.zebra[i + 3] / 100, ac = D.zebra[i + 4] / 100;
    const ux = Math.cos(an), uz = Math.sin(an), vx = -uz, vz = ux, n = Math.max(1, Math.floor(ac / 1.0)), g = geo(cx, cz, "paint");
    for (let k = 0; k < n; k++) {
      const v0 = -ac / 2 + (ac - n * 1.0) / 2 + k * 1.0 + 0.25, v1 = v0 + 0.5, h = al / 2;
      const P = (u, v) => { const x = cx + ux * u + vx * v, z = cz + uz * u + vz * v; return [x, terrain(x, z) + 0.022, z]; };
      g.quad(P(-h, v0), P(h, v0), P(h, v1), P(-h, v1), UP, [k * 0.37, k * 0.37 + al / 2, 0, 0.25]);
    }
  }

  // ---------- buildings ----------
  await tick("Raising the buildings…");
  const TINTS = [[1, 0.98, 0.94], [0.9, 0.88, 0.85], [0.8, 0.79, 0.77], [0.96, 0.93, 0.86], [0.85, 0.84, 0.8], [1.04, 1.0, 0.93], [0.74, 0.73, 0.72], [0.92, 0.9, 0.84]];
  const SACRE = project(48.8867, 2.3431);
  trimMoulin(D, unflat); trimGalette(D); trimOpera(D); gapTree(D);
  // street walls near Lelouch's road that nobody has recorded: a plain front of their age instead of the painted city wall (src/street-front.js)
  const nearRoute = routeSide(45);
  const PLAIN = plainBuildings(D); // fronts repainted whole by businesses.js: no generic ledges or balconies
  let nb = 0; W.pyramids = [];
  correctHeights(D.bld, unflat, terrain, lowBlock);
  for (const b of D.bld) {
    if (++nb % 4000 === 0) await tick(`Raising the buildings… ${Math.round((100 * nb) / D.bld.length)}%`);
    const rings = b.r.map(unflat), outer = rings[0], court = palaceBlock(outer) ?? concordeBlock(outer) ?? louvreBlock(outer, b.h / 10), riv = court == null ? rivoliHouse(outer, b.f[0], b.h / 10) : null, H = riv ? (riv.low ? 7.7 : RIVOLI_EAVES) : court > 0 ? court : b.h / 10, id = Math.round(outer[0][0] * 7 + outer[0][1] * 13);
    if (H <= 0) continue; // src/low-blocks.js, src/fronts/lower.json
    { let sx = 0, sz = 0; for (const q of outer) { sx += q[0]; sz += q[1]; } if (parkBlock(sx / outer.length, sz / outer.length)) continue; } // src/tuileries.js draws it
    let cx = 0, cz = 0, base = Infinity, hi = -Infinity;
    for (const p of outer) { cx += p[0]; cz += p[1]; const h = terrain(p[0], p[1]); base = Math.min(base, h); hi = Math.max(hi, h); }
    cx /= outer.length; cz /= outer.length;
    if (b.m && concordeStatue(cx, cz)) continue; // src/concorde.js
    if (tertreBlock(outer)) { (W.tertre ??= []).push({ ring: outer, H, base }); continue; } // src/montmartre.js
    if (institutBlock(outer)) { farRecord(outer, rings); continue; } // src/institut.js
    if (triniteBlock(outer) || moulinBlock(outer) || galetteBlock(outer) || ceBlock(outer) || comedieBlock(outer) || royalBlock(outer) || standBlock(outer) || northBlock(outer) || southBlock(outer) || hotelBlock(outer) || boulevardBlock(outer) || theatreBlock(outer) || fochBlock(outer) || rochBlock(outer) || florentinBlock(outer) || balzacBlock(outer) || oratoireBlock(outer) || placeLouvreBlock(outer) || printempsBlock(outer) || operaBlock(outer) || breadBlock(outer)) continue; // src/trinite.js, src/moulin-rouge.js, src/galette.js, src/ce-pavilions.js
    if (palaisBlock(outer) || petitBlock(outer)) continue; // src/palais-antin.js, src/petit-palais.js
    if (pierreHouse(outer)) { W.pierreHouse = outer; continue; }
    const quay = quayRecord(outer,nb-1), vend = vendomeHouse(outer); // src/vendome.js draws its front and roof
    const top = vend ? VENDOME_TOP : quay && !quay.roofRun ? (terrain(...quay.a)+terrain(...quay.b))/2 + 0.15 + quay.eaves : riv ? riv.base + H : court === 24 ? louvreGround() + 23.6 : base + H; // the palace roofs share one level, whatever the ground outside
    const area = Math.abs(ringArea(outer));
    const mon = b.m || 0, low = H < 7.5 || b.lt;
    if (court === "own") { // drawn by src/louvre.js; its mapped outline still stops the car
      if (mon === 6) W.pyramids.push(louvreUV(cx, cz)); else for (let i = 0; i < outer.length; i++) { const a = outer[i], q = outer[(i + 1) % outer.length]; W.colliders.addSeg(a[0], a[1], q[0], q[1], "b"); }
      continue;
    }
    if (mon === 6) { glassPyramid(geo, W, outer, base, H); continue; }
    if (mon === 4 || mon === 5) { // statue on a pedestal, or the obelisk
      let bi = 0, bl = 0; for (let i = 0; i < outer.length; i++) { const q = outer[(i + 1) % outer.length], l = Math.hypot(q[0] - outer[i][0], q[1] - outer[i][1]); if (l > bl) { bl = l; bi = i; } }
      const q0 = outer[bi], q1 = outer[(bi + 1) % outer.length], ux = (q1[0] - q0[0]) / bl, uz = (q1[1] - q0[1]) / bl, half = Math.sqrt(area) / 2;
      for (let i = 0; i < outer.length; i++) { const a = outer[i], q = outer[(i + 1) % outer.length]; W.colliders.addSeg(a[0], a[1], q[0], q[1], "b"); }
      const stoneT = [1.02, 0.98, 0.9], greyT = [0.72, 0.7, 0.68];
      if (mon === 5) { // Luxor obelisk: pedestal, granite shaft, gilded pyramidion
        const shaft = 22.8, ped = Math.max(3, H - shaft - 1.6), y0 = base + ped;
        prism(geo(cx, cz, "stone"), cx, cz, ux, uz, half, half * 0.92, base - 0.3, base + 0.8, greyT, greyT);
        prism(geo(cx, cz, "stone"), cx, cz, ux, uz, half * 0.8, half * 0.76, base + 0.8, y0, [0.85, 0.82, 0.78], [0.95, 0.92, 0.86]);
        prism(geo(cx, cz, "stone"), cx, cz, ux, uz, 1.25, 0.92, y0, y0 + shaft, [0.95, 0.72, 0.6], [1.05, 0.8, 0.66]);
        prism(geo(cx, cz, "gilt"), cx, cz, ux, uz, 0.92, 0.01, y0 + shaft, y0 + shaft + 1.6, [1.5, 1.15, 0.45], [1.5, 1.15, 0.45]);
      } else {
        const ped = base + H * 0.62;
        prism(geo(cx, cz, "stone"), cx, cz, ux, uz, half, half * 0.9, base - 0.3, ped, [0.78, 0.76, 0.72], stoneT);
        prism(geo(cx, cz, "bronze"), cx, cz, ux, uz, half * 0.42, half * 0.26, ped, base + H, [0.5, 0.48, 0.4], [0.55, 0.52, 0.42]);
      }
      continue;
    }
    const white = mon === 1 && Math.hypot(cx - SACRE[0], cz - SACRE[1]) < 90; // the basilica is built of white travertine
    const tint = white ? [1.22, 1.2, 1.15] : TINTS[Math.floor(hash(id + 3) * TINTS.length)];
    const dark = [tint[0] * 0.62, tint[1] * 0.62, tint[2] * 0.62];
    // facade type (0 Haussmann stone, 1 plaster, 2 brick, 3 post-war). From the APUR construction period `b.y` when known:
    // before 1851 plaster (tall ones off the hill sometimes stone), 1851-1914 dressed stone (low ones and Montmartre mostly
    // plaster), 1915-39 brick for HBM housing and about half the rest, 1940 on post-war. [Inference] the shares are guesses.
    // Without a date: the old rule, post-war for the tall ones, the odd brick building, Montmartre mostly plaster.
    const hilly = Math.hypot(cx - SACRE[0], cz - SACRE[1]) < 700 && base > 60, hk = hash(id + 11), y = b.y && b.y !== 99 ? b.y : 0;
    const kind = mon || low ? 1
      : y ? (y <= 2 ? (!hilly && H >= 15 && hk < 0.4 ? 0 : 1) : y === 3 ? (hilly ? (hk < 0.25 ? 0 : 1) : H >= 13 || hk < 0.3 ? 0 : 1) : y === 5 ? (b.hb || hk < 0.5 ? 2 : 0) : 3)
      : (H > 26.5 && hk < 0.7) || (b.c && H > 20 && area > 1500 && hk < 0.5) ? 3 : hash(id + 23) < (hilly ? 0.05 : 0.1) && H >= 10 ? 2 : hk < (hilly ? 0.25 : H >= 16.5 ? 0.8 : 0.3) ? 0 : 1;
    const haus = kind === 0;
    const shopsOn = !!b.c || hash(id + 5) < 0.55;
    const sides = outer.filter((p, i) => b.f[0][i] === "s" || b.f[0][(i + outer.length - 1) % outer.length] === "s").map((p) => terrain(p[0], p[1])), door = sides.length && !mon ? Math.min(top - SHOP - 1, sides.reduce((a, v) => a + v) / sides.length) : base; // the pavement at its street sides, not the lowest yard behind it
    const pave = (B, n) => (x) => terrain(B[0] + n[1] * x + n[0] * 0.5, B[1] - n[0] * x + n[1] * 0.5) + 0.12, ledges = new Map(); // one first ledge for the street walls of a house that touch
    if (!mon && !low && !riv && !vend && !PLAIN.has(b)) { const ws = []; outer.forEach((a, i) => { const q = outer[(i + 1) % outer.length], dx = q[0] - a[0], dz = q[1] - a[1], l = Math.hypot(dx, dz); if (b.f[0][i] !== "s" || l < 1) return; const w = { side: i, A: a, B: q, n: [dz / l, -dx / l], width: l, height: top - Math.min(terrain(...a), terrain(...q)), top, kind, id, fixed: b.fixed }; w.key = keyOf(w); w.near = nearRoute(w); w.pave = pave(q, w.n); ws.push(w); }); if (ws.length > 1) for (const [w, v] of shareLedges(ws, hash)) ledges.set(w.side, v); }
    const nFloors = Math.max(1, Math.round((top - door - SHOP) / 3.05)), shopTop = Math.max(base + 1, door + SHOP), fh = (top - shopTop) / nFloors;
    let street = false; // any street front? decides the roof
    // An enclosed tower can sit on a larger block with a lower terrain datum.
    // Carry its walls down inside that block, closing the daylight gap above the Louvre.
    const enclosed = rings.length === 1 && /^p+$/.test(b.f[0]);
    let phi = 0;
    const partyEdges = [];
    const voltaire = voltaireWall(outer);
    let rearRoof = outer;
    rings.forEach((r, ri) => {
      const fl = b.f[ri];
      for (let i = 0; i < r.length; i++) {
        const f = fl[i]; if (f === "x") { if (ri === 0) partyEdges.push(i); continue; }
        const a = r[i], q = r[(i + 1) % r.length], dx = q[0] - a[0], dz = q[1] - a[1], L = Math.hypot(dx, dz);
        const hn = f === "p" ? (b.ph ? b.ph[phi++] / 10 : 0) : 0;
        if (L < 0.05 || (louvre && louvre.inside(a) && louvre.inside(q))) continue;
        const nrm = [dz / L, 0, -dx / L], ux = dx / L, uz = dz / L, g0 = (k) => geo(cx, cz, k);
        const at = (s, y) => [a[0] + ux * s, y, a[1] + uz * s];
        if (quay && !ri && i === quay.wall) {
          street = true;
          const ends = buildQuay(quay,geo,W,outer,top);
          if (ends) rearRoof = [ends[0],...outer.slice(1,-1),ends[1]];
          continue;
        }
        if (voltaire && !ri && i === 41) {
          const [left,right] = buildVoltaire(voltaire,top,geo,W);
          rearRoof = [left,...outer.slice(1,-1),right];
          continue;
        }
        if (vend && !ri && vendomeWall(a, q)) { W.colliders.addSeg(a[0], a[1], q[0], q[1], "b"); street = true; continue; }
        if (f === "p") { // gable end showing above the lower neighbour
          if (court && (louvreWall(a, q) || palaceWall(a, q) || concordeWall(a, q) || rivoliLouvreWall(a, q) || quayWall(a, q))) continue; // src/louvre.js
          if (ri === 0) partyEdges.push(i);
          const over = !ri && !low && RECORDS[keyOf({ A: a, B: q })]; if (over) { buildStreetFront({ trade: false, ...over }, g0, [a[0], 0, a[1]], [q[0], 0, q[1]], nrm, L, pave(q, [nrm[0], nrm[2]]), top, id, hash, [0, 0]); continue; } // a tall front behind a low block, recorded from a photo
          const y0 = base + (enclosed ? 0 : hn) - 0.3; if (top - y0 < 0.5) continue;
          g0("plaster").quad(at(0, y0), at(L, y0), at(L, top), at(0, top), nrm, [0, L / 6.4, y0 / 6.2, top / 6.2], [tint[0] * 1.34, tint[1] * 1.36, tint[2] * 1.42]); // cream render, as on the photos of Place Blanche and Place de Clichy
          continue;
        }
        let pieces = []; let s0 = 0;
        for (const [o0, o1] of openings(a, q, L)) { if (o0 > s0 + 0.2) pieces.push([s0, o0, false]); pieces.push([o0, o1, true]); s0 = Math.max(s0, o1); }
        if (L > s0 + 0.2) pieces.push([s0, L, false]);
        if (court && !ri && (louvreWall(a, q) || palaceWall(a, q) || concordeWall(a, q) || rivoliLouvreWall(a, q) || quayWall(a, q))) { for (const [p0, p1, open] of pieces) if (!open) { const A = at(p0, 0), B = at(p1, 0); W.colliders.addSeg(A[0], A[2], B[0], B[2], "b"); } continue; }
        if (riv && !ri) { // src/rivoli.js: the arcades, and the bay by which they turn into a side street
          const solid = (list) => { for (const [p0, p1, open] of list) if (!open) { const A = at(p0, 0), B = at(p1, 0); W.colliders.addSeg(A[0], A[2], B[0], B[2], "b"); } }, turn = riv.sides.get(i);
          if (riv.fronts.has(i)) { solid(pieces); street = true; buildRivoliFront(geo, W, riv, i, a, q, nrm, id, hash); continue; }
          if (turn) { const [c0, c1] = turn.end === "a" ? [0, turn.l] : [L - turn.l, L]; solid([[c0, c1, false]]); buildRivoliCorner(geo, W, riv, turn, a, q, nrm, id, hash); pieces = pieces.map(([p0, p1, o]) => (turn.end === "a" ? [Math.max(p0, c1), p1, o] : [p0, Math.min(p1, c0), o])).filter(([p0, p1]) => p1 - p0 > 0.3); }
        }
        for (const [p0, p1, open] of pieces) {
          const l = p1 - p0, A = at(p0, 0), B = at(p1, 0), ha = terrain(A[0], A[2]) - 0.3, hb = terrain(B[0], B[2]) - 0.3;
          if (open) { // lintel above the passage
            const yl = Math.max(ha, hb) + 5.8; if (top > yl) g0("stone").quad(at(p0, yl), at(p1, yl), at(p1, top), at(p0, top), nrm, [p0 / 4, p1 / 4, yl / 4, top / 4], tint);
            continue;
          }
          W.colliders.addSeg(A[0], A[2], B[0], B[2], "b");
          if (f === "s" || f === "v") street = true;
          if (mon) { g0("stone").quad(at(p0, ha), at(p1, hb), at(p1, top), at(p0, top), nrm, [p0 / 4, p1 / 4, base / 4, top / 4], dark, tint); continue; }
          const setBack = (f === "v" || f === "c") && !ri && !!RECORDS[keyOf({ A: [A[0], A[2]], B: [B[0], B[2]] })]; // behind a front garden, as on Avenue Foch, but recorded from a photo
          if (f === "c" && !setBack) { g0("court").quad(at(p0, ha), at(p1, hb), at(p1, top), at(p0, top), nrm, [-p0 / 12.8, -p1 / 12.8, 0, (top - base) / 6.2], dark, tint); continue; }
          if (f === "s" && !ri && !low && H >= 15 && l >= 1.4 && !PLAIN.has(b) &&
              cx > 1520 && cx < 1980 && cz > 500 && cz < 1560 && pieces.length === 1) {
            const site = frontage(a,q);
            if (site) {
              const joint = (j, dir) => {
                const p = r[j], end = r[(j+1)%r.length];
                if (fl[j] !== "s" || !frontage(p,end)) return 0;
                const x = end[0]-p[0], z = end[1]-p[1];
                const den = Math.hypot(x,z) + x*ux + z*uz;
                return den > 0.01 ? Math.max(-0.8,Math.min(0.8,dir*(ux*z-uz*x)/den)) : 0;
              };
              const joins = [joint((i+1)%r.length,1), joint((i+r.length-1)%r.length,-1)];
              buildFront(site,g0,A,B,nrm,l,Math.min(ha,hb),base,top,tint,id,hash,joins,W);
              continue;
            }
          }
          if ((f === "s" || setBack) && !ri && !PLAIN.has(b)) {
            const wall = { A: [A[0], A[2]], B: [B[0], B[2]], n: [nrm[0], nrm[2]], width: l, height: top - Math.min(ha, hb) - 0.3, top, foot: Math.min(ha, hb) + 0.3, low, kind, id, floors: nFloors, year: b.y || 0, trade: !!b.c || hash(id + 5) < (A[2] < -1330 ? 0.12 : 0.55), alone: pieces.length === 1 }; wall.key = keyOf(wall); wall.fixed = b.fixed; wall.near = nearRoute(wall); W.generic.push(wall); // tools/fronts.mjs lists them
            const rec = (!low || RECORDS[wall.key]?.low) && recordOf(wall, id, hash); if (rec && pieces.length === 1 && ledges.has(i)) Object.assign(rec, ledges.get(i));
            if (rec) { // Lelouch's route: a front of its own
              const joint = (j, dir) => { const p = r[j], e = r[(j + 1) % r.length], X = e[0] - p[0], Z = e[1] - p[1], den = Math.hypot(X, Z) + X * ux + Z * uz; return pieces.length === 1 && fl[j] === "s" && den > 0.01 ? Math.max(-0.8, Math.min(0.8, (dir * (ux * Z - uz * X)) / den)) : 0; };
              buildStreetFront(rec, g0, A, B, nrm, l, pave(wall.B, wall.n), top, id, hash, [joint((i + 1) % r.length, 1), joint((i + r.length - 1) % r.length, -1)]); continue;
            }
          }
          // a street front: whole window bays, shop or ground floor, upper floors, cornice, balconies
          const bays = Math.max(1, Math.round(l / BAY)), u1 = Math.floor(hash(id + i * 17 + ri) * 8) / 8, u0 = u1 + bays / 8; // u runs right to left along the wall, so that signs read correctly
          if (low) { const row = shopsOn && f === "s" ? 0.5 : 0; g0("shop").quad(at(p0, ha), at(p1, hb), at(p1, top), at(p0, top), nrm, [u0, u1, row, row + 0.5], dark, tint); continue; }
          const row = shopsOn && f === "s" ? 0.5 : 0, up = Math.max(0, Math.min(nFloors - 1, Math.ceil((Math.max(ha, hb) + 3 - shopTop) / fh - 1e-6))), down = up ? 0 : Math.max(0, Math.floor((shopTop - Math.min(ha, hb) - SHOP - 1.2) / fh)), shopY = shopTop + (up - down) * fh, ya = Math.min(ha, shopY - 0.2), yb = Math.min(hb, shopY - 0.2); // on a hill the shops of a side street stand a storey higher or lower
          { // ground floor (its foot follows the slope of the street)
            const g = g0("shop"), m = Math.abs(ya - yb) > 0.4 ? Math.max(1, Math.round(l / 5)) : 1; // from the pavement to the ledge, however high that is here
            for (let k = 0; k < m; k++) { const s0 = p0 + (l * k) / m, s1 = p0 + (l * (k + 1)) / m, h0 = ya + ((yb - ya) * k) / m, h1 = ya + ((yb - ya) * (k + 1)) / m, w0 = u0 + ((u1 - u0) * k) / m, w1 = u0 + ((u1 - u0) * (k + 1)) / m;
              const i0 = g.v(...at(s0, h0), ...nrm, w0, row, ...dark), i1 = g.v(...at(s1, h1), ...nrm, w1, row, ...dark), i2 = g.v(...at(s1, shopY), ...nrm, w1, row + 0.5, ...tint), i3 = g.v(...at(s0, shopY), ...nrm, w0, row + 0.5, ...tint);
              g.tri(i0, i2, i1); g.tri(i0, i3, i2); }
          }
          g0("fac" + kind).quad(at(p0, shopY), at(p1, shopY), at(p1, top), at(p0, top), nrm, [u0, u1, (up - down) / 6, nFloors / 6], tint);
          const ledge = (y, depth, thick, key = "plaster", e0 = 0, e1 = 0) => { // a band standing proud of the wall
            const o = [nrm[0] * depth, 0, nrm[2] * depth], A0 = at(p0 + e0, y), B0 = at(p1 - e1, y), A1 = [A0[0] + o[0], y, A0[2] + o[2]], B1 = [B0[0] + o[0], y, B0[2] + o[2]], g = g0(key), uu = [p0 / 6.4, p1 / 6.4, 0, 0.06], lt = [tint[0] * 1.05, tint[1] * 1.05, tint[2] * 1.05];
            g.quad(A0, B0, B1, A1, [0, -1, 0], uu, dark); // underside
            g.quad(A1, B1, [B1[0], y + thick, B1[2]], [A1[0], y + thick, A1[2]], nrm, uu, lt);
            g.quad([A1[0], y + thick, A1[2]], [B1[0], y + thick, B1[2]], [B0[0], y + thick, B0[2]], [A0[0], y + thick, A0[2]], UP, uu, lt);
            return [A1, B1];
          };
          if ((f === "s" || f === "v") && !PLAIN.has(b)) {
            ledge(top - 0.45, 0.5, 0.45); // cornice
            ledge(shopY - 0.25, 0.18, 0.25);
            if (haus && l > 2.6) for (const k of nFloors >= 5 ? [1, 4] : nFloors >= 3 ? [1] : []) { // the long balconies
              if (k <= up) continue; const y = shopTop + k * fh, [A1, B1] = ledge(y - 0.2, 0.75, 0.2, "plaster", 0.3, 0.3), ll = l - 0.6;
              g0("railing").quad([A1[0], y, A1[2]], [B1[0], y, B1[2]], [B1[0], y + 1, B1[2]], [A1[0], y + 1, A1[2]], nrm, [0, ll / 1.6, 0, 1]);
            }
          }
        }
      }
    });

    // ---- roof ----
    const cap = (ring, holes, y, key, tintC) => {
      try {
        const contour = ring.map((p) => new THREE.Vector2(p[0], p[1])), hs = holes.map((r) => r.map((p) => new THREE.Vector2(p[0], p[1])));
        const tris = THREE.ShapeUtils.triangulateShape(contour, hs), all = [ring].concat(holes).flat(), g = geo(cx, cz, key);
        const ids = all.map((p) => g.v(p[0], y, p[1], 0, 1, 0, p[0] / 5, p[1] / 5, tintC[0], tintC[1], tintC[2]));
        for (const [i, j, k] of tris) { const A = all[i], B = all[j], C = all[k]; if ((B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]) >= 0) g.tri(ids[i], ids[j], ids[k]); else g.tri(ids[i], ids[k], ids[j]); }
      } catch { /* bad polygon */ }
    };
    const roofTint = mon ? tint : [0.9 + hash(id) * 0.2, 0.9 + hash(id) * 0.2, 0.92 + hash(id) * 0.2];
    let done = false; if (court) { cap(quayInset(rivoliInset(outer)), rings.slice(1), top, "zinc", roofTint); done = true; }
    if (vend) { cap(outer, rings.slice(1), top, "zinc", roofTint); done = true; }
    if (b.hf && !done) done = gridRoof(b.hf, outer, rings.slice(1), base, top, tint, geo(cx, cz, "stone"));
    if (!done && (mon === 1 || mon === 2)) done = monumentRoof(b, outer, cx, cz, top, area, tint, geo, cap);
    const rise = riv ? 5.6 : b.rt !== undefined ? b.rt / 10 : MANS; // measured by the LiDAR survey where available
    const flat = b.rt === undefined && (b.rf === 1 || kind === 3); // APUR says flat, or a post-war block, and no LiDAR to say otherwise
    if (!done && !mon && !low && !flat && !quay?.roofRun && !quay?.batch && street && (rings.length === 1 || onRoute(id)) && area > 70 && H >= 10.5 && rise >= 1.2) { // mansard roof
      const n = outer.length, ins = [], m1 = Math.min(rise, 3.6), m2 = rise - m1, sc = Math.min(1, 0.35 + m1 / 3.6 * 0.65);
      for (let i = 0; i < n; i++) {
        const p = outer[(i + n - 1) % n], c = outer[i], q = outer[(i + 1) % n];
        let ax = c[0] - p[0], az = c[1] - p[1], bx = q[0] - c[0], bz = q[1] - c[1]; const la = Math.hypot(ax, az) || 1, lb = Math.hypot(bx, bz) || 1; ax /= la; az /= la; bx /= lb; bz /= lb;
        // inward normals of the two edges (the ring has positive area, so inward is the left-hand side)
        const n1x = -az, n1z = ax, n2x = -bz, n2z = bx, cr = n1x * n2z - n1z * n2x;
        // party walls stay upright; street and courtyard sides lean back
        const dOf = (f) => (f === "x" || f === "p" ? 0.05 : f === "c" ? 1.2 * sc : 1.6 * sc), lean = (k) => (riv && riv.fronts.has(k) ? 4 : dOf(b.f[0][k])), d1 = lean((i + n - 1) % n), d2 = lean(i);
        let ox, oz;
        if (Math.abs(cr) < 0.15) { const d = (d1 + d2) / 2; ox = ((n1x + n2x) / 2) * d; oz = ((n1z + n2z) / 2) * d; }
        else { ox = (d1 * n2z - d2 * n1z) / cr; oz = (d2 * n1x - d1 * n2x) / cr; const m = Math.hypot(ox, oz); if (m > 6) { ox *= 6 / m; oz *= 6 / m; } }
        ins.push([c[0] + ox, c[1] + oz]);
      }
      let ok = ringArea(ins) > area * 0.3;
      for (let i = 0; i < n && ok; i++) { const a = outer[i], q = outer[(i + 1) % n], a2 = ins[i], q2 = ins[(i + 1) % n]; if ((q[0] - a[0]) * (q2[0] - a2[0]) + (q[1] - a[1]) * (q2[1] - a2[1]) < 0) ok = false; }
      // a second, shallower slope above the first for tall roofs (two-storey mansards, roofs with a ridge)
      let ins2 = null;
      if (ok && rings.length > 1) ok = rings.slice(1).every((r) => r.every((p) => pointInRing(p[0], p[1], ins))); // houses round a courtyard: one slope, no ridge
      if (ok && m2 > 0.6 && rings.length === 1) {
        const d = Math.min(4.5, 0.6 + m2 * 0.9); ins2 = [];
        let cx2 = 0, cz2 = 0; for (const q of ins) { cx2 += q[0]; cz2 += q[1]; } cx2 /= n; cz2 /= n;
        for (let i = 0; i < n; i++) { const p = ins[(i + n - 1) % n], c = ins[i], q = ins[(i + 1) % n]; let ax = c[0] - p[0], az = c[1] - p[1], bx = q[0] - c[0], bz = q[1] - c[1]; const la = Math.hypot(ax, az) || 1, lb = Math.hypot(bx, bz) || 1;
          const n1x = -az / la, n1z = ax / la, n2x = -bz / lb, n2z = bx / lb, cr = n1x * n2z - n1z * n2x, d1 = "xp".includes(b.f[0][(i + n - 1) % n]) ? 0.05 : d, d2 = "xp".includes(b.f[0][i]) ? 0.05 : d; // walls against a neighbour stay upright up to the ridge
          let ox, oz; if (Math.abs(cr) < 0.15) { ox = ((n1x + n2x) / 2) * (d1 + d2) / 2; oz = ((n1z + n2z) / 2) * (d1 + d2) / 2; } else { ox = (d1 * n2z - d2 * n1z) / cr; oz = (d2 * n1x - d1 * n2x) / cr; const m = Math.hypot(ox, oz); if (m > 8) { ox *= 8 / m; oz *= 8 / m; } }
          ins2.push([c[0] + ox, c[1] + oz]); }
        let ok2 = ringArea(ins2) > ringArea(ins) * 0.15;
        for (let i = 0; i < n && ok2; i++) { const a = ins[i], q = ins[(i + 1) % n], a2 = ins2[i], q2 = ins2[(i + 1) % n]; if ((q[0] - a[0]) * (q2[0] - a2[0]) + (q[1] - a[1]) * (q2[1] - a2[1]) < 0) ok2 = false; }
        if (!ok2) ins2 = null;
      }
      if (ok) {
        const yt = top + m1, yt2 = top + rise;
        if (ins2) for (let i = 0; i < n; i++) {
          const a = ins[i], q = ins[(i + 1) % n], a2 = ins2[i], q2 = ins2[(i + 1) % n], dx = q[0] - a[0], dz = q[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.05) continue;
          const run = Math.hypot(a2[0] - a[0], a2[1] - a[1]) || 0.01, l = Math.hypot(run, m2), nrm = [((dz / L) * m2) / l, run / l, ((-dx / L) * m2) / l];
          geo(cx, cz, b.f[0][i] === "x" || b.f[0][i] === "p" ? "plaster" : "zinc").quad([a[0], yt, a[1]], [q[0], yt, q[1]], [q2[0], yt2, q2[1]], [a2[0], yt2, a2[1]], nrm, [0, L / 5, 0, run / 5], roofTint);
        }
        for (let i = 0; i < n; i++) {
          const a = outer[i], q = outer[(i + 1) % n], a2 = ins[i], q2 = ins[(i + 1) % n], dx = q[0] - a[0], dz = q[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.05) continue;
          if (riv && riv.fronts.has(i)) continue; // under the rounded roof of src/rivoli.js
          const f = b.f[0][i], sl = 0.84, nrm = [(dz / L) * sl, 0.54, (-dx / L) * sl];
          if (f === "x" || f === "p") { geo(cx, cz, "plaster").quad([a[0], top, a[1]], [q[0], top, q[1]], [q2[0], yt, q2[1]], [a2[0], yt, a2[1]], nrm, [0, L / 5, 0, 0.7], roofTint); continue; }
          if (quay && i === quay.wall) {
            geo(cx,cz,"zinc").quad([a[0],top,a[1]],[q[0],top,q[1]],[q2[0],yt,q2[1]],[a2[0],yt,a2[1]],nrm,[0,L/5,0,0.7],[0.84,0.84,0.84]);
            continue;
          }
          const bays = Math.max(1, Math.round(L / BAY)), u0 = Math.floor(hash(id + i * 29) * 8) / 8;
          geo(cx, cz, "mansard").quad([a[0], top, a[1]], [q[0], top, q[1]], [q2[0], yt, q2[1]], [a2[0], yt, a2[1]], nrm, [u0 + bays / 8, u0, 0, 1], roofTint);
        }
        cap(ins2 || ins, rings.slice(1), ins2 ? yt2 : yt, "zinc", roofTint);
        for (const r of rings.slice(1)) for (let i = 0; i < r.length; i++) { const a = r[i], q = r[(i + 1) % r.length], dx = q[0] - a[0], dz = q[1] - a[1], L = Math.hypot(dx, dz); if (L > 0.05) geo(cx, cz, "plaster").quad([a[0], top, a[1]], [q[0], top, q[1]], [q[0], yt, q[1]], [a[0], yt, a[1]], [dz / L, 0, -dx / L], [0, L / 5, 0, m1 / 5], roofTint); }
        // chimney stacks along the party walls, with their rows of clay pots
        let made = 0;
        for (const i of quay ? [] : partyEdges) {
          if (made >= 2) break;
          const a = outer[i], q = outer[(i + 1) % n], dx = q[0] - a[0], dz = q[1] - a[1], L = Math.hypot(dx, dz); if (L < 5 || hash(id + i * 3) < 0.25) continue;
          const ux = dx / L, uz = dz / L, inx = -uz, inz = ux, len = Math.min(3.6, L * 0.45), mx = a[0] + ux * L * (0.35 + hash(id + i) * 0.3) + inx * 0.45, mz = a[1] + uz * L * (0.35 + hash(id + i) * 0.3) + inz * 0.45;
          box(geo(cx, cz, "plaster"), mx, mz, ux, uz, len, 0.6, top + 1, (ins2 ? yt2 : yt) + 1.5, [0.7, 0.62, 0.55]);
          box(geo(cx, cz, "plaster"), mx, mz, ux, uz, len - 0.4, 0.34, (ins2 ? yt2 : yt) + 1.5, (ins2 ? yt2 : yt) + 1.95, [0.72, 0.38, 0.26]);
          made++;
        }
        done = true;
      }
    }
    if (!done) cap(rearRoof, rings.slice(1), top, mon ? "stone" : "zinc", roofTint);
  }

  for (const f of D.fountains || []) if (!coletteFountain(unflat(f.r)) && !ceFountain(unflat(f.r)) && !louvreCourt(...unflat(f.r)[0]) && !concordeFountain(...unflat(f.r)[0]) && !(!f.n && palaisPool(...unflat(f.r)[0]))) fountain(geo, W, unflat(f.r), f.n);

  // ---- landmarks, from their 3D parts ----
  arcMaterials(mats);
  for (const lm of D.landmarks || []) {
    let parts = lm.p.map((p) => ({ ...p, ring: unflat(p.r) }));
    const hand = HAND_MADE.find((h) => h.test.test((lm.n || "").normalize("NFC")));
    if (hand) { hand.build(frameFromParts(parts), geo, W, parts, project); if (!hand.addon) continue; if (hand.drop) { const gone = hand.drop.length === 1 && typeof hand.drop(parts) === "function" ? hand.drop(parts) : hand.drop; parts = parts.filter((_, i) => !gone(i)); } }
    let base = Infinity, lx = 0, lz = 0, ln = 0;
    for (const p of parts) for (const q of p.ring) { base = Math.min(base, terrain(q[0], q[1])); lx += q[0]; lz += q[1]; ln++; }
    lx /= ln; lz /= ln;
    const g = geo(lx, lz, "stone"), gz = geo(lx, lz, "zinc");
    const tintOf = (c, k = 1) => (c ? [Math.min(1.3, (c[0] / 255 / 0.66) * k), Math.min(1.3, (c[1] / 255 / 0.62) * k), Math.min(1.3, (c[2] / 255 / 0.54) * k)] : [k, k * 0.985, k * 0.95]);
    const flatCap = (G, ring, y, tint, down) => {
      try {
        const tris = THREE.ShapeUtils.triangulateShape(ring.map((q) => new THREE.Vector2(q[0], q[1])), []), ids = ring.map((q) => G.v(q[0], y, q[1], 0, down ? -1 : 1, 0, q[0] / 5, q[1] / 5, tint[0], tint[1], tint[2]));
        for (const [i, j, k] of tris) { const A = ring[i], B = ring[j], C = ring[k], up = (B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]) >= 0; if (up !== !!down) G.tri(ids[i], ids[j], ids[k]); else G.tri(ids[i], ids[k], ids[j]); }
      } catch { /* bad polygon */ }
    };
    for (const p of parts) {
      const r = p.ring, n = r.length, H = p.h / 10, mn = (p.m || 0) / 10, shape = p.s || 0, tint = tintOf(p.c), dk = [tint[0] * 0.72, tint[1] * 0.72, tint[2] * 0.72];
      let cx = 0, cz = 0; for (const q of r) { cx += q[0]; cz += q[1]; } cx /= n; cz /= n;
      let rad = 0; for (const q of r) rad += Math.hypot(q[0] - cx, q[1] - cz); rad /= n;
      let rh = (p.rh || 0) / 10; if (rh < 0) rh = rad; rh = Math.min(rh, H - mn - 0.2);
      const y0 = base + mn, y1 = base + H - (shape ? rh : 0);
      const roofG = p.rc || !p.c ? (shape >= 2 ? gz : g) : g, rt = p.rc ? tintOf(p.rc, 1.1) : shape >= 3 ? [0.95, 0.97, 1] : tint;
      let s = 0;
      for (let i = 0; i < n; i++) {
        const a = r[i], q = r[(i + 1) % n], dx = q[0] - a[0], dz = q[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.03) continue;
        const ya = mn > 0 ? y0 : terrain(a[0], a[1]) - 0.3, yq = mn > 0 ? y0 : terrain(q[0], q[1]) - 0.3;
        if (y1 > Math.min(ya, yq) + 0.05) g.quad([a[0], ya, a[1]], [q[0], yq, q[1]], [q[0], y1, q[1]], [a[0], y1, a[1]], [dz / L, 0, -dx / L], [s / 4, (s + L) / 4, (y0 - base) / 4, (y1 - base) / 4], mn > 0 ? tint : dk, tint);
        if (mn < 2.2 && y1 - y0 > 1) W.colliders.addSeg(a[0], a[1], q[0], q[1], "b");
        s += L;
      }
      if (mn > 0) flatCap(g, r, y0, dk, true);
      if (!shape || rh < 0.2) { flatCap(g, r, y1, tint, false); continue; }
      const yt = y1 + rh;
      if (shape === 1) { // pyramid or cone
        for (let i = 0; i < n; i++) { const a = r[i], q = r[(i + 1) % n], dx = q[0] - a[0], dz = q[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = dz / L, nz = -dx / L, k = Math.hypot(rad, rh) || 1, N = [(nx * rh) / k, rad / k, (nz * rh) / k];
          const ia = roofG.v(a[0], y1, a[1], ...N, 0, 0, ...rt), iq = roofG.v(q[0], y1, q[1], ...N, 1, 0, ...rt), ic = roofG.v(cx, yt, cz, ...N, 0.5, 1, ...rt); roofG.tri(ia, ic, iq); }
      } else if (shape === 2) { // dome
        const M = 8; let prev = null;
        for (let j = 0; j <= M; j++) { const t = (j / M) * Math.PI * 0.5, k = Math.cos(t), y = y1 + rh * Math.sin(t), ids = r.map((q) => { const ox = q[0] - cx, oz = q[1] - cz, l = Math.hypot(ox, oz) || 1, ny = Math.sin(t) * 0.9 + 0.1, hx = (ox / l) * Math.cos(t), hz = (oz / l) * Math.cos(t), m = Math.hypot(hx, ny, hz) || 1; return roofG.v(cx + ox * k, y, cz + oz * k, hx / m, ny / m, hz / m, q[0] / 5, y / 5, ...rt); });
          if (prev) for (let i = 0; i < n; i++) { const i2 = (i + 1) % n; roofG.tri(prev[i], ids[i], prev[i2]); roofG.tri(prev[i2], ids[i], ids[i2]); }
          prev = ids; }
      } else { // gabled or hipped: every wall rises to a ridge along the long axis
        let bi = 0, bl = 0; for (let i = 0; i < n; i++) { const a = r[i], q = r[(i + 1) % n], l = Math.hypot(q[0] - a[0], q[1] - a[1]); if (l > bl) { bl = l; bi = i; } }
        const ux = (r[(bi + 1) % n][0] - r[bi][0]) / bl, uz = (r[(bi + 1) % n][1] - r[bi][1]) / bl;
        let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity; for (const q of r) { const u = (q[0] - cx) * ux + (q[1] - cz) * uz, v = -(q[0] - cx) * uz + (q[1] - cz) * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
        const vm = (v0 + v1) / 2, inset = shape === 4 ? Math.min((v1 - v0) / 2, (u1 - u0) / 2 - 0.1) : 0, ra = u0 + inset, rb = u1 - inset;
        const ridge = (q) => { const u = Math.max(ra, Math.min(rb, (q[0] - cx) * ux + (q[1] - cz) * uz)); return [cx + ux * u - uz * vm, yt, cz + uz * u + ux * vm]; };
        for (let i = 0; i < n; i++) { const a = r[i], q = r[(i + 1) % n], A = [a[0], y1, a[1]], B = [q[0], y1, q[1]], B2 = ridge(q), A2 = ridge(a);
          const e1 = [B[0] - A[0], 0, B[2] - A[2]], e2 = [A2[0] - A[0], A2[1] - A[1], A2[2] - A[2]]; let N = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const m = Math.hypot(...N) || 1; N = N.map((v) => v / m); if (N[1] < 0) N = N.map((v) => -v);
          if (Math.hypot(e2[0], e2[2]) < 0.05 && Math.hypot(B2[0] - B[0], B2[2] - B[2]) < 0.05) continue;
          roofG.quad(A, B, B2, A2, N, [0, 1, 0, 1], rt); }
      }
    }
  }

  for (let i = 0; i < D.lamps.length; i += 4) {
    if (D.lamps[i+3] === 1 && (sacreParvis(D.lamps[i]/100, D.lamps[i+1]/100) || tertreSquare(D.lamps[i]/100, D.lamps[i+1]/100))) { D.lamps[i+2] = 45; D.lamps[i+3] = 0; } // old lanterns in every photo; the city data gives no height here
    if (onBoulevard(D.lamps[i]/100, D.lamps[i+1]/100)) {
      D.lamps[i+2] = 55;
      D.lamps[i+3] = 0;
    }
  }
  await tick("Building the landmarks…");
  buildPorteDauphine(scene, geo, W); buildLouvre(geo, W); buildVendome(geo, W); buildRivoliLouvre(geo, W); buildLouvreQuay(geo, W, louvre); buildTuileries(geo, W, parkLawns); buildCarrousel(geo, W);
  await tick("Building the landmarks… 25%"); buildTertre(geo, W); buildConcorde(geo, W); buildTrinite(geo, W); buildTriniteSquare(geo, W); buildGrandPalais(geo, W); buildPetitPalais(geo, W);
  await tick("Building the landmarks… 50%"); buildMoulin(geo, W, scene); buildPigalle(geo, W); buildWells(geo, W); buildHarrys(geo, W); buildCaulaincourt(geo, W); buildGalette(geo, W); ceMaterials(mats); prMaterials(mats); buildComedie(geo, W); buildPalaisRoyal(geo, W); buildPlaceColette(geo, W);
  eggMaterials(mats); buildRochStreets(geo, W);
  await tick("Building the landmarks… 75%"); champsMaterials(mats); blockMaterials(mats); buildHotelLouvre(geo, W); buildBoulevards(geo, W); buildTheatres(geo, W); buildFoch(geo, W); buildSaintRoch(geo, W); buildSaintFlorentin(geo, W); buildBalzac(geo, W); buildOpera(geo, W); buildOratoire(geo, W); buildPlaceLouvre(geo, W); buildPrintemps(geo, W); breadMaterials(mats); buildBreadRoses(geo, W); buildChampsNorth(geo, W); buildChampsSouth(geo, W); buildOrsay(geo, W); buildInstitut(geo, W); buildSeineBridges(geo, W, terrain); buildQuayWalls(geo, W); buildCeFountains(geo, W); buildCeTheatres(geo, W); buildCePavilions(geo, W);
  if (louvre) {
    buildGuichets(louvre, geo, W);
    // The surveyed lamp positions stay put. Use the cast-iron lanterns at both mouths.
    for (let i = 0; i < D.lamps.length; i += 4) {
      const dx = D.lamps[i] / 100 - louvre.cx, dz = D.lamps[i+1] / 100 - louvre.cz;
      if (Math.abs(dx*louvre.ex[0] + dz*louvre.ex[1]) < 19 && Math.abs(dx*louvre.ez[0] + dz*louvre.ez[1]) < 15) {
        D.lamps[i+2] = 46;
        D.lamps[i+3] = 0;
      }
    }
  }

  // ---- passages: side walls and ceiling ----
  for (const p of passages) {
    const dx = p.b[0] - p.a[0], dz = p.b[1] - p.a[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L, hw = p.w / 2;
    const ya = terrain(p.a[0], p.a[1]), yb = terrain(p.b[0], p.b[1]), g = geo(p.a[0], p.a[1], "stone"), dk = [0.5, 0.5, 0.5], md = [0.75, 0.74, 0.72], own = louvreLane(p.a[0], p.a[1]); // vaulted in src/louvre.js
    for (const s of [-1, 1]) {
      const A = [p.a[0] + nx * hw * s, p.a[1] + nz * hw * s], B = [p.b[0] + nx * hw * s, p.b[1] + nz * hw * s];
      if (!own) g.quad([A[0], ya - 0.3, A[1]], [B[0], yb - 0.3, B[1]], [B[0], yb + 5.8, B[1]], [A[0], ya + 5.8, A[1]], [-nx * s, 0, -nz * s], [0, L / 4, 0, 1.5], dk, md);
      W.colliders.addSeg(A[0], A[1], B[0], B[1], "b");
    }
    if (!own) g.quad([p.a[0] + nx * hw, ya + 5.8, p.a[1] + nz * hw], [p.b[0] + nx * hw, yb + 5.8, p.b[1] + nz * hw], [p.b[0] - nx * hw, yb + 5.8, p.b[1] - nz * hw], [p.a[0] - nx * hw, ya + 5.8, p.a[1] - nz * hw], [0, -1, 0], [0, L / 4, 0, p.w / 4], dk);
  }

  // ---- bridges: parapets ----
  for (const b of D.bridges) {
    if (b.open) continue; // no parapet across the forecourt of the Pont du Carrousel
    const span = concordeBridge(b) || seineSpan(b), p = b.p, wl = b.wl / 100, wr = b.wr / 100;
    for (let i = 0; i + 5 < p.length; i += 3) {
      const ax = p[i] / 100, az = p[i + 1] / 100, ah = p[i + 2] / 100, bx = p[i + 3] / 100, bz = p[i + 4] / 100, bh = p[i + 5] / 100;
      const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, nx = dz / L, nz = -dx / L, g = geo(ax, az, "stone"), own = span || caulaincourtSpan(ax, az);
      for (const [o, s] of [[wr, 1], [-wl, -1]]) {
        const A = [ax + nx * o, az + nz * o], B = [bx + nx * o, bz + nz * o];
        if (!own) for (const face of [1, -1]) g.quad([A[0], ah - 1.4, A[1]], [B[0], bh - 1.4, B[1]], [B[0], bh + 1.05, B[1]], [A[0], ah + 1.05, A[1]], [nx * s * face, 0, nz * s * face], [i / 2, i / 2 + L / 4, 0, 0.6], [0.7, 0.7, 0.7], WHITE);
        W.colliders.addSeg(A[0], A[1], B[0], B[1], "wall");
      }
    }
  }

  // ---- the Seine ----
  // the bridge data can stop a few metres short of the bank: keep the bank open wherever a deck is that close
  const nearDeck = (x, z) => [[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7], [5, 5], [-5, 5], [5, -5], [-5, -5]].some(([a, b]) => terrain(x + a, z + b) !== land(x + a, z + b));
  for (const p of D.surf.eau) {
    const rings = p.r.map(unflat), y = D.water / 100;
    try {
      const contour = rings[0].map((q) => new THREE.Vector2(q[0], q[1])), tris = THREE.ShapeUtils.triangulateShape(contour, []), g = new Geo();
      const ids = rings[0].map((q) => g.v(q[0], y, q[1], 0, 1, 0, q[0] / 20, q[1] / 20));
      for (const [i, j, k] of tris) { const A = rings[0][i], B = rings[0][j], C = rings[0][k]; if ((B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]) >= 0) g.tri(ids[i], ids[j], ids[k]); else g.tri(ids[i], ids[k], ids[j]); }
      const m = g.mesh(mats.water); if (m) { m.receiveShadow = true; scene.add(m); }
    } catch { /* ignore */ }
    const r = rings[0];
    for (let i = 0; i < r.length; i++) { // the banks stop the car, except under the bridges
      const pts = [r[i]], a = r[i], q = r[(i + 1) % r.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - a[0], q[1] - a[1]) / 4));
      for (let k = 1; k <= n; k++) pts.push([a[0] + ((q[0] - a[0]) * k) / n, a[1] + ((q[1] - a[1]) * k) / n]);
      for (let k = 0; k < n; k++) { const u = pts[k], v = pts[k + 1], mx = (u[0] + v[0]) / 2, mz = (u[1] + v[1]) / 2; if (!nearDeck(mx, mz)) W.colliders.addSeg(u[0], u[1], v[0], v[1], "w"); }
    }
  }

  // ---- natural ground under everything (private courtyards, gardens, unsurveyed areas) ----
  await tick("Shaping the ground…");
  {
    // one vertex every 8 m, at the lowest ground height found around it, so that it never pokes through a street
    const d = D.dtm, ST = 2, gx = Math.floor((d.nx - 1) / ST), gz = Math.floor((d.nz - 1) / ST), TS = 32, sx = d.sx * ST, sz = d.sz * ST;
    const low = (x, z) => { if (underSplay(x, z)) return 26; if (quaySide(x, z) > 0 && quaySide(x, z) < 10.5) return 28; /* no slope through a quay wall */ let m = Infinity; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) m = Math.min(m, land(x + a * d.sx, z + b * d.sz)); return Math.max(m - 0.3, overStart(x, z)); };
    W.groundTiles = [];
    for (let tj = 0; tj < gz; tj += TS) for (let ti = 0; ti < gx; ti += TS) {
      const w = Math.min(TS, gx - ti) + 1, h = Math.min(TS, gz - tj) + 1;
      const pos = new Float32Array(w * h * 3), uv = new Float32Array(w * h * 2), idx = new Uint16Array((w - 1) * (h - 1) * 6);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const x = d.x0 + (ti + i) * sx, z = d.z0 + (tj + j) * sz, k = j * w + i;
        pos[k * 3] = x; pos[k * 3 + 1] = low(x, z); pos[k * 3 + 2] = z; uv[k * 2] = x / 5; uv[k * 2 + 1] = z / 5;
      }
      let q = 0;
      for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i, b = a + 1, c = a + w, e = c + 1, mx = d.x0 + (ti + i + 0.5) * sx, mz = d.z0 + (tj + j + 0.5) * sz; if (nearMouth(mx, mz, 14) || nearStairs(mx, mz) || nearWell(mx, mz)) continue; /* it would hang inside the tunnels */ idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = e; }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      g.setAttribute("color", inFours(new Uint8Array(w * h * 4).fill(200)));
      g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals(); g.computeBoundingSphere(); freeAfterUpload(g);
      const m = new THREE.Mesh(g, mats.yard); m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m);
      W.groundTiles.push({ m, x: g.boundingSphere.center.x, z: g.boundingSphere.center.z });
    }
  }

  // ---- upload ----
  await tick("Joining it all up…");
  let tris = 0; const list = [];
  // One group for each block of the city, so that a hidden block is skipped in one step. Nothing in it ever moves: three.js need not look.
  const still = () => { const g = new THREE.Group(); g.matrixAutoUpdate = false; g.updateMatrixWorld = () => {}; return g; };
  for (const [key, c] of chunks) {
    const ci = Math.floor(key / 4096 + 0.5), cj = key - ci * 4096, ch = { x: (ci + 0.5) * CS, z: (cj + 0.5) * CS, main: still(), detail: still() };
    const small = pack(Object.keys(c).filter((k) => DETAIL.has(k)).map((k) => c[k])), big = pack(Object.keys(c).filter((k) => !DETAIL.has(k)).map((k) => c[k]));
    for (const k of Object.keys(c)) {
      const g = small.get(c[k]) ?? big.get(c[k]); if (!g) continue;
      const m = new THREE.Mesh(g, mats[k]); m.matrixAutoUpdate = false;
      if (k === "flag") { m.geometry.boundingSphere.radius += FLAG_REACH; m.geometry.boundingBox.expandByScalar(FLAG_REACH); } // the cloth moves away from its hoist
      m.castShadow = CAST.has(k); m.receiveShadow = true; if (FARCAST.has(k)) m.layers.enable(1); // see the shadow cascades in render.js
      tris += c[k].ni / 3; m.updateMatrixWorld(); (DETAIL.has(k) ? ch.detail : ch.main).add(m);
    }
    ch.box = new THREE.Box3(); for (const g of [ch.main, ch.detail]) if (g.children.length) { scene.add(g); for (const m of g.children) { const s = m.geometry.boundingSphere ?? (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere); ch.box.union(new THREE.Box3().setFromCenterAndSize(s.center, new THREE.Vector3().setScalar(s.radius * 2))); } }
    list.push(ch);
  }
  W.triangles = Math.round(tris);
  // Hide what is too far to matter: whole chunks beyond `far`, small things (kerb stones, paint, ironwork) beyond `near`.
  // Called by render.js: which blocks the camera sees, then which ones can throw a shadow into the layers of shadow drawn in this frame.
  W.forView = (f) => { for (const ch of list) { const v = ch.inFar && f.intersectsBox(ch.box); ch.main.visible = v; ch.detail.visible = v && ch.inNear; } };
  W.forShadows = (fs) => { for (const ch of list) { ch.detail.visible = false; ch.main.visible = ch.inFar && fs.some((f) => f.intersectsBox(ch.box)); } };
  W.cull = (x, z, far, near) => {
    for (const ch of list) { const d = Math.hypot(ch.x - x, ch.z - z) - CS * 0.71; ch.inFar = d < far; ch.inNear = d < near; }
    for (const t of W.groundTiles) t.m.visible = Math.hypot(t.x - x, t.z - z) < far + 200;
  };
  return W;
}

// A roof built straight from the LiDAR height grid (churches and monuments): cells whose corners all lie inside the footprint.
function gridRoof(hf, outer, holes, base, top, tint, g) {
  const nx = hf.nx, nz = hf.nz, s = hf.s, x0 = hf.x0 / 100, z0 = hf.z0 / 100, k = hf.k / 1000, bin = atob(hf.q);
  const pin = (x, z) => { let ins = pointInRing(x, z, outer); for (const h of holes) if (pointInRing(x, z, h)) ins = false; return ins; };
  const ids = new Int32Array(nx * nz).fill(-1), Y = (i, j) => top + bin.charCodeAt(j * nx + i) * k;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * s, z = z0 + j * s; if (!pin(x, z)) continue;
    const hx = (Y(Math.min(nx - 1, i + 1), j) - Y(Math.max(0, i - 1), j)) / (2 * s), hz = (Y(i, Math.min(nz - 1, j + 1)) - Y(i, Math.max(0, j - 1))) / (2 * s), l = Math.hypot(hx, 1, hz);
    const y = Y(i, j), sh = 0.86 + 0.14 * Math.min(1, (y - top) / 20);
    ids[j * nx + i] = g.v(x, y, z, -hx / l, 1 / l, -hz / l, x / 4, (y - base) / 4, tint[0] * sh, tint[1] * sh, tint[2] * sh);
  }
  let n = 0;
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = ids[j * nx + i], b = ids[j * nx + i + 1], c = ids[(j + 1) * nx + i], d = ids[(j + 1) * nx + i + 1];
    if (a < 0 || b < 0 || c < 0 || d < 0) continue;
    g.tri(a, c, b); g.tri(b, c, d); n++;
  }
  if (!n) return false;
  // a flat lid at wall height underneath, so the rim between the walls and the first grid row is closed
  try { const tris = THREE.ShapeUtils.triangulateShape(outer.map((q) => new THREE.Vector2(q[0], q[1])), holes.map((h) => h.map((q) => new THREE.Vector2(q[0], q[1])))), all = [outer].concat(holes).flat(), vi = all.map((q) => g.v(q[0], top + 0.05, q[1], 0, 1, 0, q[0] / 4, q[1] / 4, tint[0] * 0.8, tint[1] * 0.8, tint[2] * 0.8));
    for (const [i, j, k2] of tris) { const A = all[i], B = all[j], C = all[k2]; if ((B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]) >= 0) g.tri(vi[i], vi[j], vi[k2]); else g.tri(vi[i], vi[k2], vi[j]); } } catch { /* odd shape */ }
  return true;
}

// A square prism centred at (cx, cz), aligned with (ux, uz), half-width h0 at y0 tapering to h1 at y1, with a top.
function prism(g, cx, cz, ux, uz, h0, h1, y0, y1, tb, tt) {
  const c = (h) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [cx + (ux * a - uz * b) * h, cz + (uz * a + ux * b) * h]);
  const lo = c(h0), hi = c(h1), slope = (h0 - h1) / Math.max(0.01, y1 - y0);
  for (let i = 0; i < 4; i++) {
    const a = lo[i], b = lo[(i + 1) % 4], A = hi[i], B = hi[(i + 1) % 4], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    const n = [dz / L, slope, -dx / L], m = Math.hypot(...n);
    g.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [B[0], y1, B[1]], [A[0], y1, A[1]], [n[0] / m, n[1] / m, n[2] / m], [0, (h0 * 2) / 4, y0 / 4, y1 / 4], tb, tt);
  }
  if (h1 > 0.05) g.quad([hi[0][0], y1, hi[0][1]], [hi[1][0], y1, hi[1][1]], [hi[2][0], y1, hi[2][1]], [hi[3][0], y1, hi[3][1]], UP, [0, h1 / 2, 0, h1 / 2], tt);
}

// A glass pyramid on its footprint: steel-framed glass faces up to an apex, over a dark sunken hall.
function glassPyramid(geo, W, ring, base, H) {
  let A = 0, cx = 0, cz = 0;
  for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length], c = p[0] * q[1] - q[0] * p[1]; A += c; cx += (p[0] + q[0]) * c; cz += (p[1] + q[1]) * c; }
  cx /= 3 * A; cz /= 3 * A;
  const g = geo(cx, cz, "pyramid"), top = [cx, base + H, cz];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.2) continue;
    const ex = dx / L, ez = dz / L, d = (cx - a[0]) * ex + (cz - a[1]) * ez, mx = a[0] + ex * d, mz = a[1] + ez * d; // foot of the apex on this edge
    const run = Math.hypot(cx - mx, cz - mz), slant = Math.hypot(run, H), n = [(mx - cx) / run * H / slant, run / slant, (mz - cz) / run * H / slant];
    const S = 3.3, ia = g.v(a[0], base, a[1], ...n, -d / S, 0), ib = g.v(b[0], base, b[1], ...n, (L - d) / S, 0), it = g.v(top[0], top[1], top[2], ...n, 0, slant / S);
    const ux = dx, uz = dz, vx = cx - a[0], vy = H, vz = cz - a[1]; // wind the face outwards
    if ((0 * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - 0 * vx) * n[2] >= 0) g.tri(ia, ib, it); else g.tri(ia, it, ib);
    W.colliders.addSeg(a[0], a[1], b[0], b[1], "b");
  }
  try { // the hall below, seen through the glass
    const f = geo(cx, cz, "stone"), tris = THREE.ShapeUtils.triangulateShape(ring.map((q) => new THREE.Vector2(q[0], q[1])), []), ids = ring.map((q) => f.v(q[0], base + 0.03, q[1], 0, 1, 0, q[0] / 4, q[1] / 4, 0.25, 0.25, 0.26));
    for (const [i, j, k] of tris) { const P = ring[i], Q = ring[j], R = ring[k]; if ((Q[1] - P[1]) * (R[0] - P[0]) - (Q[0] - P[0]) * (R[1] - P[1]) >= 0) f.tri(ids[i], ids[j], ids[k]); else f.tri(ids[i], ids[k], ids[j]); }
  } catch { /* odd shape */ }
}

// A fountain: stone rim, water, and for the large ones a central column with two bowls.
function fountain(geo, W, ring, name) {
  let cx = 0, cz = 0; for (const q of ring) { cx += q[0]; cz += q[1]; } cx /= ring.length; cz /= ring.length;
  let base = Infinity; for (const q of ring) base = Math.min(base, terrain(q[0], q[1]));
  let per = 0; for (let i = 0; i < ring.length; i++) { const q = ring[(i + 1) % ring.length]; per += Math.hypot(q[0] - ring[i][0], q[1] - ring[i][1]); }
  const A = Math.abs(ringArea(ring)), R = Math.sqrt(A / Math.PI), round = (4 * Math.PI * A) / (per * per) > 0.75, rimH = round ? 0.55 : 0.4, rimW = Math.min(0.6, Math.max(0.3, R * 0.05)), g = geo(cx, cz, "stone"), st = [0.95, 0.92, 0.86], dk = [0.7, 0.68, 0.64];
  const inner = ring.map((q) => { const dx = q[0] - cx, dz = q[1] - cz, l = Math.hypot(dx, dz) || 1, k = Math.max(0.2, (l - rimW) / l); return [cx + dx * k, cz + dz * k]; });
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], q = ring[(i + 1) % ring.length], a2 = inner[i], q2 = inner[(i + 1) % ring.length], dx = q[0] - a[0], dz = q[1] - a[1], L = Math.hypot(dx, dz) || 1;
    g.quad([a[0], base - 0.2, a[1]], [q[0], base - 0.2, q[1]], [q[0], base + rimH, q[1]], [a[0], base + rimH, a[1]], [dz / L, 0, -dx / L], [0, L / 4, 0, 0.2], dk, st);
    g.quad([a[0], base + rimH, a[1]], [q[0], base + rimH, q[1]], [q2[0], base + rimH, q2[1]], [a2[0], base + rimH, a2[1]], UP, [0, L / 4, 0, 0.1], st);
    g.quad([a2[0], base + 0.25, a2[1]], [q2[0], base + 0.25, q2[1]], [q2[0], base + rimH, q2[1]], [a2[0], base + rimH, a2[1]], [-dz / L, 0, dx / L], [0, L / 4, 0, 0.1], dk, st);
    W.colliders.addSeg(a[0], a[1], q[0], q[1], "wall");
  }
  try { // water
    const w = geo(cx, cz, "pool"), tris = THREE.ShapeUtils.triangulateShape(inner.map((q) => new THREE.Vector2(q[0], q[1])), []), ids = inner.map((q) => w.v(q[0], base + 0.38, q[1], 0, 1, 0, 0, 0, 0.04, 0.055, 0.045));
    for (const [i, j, k] of tris) { const P = inner[i], Q = inner[j], S = inner[k]; if ((Q[1] - P[1]) * (S[0] - P[0]) - (Q[0] - P[0]) * (S[1] - P[1]) >= 0) w.tri(ids[i], ids[j], ids[k]); else w.tri(ids[i], ids[k], ids[j]); }
  } catch { /* odd shape */ }
  if (/miroir d.eau, la seine/i.test(name || "")) return; // marble groups: src/palais-antin.js
  if (R < 4 || !round || inGarden(cx, cz)) return; // the Tuileries pools have their jets in src/tuileries.js
  if (R > 12) { // a large pool (the Grand Bassin): only a low centre with its jet
    const pg = geo(cx, cz, "stone"), y = base + 0.38;
    for (let k = 0; k < 12; k++) { const a0 = (k / 12) * Math.PI * 2, a1 = ((k + 1) / 12) * Math.PI * 2, r = 1.2; pg.quad([cx + Math.cos(a0) * r, y - 0.3, cz + Math.sin(a0) * r], [cx + Math.cos(a1) * r, y - 0.3, cz + Math.sin(a1) * r], [cx + Math.cos(a1) * r * 0.7, y + 0.9, cz + Math.sin(a1) * r * 0.7], [cx + Math.cos(a0) * r * 0.7, y + 0.9, cz + Math.sin(a0) * r * 0.7], [Math.cos((a0 + a1) / 2), 0.3, Math.sin((a0 + a1) / 2)], [k / 12, (k + 1) / 12, 0, 0.3], dk, st); }
    W.colliders.addSeg(cx - 0.1, cz, cx + 0.1, cz, "b", 1.2);
    return;
  }
  const disc = (G, r0, r1, y0, y1, tb, tt, N = 18) => { // a round tier: radius r0 at y0 to r1 at y1, with a top
    let pa = null, pb = null; const top = G.v(cx, y1, cz, 0, 1, 0, 0.5, 0.5, ...tt);
    for (let i = 0; i <= N; i++) { const an = (i / N) * Math.PI * 2, c = Math.cos(an), s = Math.sin(an), ny = (r0 - r1) / Math.max(0.05, y1 - y0), m = Math.hypot(1, ny);
      const a = G.v(cx + c * r0, y0, cz + s * r0, c / m, ny / m, s / m, i / N, 0, ...tb), b = G.v(cx + c * r1, y1, cz + s * r1, c / m, ny / m, s / m, i / N, 1, ...tt), t = G.v(cx + c * r1, y1, cz + s * r1, 0, 1, 0, 0, 0, ...tt);
      if (pa !== null) { G.tri(pa, b, a); G.tri(pa, pb, b); G.tri(top, t, t - 3); } pa = a; pb = b; }
  };
  const k = Math.min(1.1, R / 7), y = base + 0.38;
  disc(g, R * 0.2, R * 0.14, y, y + 2.4 * k, dk, st);                 // pedestal
  disc(g, R * 0.12, R * 0.42, y + 2.4 * k, y + 3.4 * k, dk, st);      // large bowl
  disc(geo(cx, cz, "bronze"), R * 0.07, R * 0.06, y + 3.4 * k, y + 6.2 * k, [0.45, 0.44, 0.36], [0.5, 0.48, 0.38]); // bronze column
  disc(geo(cx, cz, "bronze"), R * 0.05, R * 0.2, y + 6.2 * k, y + 6.8 * k, [0.45, 0.44, 0.36], [0.5, 0.48, 0.38]);  // upper bowl
  disc(geo(cx, cz, "gilt"), R * 0.04, 0.05, y + 6.8 * k, y + 8.2 * k, [1.4, 1.1, 0.45], [1.5, 1.15, 0.5]);         // finial
  W.colliders.addSeg(cx - 0.1, cz, cx + 0.1, cz, "b", R * 0.22);
  void name;
}

// An upright box centred at (mx, mz), `len` long along (ux, uz) and `th` thick, from y0 to y1.
function box(g, mx, mz, ux, uz, len, th, y0, y1, tint) {
  const hx = (ux * len) / 2, hz = (uz * len) / 2, px = (-uz * th) / 2, pz = (ux * th) / 2;
  const c = [[mx - hx - px, mz - hz - pz], [mx + hx - px, mz + hz - pz], [mx + hx + px, mz + hz + pz], [mx - hx + px, mz - hz + pz]];
  const dk = [tint[0] * 0.75, tint[1] * 0.75, tint[2] * 0.75];
  for (let i = 0; i < 4; i++) {
    const a = c[i], b = c[(i + 1) % 4], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    g.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [dz / L, 0, -dx / L], [0, L / 6.4, y0 / 6.2, y1 / 6.2], dk, tint);
  }
  g.quad([c[0][0], y1, c[0][1]], [c[1][0], y1, c[1][1]], [c[2][0], y1, c[2][1]], [c[3][0], y1, c[3][1]], UP, [0, 0.1, 0, 0.1], tint);
}

// Domes and spires for churches and monuments, from the shape of their footprint. Returns true if it built the roof.
function monumentRoof(b, outer, cx, cz, top, area, tint, geo, cap) {
  let per = 0, rmax = 0;
  for (let i = 0; i < outer.length; i++) { const a = outer[i], q = outer[(i + 1) % outer.length]; per += Math.hypot(q[0] - a[0], q[1] - a[1]); rmax = Math.max(rmax, Math.hypot(a[0] - cx, a[1] - cz)); }
  const round = (4 * Math.PI * area) / (per * per), H = b.h / 10, g = geo(cx, cz, "stone");
  if (b.m === 1 && round > 0.8 && area > 60 && H > 18) { // a dome, drawn tall like those of the Sacré-Cœur
    const R = Math.sqrt(area / Math.PI), hd = R * 1.75, N = 20, M = 9;
    cap(outer, [], top, "stone", tint);
    const ids = [];
    for (let j = 0; j <= M; j++) { const t = j / M, rr = R * Math.cos((t * Math.PI) / 2) * (1 - 0.12 * t), y = top + hd * Math.sin((t * Math.PI) / 2); ids.push([]);
      for (let i = 0; i <= N; i++) { const an = (i / N) * Math.PI * 2, nx = Math.cos(an), nz = Math.sin(an), ny = 0.55 + t; const l = Math.hypot(1, ny); ids[j].push(g.v(cx + nx * rr, y, cz + nz * rr, nx / l, ny / l, nz / l, (i / N) * 6, t * 3, tint[0] * (0.9 + 0.1 * t), tint[1] * (0.9 + 0.1 * t), tint[2] * (0.9 + 0.1 * t))); } }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { g.tri(ids[j][i], ids[j + 1][i], ids[j][i + 1]); g.tri(ids[j][i + 1], ids[j + 1][i], ids[j + 1][i + 1]); }
    return true;
  }
  if (area < 260 && H > 26 && round > 0.6) { // a tower: pointed roof (or, for the obelisk and columns, a simple point)
    const hs = b.m === 1 ? rmax * 1.5 : rmax * 0.9, apex = g.v(cx, top + hs, cz, 0, 1, 0, 0.5, 1, tint[0], tint[1], tint[2]);
    for (let i = 0; i < outer.length; i++) { const a = outer[i], q = outer[(i + 1) % outer.length], dx = q[0] - a[0], dz = q[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = dz / L, nz = -dx / L;
      const ia = g.v(a[0], top, a[1], nx * 0.8, 0.6, nz * 0.8, 0, 0, tint[0] * 0.9, tint[1] * 0.9, tint[2] * 0.9), iq = g.v(q[0], top, q[1], nx * 0.8, 0.6, nz * 0.8, 1, 0, tint[0] * 0.9, tint[1] * 0.9, tint[2] * 0.9); g.tri(ia, apex, iq); }
    return true;
  }
  return false;
}
