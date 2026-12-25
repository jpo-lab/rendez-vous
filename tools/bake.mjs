// Turns the raw downloads in data/raw/ into the compact map the game loads (data/paris.json.gz).
// Run after tools/fetch.mjs:  node tools/bake.mjs
import { readFileSync, writeFileSync, existsSync } from "fs";
import { gzipSync } from "zlib";
import { fileURLToPath } from "url";
import { AREA, OLD_BOX, project, LAT0, LON0, KX, KZ } from "./area.mjs";
import { openMNH } from "./mnh.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const RAW = root + "data/raw/";
const load = (f) => JSON.parse(readFileSync(RAW + f, "utf8"));
const t0 = Date.now();
const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6) + "s", ...a);
const cm = (v) => Math.round(v * 100);

// ---------- geometry helpers ----------
const P = (c) => project(c[1], c[0]);
function area(r) { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; }
function openRing(r) { const a = r[0], b = r[r.length - 1]; return Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01 ? r.slice(0, -1) : r; }
function dp(pts, tol) { // Douglas-Peucker on an open polyline
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(); if (b - a < 2) continue;
    const ax = pts[a][0], az = pts[a][1], dx = pts[b][0] - ax, dz = pts[b][1] - az, L = Math.hypot(dx, dz) || 1e-9;
    let bi = -1, bd = tol;
    for (let i = a + 1; i < b; i++) {
      const d = L < 1e-6 ? Math.hypot(pts[i][0] - ax, pts[i][1] - az) : Math.abs((pts[i][0] - ax) * dz - (pts[i][1] - az) * dx) / L;
      if (d > bd) { bd = d; bi = i; }
    }
    if (bi >= 0) { keep[bi] = 1; st.push([a, bi], [bi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
function simplifyRing(r, tol) { // closed ring without repeated end point
  if (r.length < 5) return r;
  let far = 0, fd = -1;
  for (let i = 1; i < r.length; i++) { const d = Math.hypot(r[i][0] - r[0][0], r[i][1] - r[0][1]); if (d > fd) { fd = d; far = i; } }
  const a = dp(r.slice(0, far + 1), tol), b = dp(r.slice(far).concat([r[0]]), tol);
  const out = a.slice(0, -1).concat(b.slice(0, -1));
  return out.length >= 3 ? out : r;
}
function pointInRing(x, z, r) {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const xi = r[i][0], zi = r[i][1], xj = r[j][0], zj = r[j][1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
function polysOf(geom) {
  if (!geom) return [];
  const list = geom.type === "MultiPolygon" ? geom.coordinates : geom.type === "Polygon" ? [geom.coordinates] : [];
  return list.map((rings) => rings.map((r) => openRing(r.map(P))).filter((r) => r.length >= 3)).filter((p) => p.length);
}
const flat = (r) => { const o = []; let px = 0, pz = 0; for (const p of r) { const x = cm(p[0]), z = cm(p[1]); o.push(x - px, z - pz); px = x; pz = z; } return o; };

// ---------- extents ----------
const meta = load("dtm.json");
const [gx0, gzN] = project(meta.N, meta.W), [gx1, gzS] = project(meta.S, meta.E);
const NX = meta.nx, NZ = meta.nz, SX = (gx1 - gx0) / NX, SZ = (gzS - gzN) / NZ;
const X0 = gx0 + SX / 2, Z0 = gzN + SZ / 2; // centre of cell (0,0)
const [bx0, bz0] = project(AREA.box.N, AREA.box.W), [bx1, bz1] = project(AREA.box.S, AREA.box.E);
log(`grid ${NX}x${NZ}, cell ${SX.toFixed(2)}x${SZ.toFixed(2)} m; box x ${bx0.toFixed(0)}..${bx1.toFixed(0)}, z ${bz0.toFixed(0)}..${bz1.toFixed(0)}`);

// ---------- the region kept ----------
// The v0.3 box, the 5th, 6th and 7th arrondissements (official outlines, Ville de Paris) and the triangle of the
// 15th between Boulevard Garibaldi, Rue Lecourbe and Rue de Lourmel (corners where those streets meet in
// OpenStreetMap), each with a 60 m margin so that both sides of the boundary streets are built.
const REG = 10, REGW = Math.ceil((gx1 - gx0) / REG), REGH = Math.ceil((gzS - gzN) / REG), region = new Uint8Array(REGW * REGH);
function fillRegion(ring) {
  let z0 = Infinity, z1 = -Infinity; for (const q of ring) { z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
  for (let j = Math.max(0, Math.floor((z0 - gzN) / REG)); j <= Math.min(REGH - 1, Math.ceil((z1 - gzN) / REG)); j++) {
    const z = gzN + (j + 0.5) * REG, xs = [];
    for (let a = 0, b = ring.length - 1; a < ring.length; b = a++) { const za = ring[a][1], zb = ring[b][1]; if ((za > z) !== (zb > z)) xs.push(ring[a][0] + ((z - za) / (zb - za)) * (ring[b][0] - ring[a][0])); }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.max(0, Math.ceil((xs[k] - gx0) / REG - 0.5)); i <= Math.min(REGW - 1, Math.floor((xs[k + 1] - gx0) / REG - 0.5)); i++) region[j * REGW + i] = 1;
  }
}
{
  const [ox0, oz0] = project(OLD_BOX.N, OLD_BOX.W), [ox1, oz1] = project(OLD_BOX.S, OLD_BOX.E);
  fillRegion([[ox0, oz0], [ox1, oz0], [ox1, oz1], [ox0, oz1]]);
  if (existsSync(RAW + "arrondissements.geojson")) for (const f of load("arrondissements.geojson").features) {
    if (![5, 6, 7].includes(f.properties.c_ar)) continue;
    const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
    for (const poly of polys) fillRegion(poly[0].map((c) => project(c[1], c[0])));
  }
  // the triangle of the 15th
  const lines = { g: [], c: [], l: [] };
  for (const e of load("osm-roads.json").elements) {
    const n = (e.tags || {}).name || ""; if (e.type !== "way" || !e.geometry) continue;
    const k = n === "Boulevard Garibaldi" ? "g" : n === "Rue Lecourbe" ? "c" : n === "Rue de Lourmel" ? "l" : null;
    if (k) lines[k].push(e.geometry.map((q) => project(q.lat, q.lon)));
  }
  const meet = (A, B) => { // where two streets come closest (they usually cross)
    let best = Infinity, at = null;
    for (const a of A) for (const p of a) for (const b of B) for (let i = 0; i + 1 < b.length; i++) {
      const u = b[i], v = b[i + 1], dx = v[0] - u[0], dz = v[1] - u[1], L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((p[0] - u[0]) * dx + (p[1] - u[1]) * dz) / L)) : 0;
      const x = u[0] + dx * t, z = u[1] + dz * t, d = Math.hypot(p[0] - x, p[1] - z); if (d < best) { best = d; at = [(p[0] + x) / 2, (p[1] + z) / 2]; }
    }
    return { at, gap: best };
  };
  if (lines.g.length && lines.c.length && lines.l.length) {
    // Garibaldi meets Lecourbe, Lecourbe meets Lourmel; at the top, Lourmel and Garibaldi both end on Boulevard de Grenelle
    const gc = meet(lines.g, lines.c).at, cl = meet(lines.c, lines.l).at;
    const far = (ls, from) => { let best = -1, at = null; for (const l of ls) for (const q of l) { const d = Math.hypot(q[0] - from[0], q[1] - from[1]); if (d > best) { best = d; at = q; } } return at; };
    const corners = [gc, cl, far(lines.l, cl), far(lines.g, gc)];
    fillRegion(corners);
    const ll = (q) => [(LAT0 - q[1] / KZ).toFixed(5), (LON0 + q[0] / KX).toFixed(5)].join(",");
    log("15th area corners (Garibaldi x Lecourbe, Lecourbe x Lourmel, top of Lourmel, top of Garibaldi):", corners.map(ll).join("  "));
  } else log("15th triangle: streets not found in osm-roads.json");
  // the wedge of the 15th between Avenue de Suffren, Boulevard de Grenelle and the Seine (Dupleix, Rue du Laos,
  // Rue Jean Rey): outside both the 7th and the triangle, so it used to be left out (2026-11-24)
  const wedge = { s: [], g: [] };
  for (const e of load("osm-roads.json").elements) {
    const n = (e.tags || {}).name; if (e.type !== "way" || !e.geometry) continue;
    if (n === "Avenue de Suffren") wedge.s.push(...e.geometry); else if (n === "Boulevard de Grenelle") wedge.g.push(...e.geometry);
  }
  if (wedge.s.length && wedge.g.length) {
    const gS = Math.min(...wedge.g.map((q) => q.lat)); // Grenelle's south end, where Garibaldi starts
    const g = wedge.g.sort((a, b) => b.lat - a.lat), s = wedge.s.filter((q) => q.lat >= gS - 0.0005).sort((a, b) => a.lat - b.lat);
    fillRegion([...g, ...s].map((q) => project(q.lat, q.lon)));
  } else log("Suffren / Grenelle wedge: streets not found in osm-roads.json");
  const grown = region.slice(); // margin: 6 cells
  for (let j = 0; j < REGH; j++) for (let i = 0; i < REGW; i++) if (region[j * REGW + i]) for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) { if (a * a + b * b > 36) continue; const ii = i + a, jj = j + b; if (ii >= 0 && jj >= 0 && ii < REGW && jj < REGH) grown[jj * REGW + ii] = 1; }
  region.set(grown);
  log("region kept", ((region.reduce((n, v) => n + v, 0) * REG * REG) / 1e6).toFixed(1), "km2");
}
const inRegion = (x, z) => { const i = Math.floor((x - gx0) / REG), j = Math.floor((z - gzN) / REG); return i >= 0 && j >= 0 && i < REGW && j < REGH && region[j * REGW + i] === 1; };

// ---------- elevation ----------
const rawBuf = readFileSync(RAW + "dtm.bin");
const dtm = new Float32Array(rawBuf.buffer, rawBuf.byteOffset, NX * NZ).slice();
{ // fill no-data cells from their neighbours
  let bad = 0;
  for (let pass = 0; pass < 40; pass++) {
    let left = 0;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i; if (dtm[k] > -100 && dtm[k] < 1000) continue;
      let s = 0, n = 0;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= NX || b >= NZ) continue; const v = dtm[b * NX + a]; if (v > -100 && v < 1000) { s += v; n++; } }
      if (n) { dtm[k] = s / n; bad++; } else left++;
    }
    if (!left) break;
  }
  if (bad) log("filled", bad, "no-data elevation cells");
}
function sample(grid, x, z) {
  let fx = (x - X0) / SX, fz = (z - Z0) / SZ;
  fx = Math.max(0, Math.min(NX - 1.001, fx)); fz = Math.max(0, Math.min(NZ - 1.001, fz));
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * NX + i;
  return (grid[k] * (1 - u) + grid[k + 1] * u) * (1 - v) + (grid[k + NX] * (1 - u) + grid[k + NX + 1] * u) * v;
}

// ---------- surface mask (0.5 m) from the Paris street plan ----------
const MS = 0.5, MX0 = gx0, MZ0 = gzN, MW = Math.ceil((gx1 - gx0) / MS), MH = Math.ceil((gzS - gzN) / MS);
const mask = new Uint8Array(MW * MH);
const M = { CH: 1, TR: 2, TP: 3, IL: 4, AM: 5, ES: 6, EV: 7, RA: 8, EAU: 9, PL: 10 };
const ZEBRA = 0x80;
function fillPoly(rings, val, or = false) {
  let z0 = Infinity, z1 = -Infinity;
  for (const p of rings[0]) { z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  const j0 = Math.max(0, Math.floor((z0 - MZ0) / MS)), j1 = Math.min(MH - 1, Math.ceil((z1 - MZ0) / MS));
  const xs = [];
  for (let j = j0; j <= j1; j++) {
    const z = MZ0 + (j + 0.5) * MS; xs.length = 0;
    for (const r of rings) for (let a = 0, b = r.length - 1; a < r.length; b = a++) {
      const za = r[a][1], zb = r[b][1];
      if ((za > z) !== (zb > z)) xs.push(r[a][0] + ((z - za) / (zb - za)) * (r[b][0] - r[a][0]));
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const i0 = Math.max(0, Math.ceil((xs[k] - MX0) / MS - 0.5)), i1 = Math.min(MW - 1, Math.floor((xs[k + 1] - MX0) / MS - 0.5));
      if (or) for (let i = i0; i <= i1; i++) mask[j * MW + i] |= val; else mask.fill(val, j * MW + i0, j * MW + i1 + 1);
    }
  }
}
const maskAt = (x, z) => { const i = Math.floor((x - MX0) / MS), j = Math.floor((z - MZ0) / MS); return i < 0 || j < 0 || i >= MW || j >= MH ? 0 : mask[j * MW + i]; };
const surfAt = (x, z) => maskAt(x, z) & 0x7f;

function readLayer(file, tol, minArea = 0.6) {
  const out = [];
  if (!existsSync(RAW + file)) { log("missing", file); return out; }
  for (const f of load(file).features) for (const rings of polysOf(f.geometry)) {
    let rs = rings.map((r) => simplifyRing(r, tol)).filter((r) => r.length >= 3);
    if (!rs.length || Math.abs(area(rs[0])) < minArea || !rs[0].some((q) => inRegion(q[0], q[1]))) continue;
    rs = rs.map((r, i) => ((area(r) > 0) === (i === 0) ? r : r.slice().reverse())); // outer positive, holes negative
    rs = [rs[0], ...rs.slice(1).filter((r) => Math.abs(area(r)) > 0.3)];
    out.push({ rings: rs });
  }
  return out;
}
const L = {
  ch: readLayer("chaussees.geojson", 0.06), tr: readLayer("trottoirs.geojson", 0.06), tp: readLayer("terrepleins.geojson", 0.06),
  il: readLayer("ilots.geojson", 0.05, 0.3), am: readLayer("airesmixtes.geojson", 0.06), es: readLayer("escaliers.geojson", 0.06),
  ev: readLayer("espacesverts.geojson", 0.15, 4), ra: readLayer("rampes.geojson", 0.06), eau: readLayer("eau.geojson", 0.3, 50),
};
// Paved courts that the Paris plan files as green space: [lat, lon] of a point inside. They become stone paving (pl).
const PAVED = [[48.8608, 2.3350]]; // Cour Napoléon, Louvre
L.pl = [];
L.ev = L.ev.filter((p) => { if (!PAVED.some(([la, lo]) => { const q = project(la, lo); return pointInRing(q[0], q[1], p.rings[0]); })) return true; L.pl.push(p); return false; });
// Tunnel centrelines (any kind of way), to recognise surfaces that are in fact underground.
const tunnelPts = new Map();
for (const f of load("troncons.json")) {
  if (!f.g || f.g.type !== "LineString" || !(parseInt(f.p.position_par_rapport_au_sol) < 0)) continue;
  const pts = f.g.coordinates.map(P);
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4));
    for (let k = 0; k <= n; k++) { const x = a[0] + ((b[0] - a[0]) * k) / n, z = a[1] + ((b[1] - a[1]) * k) / n, key = Math.floor(x / 12) + "," + Math.floor(z / 12); let l = tunnelPts.get(key); if (!l) tunnelPts.set(key, (l = [])); l.push([x, z]); } }
}
const nearTunnel = (x, z, d) => { const ci = Math.floor(x / 12), cj = Math.floor(z / 12); for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (const q of tunnelPts.get(i + "," + j) || []) if (Math.hypot(q[0] - x, q[1] - z) < d) return true; return false; };
function lattice(rings, step, fn) { // calls fn(x, z) for points on a grid inside the polygon
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const q of rings[0]) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
  for (let z = z0 + step / 2; z < z1; z += step) for (let x = x0 + step / 2; x < x1; x += step) if (pointInRing(x, z, rings[0]) && !rings.slice(1).some((r) => pointInRing(x, z, r))) fn(x, z);
}
for (const [k, v] of [["eau", M.EAU], ["ev", M.EV], ["pl", M.PL], ["ch", M.CH], ["am", M.AM]]) for (const p of L[k]) fillPoly(p.rings, v);
{ // pavements that lie on top of a carriageway and along a tunnel are underground (pedestrian underpasses, tunnel walkways)
  const before = L.tr.length;
  L.tr = L.tr.filter((p) => { let n = 0, on = 0, tu = 0; lattice(p.rings, 1.5, (x, z) => { n++; if (surfAt(x, z) === M.CH) on++; if (nearTunnel(x, z, 12)) tu++; }); return !(n > 3 && on > n * 0.5 && tu > n * 0.5); });
  log("underground pavements dropped", before - L.tr.length);
}
for (const [k, v] of [["tr", M.TR], ["tp", M.TP], ["il", M.IL], ["es", M.ES], ["ra", M.RA]]) for (const p of L[k]) fillPoly(p.rings, v);
// coarse map of where the City of Paris plan has any coverage at all
const CG = 32, cover = new Set();
for (let j = 0; j < MH; j += 8) for (let i = 0; i < MW; i += 8) if (mask[j * MW + i]) cover.add(Math.floor((MX0 + i * MS) / CG) + "," + Math.floor((MZ0 + j * MS) / CG));
const inParisPlan = (x, z) => cover.has(Math.floor(x / CG) + "," + Math.floor(z / CG));
const zebraRaw = readLayer("passages.geojson", 0.05, 1);
for (const p of zebraRaw) fillPoly(p.rings, ZEBRA, true);
log("layers", Object.entries(L).map(([k, v]) => k + ":" + v.length + "/" + v.reduce((s, p) => s + p.rings.reduce((t, r) => t + r.length, 0), 0)).join(" "), "zebra:" + zebraRaw.length);

// ---------- roads (IGN BD TOPO) ----------
const CARNAT = new Set(["Route à 1 chaussée", "Route à 2 chaussées", "Rond-point", "Bretelle", "Type autoroutier"]);
const WIMP = { 1: 14, 2: 12, 3: 10, 4: 8, 5: 6, 6: 4.5 };
const nodeId = new Map(), nodes = [];
const nid = (c) => { const k = c[0].toFixed(7) + "," + c[1].toFixed(7); let i = nodeId.get(k); if (i === undefined) { i = nodes.length; nodeId.set(k, i); const p = P(c); nodes.push({ x: p[0], z: p[1], zt: c[2], roads: [] }); } return i; };
const names = [], nameIdx = new Map();
const nameOf = (s) => { if (!s) return -1; let i = nameIdx.get(s); if (i === undefined) { i = names.length; names.push(s); nameIdx.set(s, i); } return i; };
const roads = [];
let nTunnel = 0;
for (const f of load("troncons.json")) {
  const p = f.p, g = f.g;
  if (!g || g.type !== "LineString" || g.coordinates.length < 2) continue;
  if (!CARNAT.has(p.nature)) continue;
  const lvl = parseInt(p.position_par_rapport_au_sol) || 0;
  if (lvl < 0) { nTunnel++; continue; }
  const c = g.coordinates;
  const pts = c.map(P);
  if (!pts.some((q) => inRegion(q[0], q[1]))) continue;
  let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  if (len < 0.3) continue;
  const w = p.largeur_de_chaussee > 2 ? Math.min(40, p.largeur_de_chaussee) : WIMP[p.importance] || 6;
  const r = { pts, a: nid(c[0]), b: nid(c[c.length - 1]), w, len, lvl, name: nameOf(p.nom_voie_ban_gauche || p.nom_voie_ban_droite || p.nom_collaboratif_gauche || p.nom_collaboratif_droite || ""),
    one: p.sens_de_circulation === "Sens direct" ? 1 : p.sens_de_circulation === "Sens inverse" ? -1 : 0, lanes: p.nombre_de_voies || 0, imp: parseInt(p.importance) || 5,
    kind: p.nature === "Rond-point" ? 2 : p.nature === "Bretelle" ? 3 : p.nature === "Type autoroutier" ? 4 : 1, restricted: p.acces_vehicule_leger !== "Libre" };
  nodes[r.a].roads.push(r); nodes[r.b].roads.push(r);
  roads.push(r);
}
log("roads", roads.length, "nodes", nodes.length, "tunnels dropped", nTunnel, "bridges", roads.filter((r) => r.lvl > 0).length);

// densified centreline samples (every ~2 m) with smoothed ground heights
const DS = 2;
for (const r of roads) {
  const s = []; let acc = 0;
  for (let i = 0; i < r.pts.length - 1; i++) {
    const a = r.pts[i], b = r.pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / DS));
    for (let k = i === 0 ? 0 : 1; k <= n; k++) s.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, acc + (l * k) / n]);
    acc += l;
  }
  r.s = s;
}
// Centrelines from IGN are accurate to about 2.5 m; the kerb survey is accurate to centimetres.
// Slide each centreline to the middle of its surveyed carriageway and measure the real width.
let nCentred = 0;
for (const r of roads) {
  if (r.lvl !== 0) continue;
  const n = r.s.length, off = new Array(n).fill(null), wid = [];
  for (let i = 0; i < n; i++) {
    const p = r.s[i], q = r.s[Math.min(n - 1, i + 1)], o = r.s[Math.max(0, i - 1)], l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1, nx = (q[1] - o[1]) / l, nz = -(q[0] - o[0]) / l;
    const here = surfAt(p[0], p[1]); if (here === M.TP || here === M.IL) continue; // running along a median
    let c0 = null; for (const d of [0, 1, -1, 2, -2, 3, -3]) if (surfAt(p[0] + nx * d, p[1] + nz * d) === M.CH) { c0 = d; break; }
    if (c0 === null) continue;
    let dr = c0, dl = c0;
    while (dr - c0 < 26 && surfAt(p[0] + nx * (dr + 0.5), p[1] + nz * (dr + 0.5)) === M.CH) dr += 0.5;
    while (c0 - dl < 26 && surfAt(p[0] + nx * (dl - 0.5), p[1] + nz * (dl - 0.5)) === M.CH) dl -= 0.5;
    const w = dr - dl + 0.5;
    if (dr - c0 >= 26 || c0 - dl >= 26 || w > Math.max(2.2 * r.w, r.w + 10)) continue; // open square or the mouth of a junction
    off[i] = (dr + dl) / 2; wid.push(w);
  }
  if (wid.length < 3 || wid.length < n * 0.3) continue;
  wid.sort((a, b) => a - b); r.w = Math.max(2.5, wid[wid.length >> 1]); r.measured = true; nCentred++;
  // median filter, fill the gaps, smooth, and fade to zero at the junctions (which stay where they are)
  const med = off.map((_, i) => { const v = []; for (let k = Math.max(0, i - 4); k <= Math.min(n - 1, i + 4); k++) if (off[k] !== null) v.push(off[k]); v.sort((a, b) => a - b); return v.length ? v[v.length >> 1] : null; });
  let last = med.find((v) => v !== null) ?? 0; const fil = med.map((v) => (v === null ? last : (last = v)));
  const sm = fil.map((_, i) => { let t = 0, c = 0; for (let k = Math.max(0, i - 3); k <= Math.min(n - 1, i + 3); k++) { t += fil[k]; c++; } return t / c; });
  const moved = r.s.map((p, i) => {
    const q = r.s[Math.min(n - 1, i + 1)], o = r.s[Math.max(0, i - 1)], l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1, nx = (q[1] - o[1]) / l, nz = -(q[0] - o[0]) / l;
    const fade = Math.max(0, Math.min(1, p[2] / 9, (r.len - p[2]) / 9)), d = Math.max(-4, Math.min(4, sm[i])) * fade;
    return [p[0] + nx * d, p[1] + nz * d, p[2]];
  });
  r.s = moved;
}
log("centrelines moved to the middle of their surveyed carriageway", nCentred);
// The survey keeps some bridge decks in the ground (e.g. Rue du Rocher over Rue de Madrid: a 7 m ridge across the streets
// below, 2026-12-01). Decks are drawn separately, so the ground under them is rebuilt from the cells around:
// cells within half the deck's width + 2.5 m of a bridge centreline, 4 m clear of its ends, refilled from their neighbours.
const dtmDeck = dtm.slice(); // the survey as it was, for bridge heights
{
  const mask = new Uint8Array(NX * NZ); let nm = 0;
  for (const r of roads) {
    if (!(r.lvl > 0)) continue;
    const R = r.w / 2 + 2.5;
    for (let i = 0; i < r.s.length - 1; i++) {
      const a = r.s[i], b = r.s[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], LL = dx * dx + dz * dz || 1e-9;
      const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - R - X0) / SX)), i1 = Math.min(NX - 1, Math.ceil((Math.max(a[0], b[0]) + R - X0) / SX));
      const j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - R - Z0) / SZ)), j1 = Math.min(NZ - 1, Math.ceil((Math.max(a[1], b[1]) + R - Z0) / SZ));
      for (let j = j0; j <= j1; j++) for (let ii = i0; ii <= i1; ii++) {
        const x = X0 + ii * SX, z = Z0 + j * SZ; let t = ((x - a[0]) * dx + (z - a[1]) * dz) / LL; t = Math.max(0, Math.min(1, t));
        const along = a[2] + (b[2] - a[2]) * t; if (along < 4 || along > r.len - 4) continue;
        if (Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz) <= R) { const c = j * NX + ii; if (!mask[c]) { mask[c] = 1; nm++; } }
      }
    }
  }
  for (let pass = 0; pass < 60; pass++) {
    let left = 0; const next = [];
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i; if (mask[k] !== 1) continue;
      let sum = 0, n = 0;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= NX || b >= NZ) continue; const q = b * NX + a; if (mask[q] !== 1) { sum += dtm[q]; n++; } }
      if (n) next.push([k, sum / n]); else left++;
    }
    for (const [k, v] of next) { dtm[k] = v; mask[k] = 2; }
    if (!left) break;
  }
  log("ground under bridge decks rebuilt from its surroundings:", nm, "cells");
}
for (const r of roads) {
  const s = r.s;
  r.pts = dp(s.map((p) => [p[0], p[1]]), 0.12);
  const raw = s.map((p) => sample(dtm, p[0], p[1]));
  r.h = raw.map((_, i) => { let t = 0, n = 0; for (let k = Math.max(0, i - 4); k <= Math.min(raw.length - 1, i + 4); k++) { t += raw[k]; n++; } return t / n; });
}
// junction heights: mean of the incident at-grade road ends; then pin every profile to its junctions
for (const n of nodes) {
  const hs = n.roads.filter((r) => r.lvl === 0).map((r) => (nodes[r.a] === n ? r.h[0] : r.h[r.h.length - 1]));
  n.h = hs.length ? hs.reduce((a, b) => a + b, 0) / hs.length : NaN;
}
// bridges: end heights from the ground junctions, interior junctions by relaxation
{
  const bn = new Set(); for (const r of roads) if (r.lvl > 0) { bn.add(nodes[r.a]); bn.add(nodes[r.b]); }
  const free = [...bn].filter((n) => Number.isNaN(n.h));
  for (const n of free) n.h = n.zt > -500 ? n.zt : sample(dtmDeck, n.x, n.z);
  for (let it = 0; it < 400; it++) for (const n of free) {
    let s = 0, w = 0;
    for (const r of n.roads) { if (r.lvl <= 0) continue; const o = nodes[r.a] === n ? nodes[r.b] : nodes[r.a]; s += o.h / r.len; w += 1 / r.len; }
    if (w) n.h = s / w;
  }
}
for (const r of roads) {
  const ha = nodes[r.a].h, hb = nodes[r.b].h, n = r.h.length;
  if (r.lvl > 0) r.h = r.s.map((p) => ha + ((hb - ha) * p[2]) / r.len);
  else { const da = ha - r.h[0], db = hb - r.h[n - 1]; r.h = r.h.map((h, i) => h + da + ((db - da) * r.s[i][2]) / r.len); }
}

// ---------- road surface: granite setts or asphalt, from OpenStreetMap where it knows ----------
if (existsSync(RAW + "osm-roads.json")) {
  const OG = 20, og = new Map(); let nSett = 0;
  for (const e of load("osm-roads.json").elements) {
    const t = e.tags || {}; if (e.type !== "way" || !t.highway || !t.surface || !e.geometry) continue;
    const sett = /^(sett|cobblestone|unhewn_cobblestone)$/.test(t.surface), pts = e.geometry.map((g) => project(g.lat, g.lon));
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      for (let k = 0; k <= n; k++) { const x = a[0] + ((b[0] - a[0]) * k) / n, z = a[1] + ((b[1] - a[1]) * k) / n, key = Math.floor(x / OG) + "," + Math.floor(z / OG); let c = og.get(key); if (!c) og.set(key, (c = [])); c.push([x, z, (b[0] - a[0]) / l, (b[1] - a[1]) / l, sett]); } }
  }
  for (const r of roads) {
    let yes = 0, no = 0;
    for (let i = 1; i < r.s.length - 1; i += 4) {
      const p = r.s[i], q = r.s[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l; let best = null, bd = 9;
      for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (const o of og.get(Math.floor(p[0] / OG) + a + "," + (Math.floor(p[1] / OG) + c)) || []) { const d = Math.hypot(o[0] - p[0], o[1] - p[1]); if (d < bd && Math.abs(o[2] * ux + o[3] * uz) > 0.7) { bd = d; best = o; } }
      if (best) best[4] ? yes++ : no++;
    }
    r.sett = yes > no && yes > 0; if (r.sett) nSett++;
  }
  log("streets paved with setts according to OpenStreetMap", nSett);
}

// ---------- flattened ground: level across each street, following its centreline ----------
const ground = dtm.slice();
{
  const key = new Float32Array(NX * NZ).fill(1e9), hr = new Float32Array(NX * NZ);
  for (const r of roads) {
    if (r.lvl !== 0) continue;
    const hw = r.w / 2, R = hw + 10;
    for (let i = 0; i < r.s.length - 1; i++) {
      const a = r.s[i], b = r.s[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], LL = dx * dx + dz * dz || 1e-9;
      const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - R - X0) / SX)), i1 = Math.min(NX - 1, Math.ceil((Math.max(a[0], b[0]) + R - X0) / SX));
      const j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - R - Z0) / SZ)), j1 = Math.min(NZ - 1, Math.ceil((Math.max(a[1], b[1]) + R - Z0) / SZ));
      for (let j = j0; j <= j1; j++) for (let ii = i0; ii <= i1; ii++) {
        const x = X0 + ii * SX, z = Z0 + j * SZ;
        let t = ((x - a[0]) * dx + (z - a[1]) * dz) / LL; t = Math.max(0, Math.min(1, t));
        const d = Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
        if (d > R) continue;
        const kk = Math.max(0, d - hw) + 0.001 * d, c = j * NX + ii;
        if (kk < key[c]) { key[c] = kk; hr[c] = r.h[i] + (r.h[i + 1] - r.h[i]) * t; }
      }
    }
  }
  for (let c = 0; c < NX * NZ; c++) {
    if (key[c] > 1e8) continue;
    let u = (key[c] - 3) / 7; u = Math.max(0, Math.min(1, u)); u = u * u * (3 - 2 * u);
    ground[c] = hr[c] + (dtm[c] - hr[c]) * u;
  }
}
// underpass ramps: the tunnels are not modelled, so fill the trenches level with their surroundings
for (const p of L.ra) {
  const r = p.rings[0]; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const q of r) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
  const cells = [], rim = [];
  for (let j = Math.floor((z0 - 8 - Z0) / SZ); j <= Math.ceil((z1 + 8 - Z0) / SZ); j++) for (let i = Math.floor((x0 - 8 - X0) / SX); i <= Math.ceil((x1 + 8 - X0) / SX); i++) {
    if (i < 0 || j < 0 || i >= NX || j >= NZ) continue;
    const x = X0 + i * SX, z = Z0 + j * SZ;
    let d = Infinity; for (let a = 0, b = r.length - 1; a < r.length; b = a++) { const dx = r[a][0] - r[b][0], dz = r[a][1] - r[b][1], LL = dx * dx + dz * dz || 1e-9; let t = ((x - r[b][0]) * dx + (z - r[b][1]) * dz) / LL; t = Math.max(0, Math.min(1, t)); d = Math.min(d, Math.hypot(x - r[b][0] - t * dx, z - r[b][1] - t * dz)); }
    if (pointInRing(x, z, r) || d < 3) cells.push(j * NX + i); else if (d < 8) rim.push([x, z, ground[j * NX + i]]);
  }
  if (!rim.length) continue;
  for (const c of cells) {
    const x = X0 + (c % NX) * SX, z = Z0 + Math.floor(c / NX) * SZ; let s = 0, w = 0;
    for (const q of rim) { const ww = 1 / ((x - q[0]) ** 2 + (z - q[1]) ** 2 + 1); s += q[2] * ww; w += ww; }
    ground[c] = Math.max(ground[c], s / w);
  }
}
const G = (x, z) => sample(ground, x, z);
log("ground flattened");

// ---------- bridges: deck zones ----------
const bridges = [];
// Does bridge r cross an at-grade street, away from the river (no water within 40 m of it)?
function overStreet(r) {
  for (const p of r.s) for (let a = 0; a < 8; a++) { const an = (a / 8) * Math.PI * 2; for (const d of [10, 25, 40]) if (surfAt(p[0] + Math.cos(an) * d, p[1] + Math.sin(an) * d) === M.EAU) return false; }
  const cross = (a, b, c, d) => { const den = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]); if (Math.abs(den) < 1e-9) return false; const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / den, u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / den; return t > 0.05 && t < 0.95 && u >= 0 && u <= 1; };
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const p of r.s) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  for (const q of roads) {
    if (q.lvl !== 0 || q === r) continue;
    if (!q.s.some((p) => p[0] > x0 - 30 && p[0] < x1 + 30 && p[1] > z0 - 30 && p[1] < z1 + 30)) continue;
    for (let i = 0; i < r.s.length - 1; i++) for (let k = 0; k < q.s.length - 1; k++) if (cross(r.s[i], r.s[i + 1], q.s[k], q.s[k + 1])) return true;
  }
  return false;
}
for (const r of roads) {
  if (r.lvl <= 0) continue;
  const lefts = [], rights = [];
  for (let i = 1; i < r.s.length - 1; i += 2) {
    const a = r.s[i - 1], b = r.s[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = dz / l, nz = -dx / l; // right-hand normal
    for (const [sgn, arr] of [[1, rights], [-1, lefts]]) {
      let d = 0; while (d < 30) { const m = surfAt(r.s[i][0] + nx * sgn * (d + 0.5), r.s[i][1] + nz * sgn * (d + 0.5)); if (m === 0 || m === M.EAU || m === M.EV) break; d += 0.5; }
      arr.push(d);
    }
  }
  const med = (a) => (a.length ? a.slice().sort((p, q) => p - q)[a.length >> 1] : 0);
  let wl = med(lefts), wr = med(rights);
  if (wl < 1.5 || wl >= 30) wl = r.w / 2 + 1.5; if (wr < 1.5 || wr >= 30) wr = r.w / 2 + 1.5;
  // A bridge over another street (not near the river) measures on across the paved street below to the buildings
  // (Rue du Rocher over Rue de Madrid came out 48 m wide and lifted the junction below, 2026-12-01): there the
  // deck is the bridge's own carriageway plus 3.5 m of pavement each side. Seine bridges and Place de l'Europe (over the
  // railway) keep their measured width.
  if (!/^pont\b/i.test(names[r.name] || "") && overStreet(r)) { const c = r.w / 2 + 3.5; if (process.argv.includes("--bridges")) console.log("deck capped:", names[r.name] || "(unnamed)", wl.toFixed(1), wr.toFixed(1), "->", c.toFixed(1)); wl = Math.min(wl, c); wr = Math.min(wr, c); }
  r.bridge = bridges.length;
  bridges.push({ p: r.s.flatMap((p, i) => [cm(p[0]), cm(p[1]), cm(r.h[i])]), wl: cm(wl), wr: cm(wr), name: r.name });
}
log("bridges", bridges.length);

// ---------- zebra crossings as oriented rectangles ----------
// nearest road direction, from a coarse grid of centreline samples
const RG = 24, rgrid = new Map();
for (const r of roads) for (let i = 0; i < r.s.length - 1; i++) { const k = Math.floor(r.s[i][0] / RG) + "," + Math.floor(r.s[i][1] / RG); let a = rgrid.get(k); if (!a) rgrid.set(k, (a = [])); a.push([r, i]); }
function nearRoad(x, z, maxD = 40) {
  let best = null, bd = maxD; const ci = Math.floor(x / RG), cj = Math.floor(z / RG), R = Math.ceil(maxD / RG);
  for (let i = ci - R; i <= ci + R; i++) for (let j = cj - R; j <= cj + R; j++) for (const [r, k] of rgrid.get(i + "," + j) || []) {
    const d = Math.hypot(r.s[k][0] - x, r.s[k][1] - z); if (d < bd) { bd = d; best = { r, k, d }; }
  }
  return best;
}
const zebra = [];
for (const p of zebraRaw) {
  const r = p.rings[0]; let cx = 0, cz = 0; for (const q of r) { cx += q[0]; cz += q[1]; } cx /= r.length; cz /= r.length;
  const nr = nearRoad(cx, cz, 30); if (!nr) continue;
  const a = nr.r.s[nr.k], b = nr.r.s[nr.k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l;
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (const q of r) { const u = (q[0] - cx) * ux + (q[1] - cz) * uz, v = -(q[0] - cx) * uz + (q[1] - cz) * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  const al = u1 - u0, ac = v1 - v0; // along traffic, across the street
  if (al < 1.5 || al > 9 || ac < 2 || ac > 60 || Math.abs(area(r)) < al * ac * 0.55) continue;
  const mu = (u0 + u1) / 2, mv = (v0 + v1) / 2;
  zebra.push(cm(cx + ux * mu - uz * mv), cm(cz + uz * mu + ux * mv), Math.round(Math.atan2(uz, ux) * 1000), cm(al), cm(ac));
}
log("zebra crossings", zebra.length / 5);

// ---------- which streets have no surveyed surface (outside the City of Paris plan) ----------
for (const r of roads) {
  if (r.lvl > 0 && r.bridge !== undefined) { let c = 0; for (const p of r.s) if (surfAt(p[0], p[1])) c++; r.ribbon = c < r.s.length * 0.4; continue; }
  let c = 0, pub = 0;
  for (const p of r.s) { const m = surfAt(p[0], p[1]); if (m >= M.CH && m <= M.ES) pub++; }
  for (let i = 0; i < r.s.length; i++) { // a carriageway within 3 m either side counts: centrelines are only accurate to about 2.5 m
    const p = r.s[i], q = r.s[Math.min(r.s.length - 1, i + 1)], o = r.s[Math.max(0, i - 1)], l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1, nx = (q[1] - o[1]) / l, nz = -(q[0] - o[0]) / l;
    if ([0, 1.5, -1.5, 3, -3].some((d) => { const m = surfAt(p[0] + nx * d, p[1] + nz * d); return m === M.CH || m === M.AM || m === M.RA; })) c++;
  }
  r.cover = c / r.s.length;
  let inP = 0; for (const p of r.s) if (inParisPlan(p[0], p[1])) inP++;
  r.ribbon = r.cover < 0.4 && inP < r.s.length * 0.5; // outside Paris proper: draw a plain strip of road
  r.ped = r.cover < 0.4 && !r.ribbon && pub >= r.s.length * 0.5; // a street that is pedestrianised today: still drivable in 1976
  r.drop = r.cover < 0.4 && !r.ribbon && !r.ped;     // inside Paris but not public ground (galleries, park alleys, private ways)
}
{ const n = roads.length; for (const r of roads) if (r.drop) { for (const e of [r.a, r.b]) nodes[e].roads = nodes[e].roads.filter((q) => q !== r); } const kept = roads.filter((r) => !r.drop); if (process.argv.includes("--dropped")) console.log([...new Set(roads.filter((r) => r.drop).map((r) => names[r.name] || "(unnamed)"))].join(" | ")); roads.length = 0; roads.push(...kept); log("ways that are not public ground dropped", n - roads.length, "pedestrianised today, kept", roads.filter((r) => r.ped).length); }
log("streets without surveyed surface", roads.filter((r) => r.ribbon).length);

// ---------- buildings (IGN BD TOPO) ----------
const MON = { "Eglise": 1, "Chapelle": 1, "Monument": 2, "Arc de triomphe": 2, "Tour, donjon": 2, "Château": 2, "Moulin à vent": 3, "Tribune": 0 };
const blds = [];
// Buildings that did not exist in 1976: [lat, lon, radius m]
// Glass pyramids, which IGN gives as 2 m blocks: [lat, lon, radius m, only below this height m]
const PYRAMIDS = [[48.86105, 2.33585, 62, 8]]; // Louvre: the great pyramid and its three small ones (1989)
for (const f of load("batiment.json")) {
  const p = f.p, g = f.g; if (!g) continue;
  const list = g.type === "MultiPolygon" ? g.coordinates : [g.coordinates];
  for (const rings of list) {
    const zt = rings[0][0][2];
    let rs = rings.map((r) => simplifyRing(openRing(r.map(P)), 0.18)).filter((r) => r.length >= 3);
    if (!rs.length) continue;
    const A = Math.abs(area(rs[0])); if (A < 3) continue;
    rs = rs.map((r, i) => ((area(r) > 0) === (i === 0) ? r : r.slice().reverse()));
    rs = [rs[0], ...rs.slice(1).filter((r) => Math.abs(area(r)) > 2)];
    let h = p.hauteur;
    if (!(h > 1)) h = zt > 0 && p.altitude_minimale_sol > 0 && zt - p.altitude_minimale_sol > 1.5 ? zt - p.altitude_minimale_sol : p.nombre_d_etages > 0 ? p.nombre_d_etages * 3 + 1 : 0;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const q of rs[0]) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
    if (x1 < bx0 - 60 || x0 > bx1 + 60 || z1 < bz0 - 60 || z0 > bz1 + 60 || !inRegion((x0 + x1) / 2, (z0 + z1) / 2)) continue;
    const glass = PYRAMIDS.some(([lat, lon, rad, maxH]) => { const q = project(lat, lon); return (p.hauteur || 0) < maxH && Math.hypot((x0 + x1) / 2 - q[0], (z0 + z1) / 2 - q[1]) < rad; });
    if (glass) h = 0.6 * Math.sqrt(A); // 21.6 m on a 35.4 m base
    blds.push({ rings: rs, h, A, bb: [x0, z0, x1, z1], mon: glass ? 6 : MON[p.nature] || 0, light: !!p.construction_legere, lev: p.nombre_d_etages || 0, com: p.usage_1 === "Commercial et services" ? 1 : 0 });
  }
}
// ---------- landmarks: the 3D building parts drawn by OpenStreetMap contributors ----------
// Where OpenStreetMap describes a building in several parts with heights and roof shapes (Arc de Triomphe,
// Sacré-Coeur, Opéra, Madeleine...), those parts replace the plain IGN blocks.
const landmarks = [];
if (existsSync(RAW + "osm-parts.json")) {
  const NAMED = { white: [245, 242, 232], gray: [150, 150, 150], grey: [150, 150, 150], black: [40, 40, 40], brown: [120, 90, 60], beige: [215, 200, 170], green: [90, 140, 110], red: [150, 60, 50], yellow: [215, 190, 110], silver: [170, 175, 180] };
  const colour = (v) => { if (!v) return null; v = v.toLowerCase().trim(); if (NAMED[v]) return NAMED[v]; const m = /^#([0-9a-f]{6})$/.exec(v); return m ? [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)] : null; };
  const ringOf = (e) => {
    let g = null;
    if (e.type === "way") g = e.geometry; else if (e.type === "relation") { const o = (e.members || []).filter((m) => m.role === "outer" && m.geometry); if (o.length === 1) g = o[0].geometry; }
    if (!g || g.length < 4) return null;
    let r = simplifyRing(openRing(g.map((q) => project(q.lat, q.lon))), 0.08); if (r.length < 3) return null;
    return area(r) > 0 ? r : r.slice().reverse();
  };
  const parts = [], outlines = [];
  for (const e of load("osm-parts.json").elements) {
    const t = e.tags || {}, r = ringOf(e); if (!r || !inRegion(r[0][0], r[0][1])) continue;
    if (t["building:part"] && t["building:part"] !== "no") parts.push({ r, t }); else if (t.building && !/louvre/i.test(t.name || "")) outlines.push({ r, t, parts: [] });
  }
  for (const p of parts) { let x = 0, z = 0; for (const q of p.r) { x += q[0]; z += q[1]; } x /= p.r.length; z /= p.r.length; const o = outlines.find((o) => pointInRing(x, z, o.r)); if (o) o.parts.push(p); }
  const SH = { flat: 0, pyramidal: 1, cone: 1, round_pyramidal: 1, dome: 2, onion: 2, round: 2, gabled: 3, cross_gabled: 3, apse_gabled: 3, gambrel: 3, hipped: 4, mansard: 4, side_hipped: 4, round_hipped: 4, half_hipped: 4 };
  for (const o of outlines) {
    const ps = [];
    for (const p of o.parts) {
      const t = p.t, h = parseFloat(t.height) || (parseFloat(t["building:levels"]) || 0) * 3.3, min = parseFloat(t.min_height) || (parseFloat(t["building:min_level"]) || 0) * 3.3 || 0;
      if (!(h > 0.5) || h <= min) continue;
      const rs = SH[t["roof:shape"]] || 0; let rh = parseFloat(t["roof:height"]); if (!(rh > 0)) rh = rs === 2 ? -1 : rs ? Math.min(4, (h - min) * 0.4) : 0; // -1: as tall as the dome is wide
      if (t["roof:shape"] === "skillion" && rh >= h - min - 0.1) continue; // only a sloping face, e.g. the taper of the obelisk
      const c = colour(t["building:colour"] || o.t["building:colour"]), rc = colour(t["roof:colour"]);
      ps.push({ r: flat(p.r), h: Math.round(h * 10), ...(min ? { m: Math.round(min * 10) } : {}), ...(rs ? { s: rs, rh: Math.round(rh * 10) } : {}), ...(c ? { c } : {}), ...(rc ? { rc } : {}) });
    }
    if (ps.length < 3) continue;
    o.used = true;
    landmarks.push({ n: o.t.name || "", p: ps });
  }
  // the IGN blocks under a landmark give way to it
  const before = blds.length, used = outlines.filter((o) => o.used);
  for (let i = blds.length - 1; i >= 0; i--) { const b = blds[i], x = (b.bb[0] + b.bb[2]) / 2, z = (b.bb[1] + b.bb[3]) / 2; if (used.some((o) => pointInRing(x, z, o.r) || pointInRing(b.rings[0][0][0], b.rings[0][0][1], o.r))) blds.splice(i, 1); }
  log("landmarks from OpenStreetMap 3D parts", landmarks.length, "replacing", before - blds.length, "IGN blocks:", landmarks.map((l) => l.n).filter(Boolean).slice(0, 40).join(", "));
}

// ---------- fountains, obelisk and statues ----------
// IGN gives these as "Monument" with no height. Fountains come from OpenStreetMap and get their own model;
// the obelisk takes its height from OpenStreetMap; other monuments become statues on pedestals.
const fountains = [];
{
  for (const e of existsSync(RAW + "osm-roads.json") ? load("osm-roads.json").elements : []) {
    const t = e.tags || {}; if (e.type !== "way" || t.amenity !== "fountain" || !e.geometry || e.geometry.length < 4) continue;
    let r = simplifyRing(openRing(e.geometry.map((q) => project(q.lat, q.lon))), 0.1); if (r.length < 3) continue; if (area(r) < 0) r = r.slice().reverse();
    const A = area(r); if (A < 6) continue;
    let x = 0, z = 0; for (const q of r) { x += q[0]; z += q[1]; } x /= r.length; z /= r.length;
    if (x < bx0 - 60 || x > bx1 + 60 || z < bz0 - 60 || z > bz1 + 60 || !inRegion(x, z)) continue;
    fountains.push({ r, x, z, A, name: t.name || "" });
  }
  const before = blds.length;
  for (let i = blds.length - 1; i >= 0; i--) { const b = blds[i]; if (b.h > 1 && !b.mon) continue; const cx = (b.bb[0] + b.bb[2]) / 2, cz = (b.bb[1] + b.bb[3]) / 2; if (fountains.some((f) => pointInRing(cx, cz, f.r))) blds.splice(i, 1); }
  const obelisks = [];
  for (const e of existsSync(RAW + "osm-parts.json") ? load("osm-parts.json").elements : []) {
    const t = e.tags || {}; if (!/ob[ée]lisque|obelisk/i.test(t.name || "") || !e.geometry) continue;
    obelisks.push({ r: openRing(e.geometry.map((q) => project(q.lat, q.lon))), h: parseFloat(t.height) || 0 });
  }
  let nOb = 0, nSt = 0;
  for (const b of blds) {
    if (b.mon !== 2 || b.h > 1) continue;
    const cx = (b.bb[0] + b.bb[2]) / 2, cz = (b.bb[1] + b.bb[3]) / 2, ob = obelisks.find((o) => pointInRing(cx, cz, o.r));
    if (ob) { b.mon = 5; b.h = ob.h > 10 ? ob.h : 33; nOb++; }
    else { b.mon = 4; b.h = Math.max(2.5, Math.min(8, Math.sqrt(b.A) * 1.1)); nSt++; }
  }
  log("fountains", fountains.length, "(IGN blocks removed:", before - blds.length + ")", "obelisks", nOb, "statues", nSt);
}

// ---------- Jardin du Luxembourg (OpenStreetMap, mapped in detail): gravel, lawns, trees, statues, open gates ----------
const garden = { ring: null, gravel: [], lawn: [], gates: [], trees: [] };
if (existsSync(RAW + "osm-garden.json")) {
  const els = load("osm-garden.json").elements;
  const stitch = (lines) => { // joins the outer ways of a relation into rings
    const rings = [], left = lines.map((l) => l.slice());
    while (left.length) {
      let r = left.pop();
      for (let grew = true; grew && left.length; ) {
        grew = false;
        for (let i = 0; i < left.length; i++) {
          const l = left[i], e = r[r.length - 1], same = (a, b) => Math.abs(a.lat - b.lat) < 1e-7 && Math.abs(a.lon - b.lon) < 1e-7;
          if (same(e, l[0])) r = r.concat(l.slice(1)); else if (same(e, l[l.length - 1])) r = r.concat(l.slice(0, -1).reverse()); else continue;
          left.splice(i, 1); grew = true; break;
        }
      }
      rings.push(r);
    }
    return rings;
  };
  const ringsOf = (e) => {
    const gs = e.type === "way" ? [e.geometry] : e.type === "relation" ? stitch((e.members || []).filter((m) => m.role === "outer" && m.geometry).map((m) => m.geometry)) : [];
    return gs.filter((g) => g && g.length >= 4).map((g) => { const r = simplifyRing(openRing(g.map((q) => project(q.lat, q.lon))), 0.1); return area(r) > 0 ? r : r.slice().reverse(); }).filter((r) => r.length >= 3);
  };
  const lux = els.filter((e) => /^jardin du luxembourg$/i.test((e.tags || {}).name || "") && e.tags.leisure).flatMap(ringsOf).sort((a, b) => area(b) - area(a))[0];
  if (lux) {
    garden.ring = lux; garden.gravel.push([lux]);
    const inG = (x, z) => pointInRing(x, z, lux);
    for (const e of els) {
      const t = e.tags || {};
      if ((t.landuse === "grass" || t.landuse === "flowerbed" || (t.leisure === "garden" && !t.name)) && e.geometry) for (const r of ringsOf(e)) { const c = r[0]; if (inG(c[0], c[1]) && area(r) > 8) garden.lawn.push([r]); }
      if (e.type === "node" && t.natural === "tree") { const [x, z] = project(e.lat, e.lon); if (inG(x, z)) garden.trees.push([x, z]); }
      if (e.type === "node" && (t.tourism === "artwork" || t.historic === "memorial" || t.historic === "monument")) { const [x, z] = project(e.lat, e.lon); if (inG(x, z) && !blds.some((b) => x > b.bb[0] && x < b.bb[2] && z > b.bb[1] && z < b.bb[3] && pointInRing(x, z, b.rings[0]))) {
        const r = [[x - 0.9, z - 0.9], [x + 0.9, z - 0.9], [x + 0.9, z + 0.9], [x - 0.9, z + 0.9]]; blds.push({ rings: [r], h: 3.2, A: 3.24, bb: [x - 0.9, z - 0.9, x + 0.9, z + 0.9], mon: 4, light: false, lev: 0, com: 0 }); } }
      if (e.type === "node" && t.barrier === "gate") { // the garden's gates, standing open
        const [x, z] = project(e.lat, e.lon); let d = Infinity; for (let i = 0; i < lux.length; i++) { const a = lux[i], b = lux[(i + 1) % lux.length], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz, u = L2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2)) : 0; d = Math.min(d, Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u)); }
        if (d < 15) garden.gates.push([x, z]);
      }
    }
    // the city's plan shows the garden as one green space: keep it in the mask (it gives the railing) but draw the garden instead
    for (const p of L.ev) { const c = p.rings[0][0]; let x = 0, z = 0; for (const q of p.rings[0]) { x += q[0]; z += q[1]; } x /= p.rings[0].length; z /= p.rings[0].length; if (inG(x, z)) p.garden = true; }
    log("Luxembourg: lawns", garden.lawn.length, "trees", garden.trees.length, "gates", garden.gates.length, "statues added");
  } else log("Luxembourg: garden outline not found");
}

// heights still unknown: take the median of the neighbours
const BG = 40, bgrid = new Map();
blds.forEach((b, i) => { for (let a = Math.floor(b.bb[0] / BG); a <= Math.floor(b.bb[2] / BG); a++) for (let c = Math.floor(b.bb[1] / BG); c <= Math.floor(b.bb[3] / BG); c++) { const k = a + "," + c; let l = bgrid.get(k); if (!l) bgrid.set(k, (l = [])); l.push(i); } });
for (const b of blds) if (!(b.h > 1)) {
  const hs = []; const cx = (b.bb[0] + b.bb[2]) / 2, cz = (b.bb[1] + b.bb[3]) / 2;
  for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (const i of bgrid.get(Math.floor(cx / BG) + a + "," + (Math.floor(cz / BG) + c)) || []) if (blds[i].h > 1) hs.push(blds[i].h);
  hs.sort((p, q) => p - q); b.h = b.light ? 3.5 : hs.length ? hs[hs.length >> 1] : 15; b.guess = true;
}
// ---------- roofs from the IGN LiDAR HD survey (only near the route, where it was downloaded) ----------
// rt: how far the roof rises above the wall top. Churches and monuments get their whole roof as a height grid (hf).
{
  const MN = openMNH(); let nRoof = 0, nWall = 0, nHF = 0;
  const inside = (b, x, z) => pointInRing(x, z, b.rings[0]) && !b.rings.slice(1).some((r) => pointInRing(x, z, r));
  for (const b of MN ? blds : []) {
    const [x0, z0, x1, z1] = b.bb; if (Number.isNaN(MN.at(x0, z0)) || Number.isNaN(MN.at(x1, z1))) continue;
    const st = b.A > 2500 ? 2 : b.A > 400 ? 1 : 0.5, vals = [];
    for (let z = z0 + st / 2; z < z1; z += st) for (let x = x0 + st / 2; x < x1; x += st) if (inside(b, x, z)) { const v = MN.at(x, z); if (!Number.isNaN(v)) vals.push(v); }
    if (vals.length < 12) continue;
    vals.sort((p, q) => p - q);
    const top = vals[Math.floor(vals.length * 0.95)];
    // wall top, measured just inside the walls; replaces the IGN height only when IGN is clearly off and LiDAR is consistent
    const eav = [];
    for (let i = 0; i < b.rings[0].length; i++) { const a = b.rings[0][i], q = b.rings[0][(i + 1) % b.rings[0].length], L = Math.hypot(q[0] - a[0], q[1] - a[1]); if (L < 2) continue; const nx = -(q[1] - a[1]) / L, nz = (q[0] - a[0]) / L;
      for (let t = 0.8; t < L - 0.8; t += 1) { const v = MN.at(a[0] + ((q[0] - a[0]) * t) / L + nx * 0.8, a[1] + ((q[1] - a[1]) * t) / L + nz * 0.8); if (!Number.isNaN(v)) eav.push(v); } }
    if (eav.length >= 6) { eav.sort((p, q) => p - q); const med = eav[eav.length >> 1], iqr = eav[Math.floor(eav.length * 0.75)] - eav[Math.floor(eav.length * 0.25)];
      if ((b.guess || Math.abs(med - b.h) > 5) && iqr < 2.5 && med > 2.5) { b.h = med; nWall++; } }
    if (b.mon >= 1 && b.mon <= 3 && b.A > 150 && top > b.h + 3) { // height grid, 1 m
      const S = 1, nx = Math.max(2, Math.ceil((x1 - x0) / S) + 1), nz = Math.max(2, Math.ceil((z1 - z0) / S) + 1), lo = eav.length ? eav[Math.floor(eav.length * 0.2)] : b.h;
      const raw = new Float32Array(nx * nz).fill(NaN);
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * S, z = z0 + j * S, v = MN.at(x, z); if (!Number.isNaN(v)) raw[j * nx + i] = Math.max(lo, v); }
      const k = Math.max(0.1, (top + 3 - lo) / 250), q = new Uint8Array(nx * nz);
      for (let c = 0; c < nx * nz; c++) { const m = []; const i = c % nx, j = (c / nx) | 0; for (let a = -1; a <= 1; a++) for (let d = -1; d <= 1; d++) { const v = raw[Math.min(nz - 1, Math.max(0, j + d)) * nx + Math.min(nx - 1, Math.max(0, i + a))]; if (!Number.isNaN(v)) m.push(v); } m.sort((p, r) => p - r);
        q[c] = m.length ? Math.min(250, Math.round((m[m.length >> 1] - lo) / k)) : 0; }
      b.h = lo; b.hf = { x0: cm(x0), z0: cm(z0), nx, nz, s: S, k: Math.round(k * 1000), q: Buffer.from(q).toString("base64") }; nHF++;
      continue;
    }
    b.rt = Math.max(0, Math.min(12, top - b.h)); nRoof++;
  }
  log("LiDAR roofs", nRoof, "walls corrected", nWall, "monuments with a LiDAR roof", nHF);
}

// ---------- construction period, urban fabric and roof form from APUR (EMPRISE_BATIE_PARIS, ODbL) ----------
// Each IGN building takes the majority over a lattice of points inside it: y period code (1 <1800, 2 1801-50, 3 1851-1914,
// 5 1915-39, 6 1940-67, 7 1968-75, 8 1976-81, 9 1982-89, 10 1990s, 11 2000-07, 12 2008+), hb HBM housing, rf roof (1 flat, 2-3 gable, 4 mansard).
if (existsSync(RAW + "apur.json")) {
  const AG = 40, agrid = new Map(), ap = [];
  for (const f of load("apur.json")) {
    const r = f.g.map(P), bb = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, z] of r) { bb[0] = Math.min(bb[0], x); bb[1] = Math.min(bb[1], z); bb[2] = Math.max(bb[2], x); bb[3] = Math.max(bb[3], z); }
    const i = ap.push({ r, bb, holes: f.holes?.map(h => h.map(P)), p: f.p }) - 1;
    for (let a = Math.floor(bb[0] / AG); a <= Math.floor(bb[2] / AG); a++) for (let c = Math.floor(bb[1] / AG); c <= Math.floor(bb[3] / AG); c++) { const k = a + "," + c; let l = agrid.get(k); if (!l) agrid.set(k, (l = [])); l.push(i); }
  }
  const apAt = (x, z) => { for (const i of agrid.get(Math.floor(x / AG) + "," + Math.floor(z / AG)) || []) { const a = ap[i]; if (x >= a.bb[0] && x <= a.bb[2] && z >= a.bb[1] && z <= a.bb[3] && pointInRing(x, z, a.r) && !a.holes?.some(h => pointInRing(x, z, h))) return a; } return null; };
  const inside = (b, x, z) => pointInRing(x, z, b.rings[0]) && !b.rings.slice(1).some((r) => pointInRing(x, z, r));
  const top = (m) => { let best = 0, bn = 0; for (const [k, n] of m) if (n > bn) { best = k; bn = n; } return best; };
  let nY = 0, nHBM = 0; const per = {};
  for (const b of blds) {
    const [x0, z0, x1, z1] = b.bb, st = Math.max(0.7, Math.sqrt(b.A) / 7), Y = new Map(), R = new Map(); let hbm = 0, n = 0;
    for (let z = z0 + st / 2; z < z1; z += st) for (let x = x0 + st / 2; x < x1; x += st) {
      if (!inside(b, x, z)) continue; const a = apAt(x, z); if (!a) continue; n++;
      const [y, , tissu, rf] = a.p; if (y && y !== 99) Y.set(y, (Y.get(y) || 0) + 1); if (rf) R.set(rf, (R.get(rf) || 0) + 1); if (tissu === "HBM") hbm++;
    }
    if (!n) continue;
    b.age = top(Y); b.rf = top(R); b.hbm = hbm * 2 > n;
    if (b.age) { nY++; per[b.age] = (per[b.age] || 0) + 1; } if (b.hbm) nHBM++;
  }
  log("APUR: dated", nY, "of", blds.length, "buildings; HBM", nHBM, "; by period", JSON.stringify(per));
} else log("APUR: data/raw/apur.json missing, facade styles stay random (node tools/fetch.mjs apur)");

function buildingAt(x, z, skip) {
  for (const i of bgrid.get(Math.floor(x / BG) + "," + Math.floor(z / BG)) || []) {
    const b = blds[i]; if (b === skip || x < b.bb[0] || x > b.bb[2] || z < b.bb[1] || z > b.bb[3]) continue;
    if (pointInRing(x, z, b.rings[0]) && !b.rings.slice(1).some((r) => pointInRing(x, z, r))) return b;
  }
  return null;
}
// wall flags: s street-facing, c courtyard / other, x hidden party wall, p party wall showing above the neighbour
let nStreet = 0, nHidden = 0, nWalls = 0, nVis = 0, nSplit = 0;
// A wall is split where a neighbour in front of it starts or stops, so that the part nobody hides still gets drawn
// (e.g. narrow street-front buildings standing before only part of a taller one).
function splitWalls(b, r) {
  const st = (x, z) => { const nb = buildingAt(x, z, b); return nb ? (nb.h >= b.h - 1.5 ? "x" : nb) : null; }, out = [];
  for (let i = 0; i < r.length; i++) {
    const a = r[i], q = r[(i + 1) % r.length], dx = q[0] - a[0], dz = q[1] - a[1], l = Math.hypot(dx, dz); out.push(a);
    if (l < 3) continue;
    const nx = dz / l, nz = -dx / l, n = Math.min(60, Math.floor(l / 1.5)), at = (t) => st(a[0] + dx * t + nx * 0.7, a[1] + dz * t + nz * 0.7);
    let prev = at(0.5 / n);
    for (let k = 1; k < n; k++) { const s = at((k + 0.5) / n); if (s !== prev) { out.push([a[0] + (dx * k) / n, a[1] + (dz * k) / n]); prev = s; nSplit++; } }
  }
  return out;
}
for (const b of blds) b.rings = b.rings.map((r) => splitWalls(b, r));
for (const b of blds) {
  b.f = []; b.ph = [];
  for (const r of b.rings) {
    let fl = "";
    for (let i = 0; i < r.length; i++) {
      const a = r[i], q = r[(i + 1) % r.length], dx = q[0] - a[0], dz = q[1] - a[1], l = Math.hypot(dx, dz); nWalls++;
      if (l < 0.05) { fl += "x"; continue; }
      const nx = dz / l, nz = -dx / l, mx = a[0] + dx / 2, mz = a[1] + dz / 2;
      const nb = buildingAt(mx + nx * 0.7, mz + nz * 0.7, b);
      if (nb) {
        if (nb.h >= b.h - 1.5) { fl += "x"; nHidden++; } else { fl += "p"; b.ph.push(Math.round(nb.h * 10)); }
        continue;
      }
      let street = false;
      for (const t of l > 8 ? [0.25, 0.5, 0.75] : [0.5]) for (const d of [1.2, 3, 5]) { const m = surfAt(a[0] + dx * t + nx * d, a[1] + dz * t + nz * d); if (m >= M.CH && m <= M.ES) street = true; }
      if (!street) { // set back behind a garden or a forecourt, but still seen from the street?
        for (let d = 6; d <= 42 && !street; d += 2) { const x = mx + nx * d, z = mz + nz * d; if (buildingAt(x, z, b)) break; const m = surfAt(x, z); if (m >= M.CH && m <= M.ES) { street = true; fl += "v"; nVis++; } }
        if (!street) fl += "c";
      } else { fl += "s"; nStreet++; }
    }
    b.f.push(fl);
  }
}
log("buildings", blds.length, "walls split where a neighbour stops", nSplit, "walls", nWalls, "street-facing", nStreet, "set back but visible", nVis, "hidden party walls", nHidden, "guessed heights", blds.filter((b) => b.guess).length);

// ---------- kerbs and parked cars ----------
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const rnd = rng(1976);
const parked = [];
const JG = 30, jgrid = new Map();
for (const n of nodes) if (n.roads.length >= 3) { const k = Math.floor(n.x / JG) + "," + Math.floor(n.z / JG); let l = jgrid.get(k); if (!l) jgrid.set(k, (l = [])); l.push(n); }
const nearJunction = (x, z, d) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const n of jgrid.get(Math.floor(x / JG) + a + "," + (Math.floor(z / JG) + b)) || []) if (Math.hypot(n.x - x, n.z - z) < d) return true; return false; };
function kerbs(polys, park, bound = false) {
  for (const p of polys) {
    const r = p.rings[0]; let fl = "", any = false;
    for (let i = 0; i < r.length; i++) {
      const a = r[i], b = r[(i + 1) % r.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
      if (l < 0.05) { fl += "0"; continue; }
      const nx = dz / l, nz = -dx / l; let hit = 0, tot = 0;
      for (const t of l > 6 ? [0.2, 0.5, 0.8] : [0.5]) { tot++; const m = surfAt(a[0] + dx * t + nx * 0.7, a[1] + dz * t + nz * 0.7); if (m === M.CH || m === M.AM) hit++; }
      const k = hit * 2 > tot;
      let c = k ? "1" : "0";
      if (!k && bound && l > 0.4) { // not a kerb: is it the edge of private ground (wall) or of a park (railing)?
        const m = surfAt(a[0] + dx / 2 + nx * 0.7, a[1] + dz / 2 + nz * 0.7);
        if (m === M.EV) c = "3";
        else if (m === 0 && inParisPlan(a[0], a[1]) && ![0.7, 1.6, 2.6, 4].some((d) => buildingAt(a[0] + dx / 2 + nx * d, a[1] + dz / 2 + nz * d, null))) c = "2";
      }
      fl += c; any = any || c !== "0";
      if (!k || !park || l < 5.6) continue;
      // carriageway width in front of this kerb
      const mx = a[0] + dx / 2, mz = a[1] + dz / 2; let cw = 0.7;
      while (cw < 45 && surfAt(mx + nx * cw, mz + nz * cw) === M.CH) cw += 0.5;
      if (cw < 8.6 || cw > 21) continue;
      const n = Math.floor((l - 0.8) / 5.3), s0 = (l - n * 5.3) / 2 + 2.65;
      for (let q = 0; q < n; q++) {
        if (rnd() > 0.58) continue;
        const s = s0 + q * 5.3, x = a[0] + (dx * s) / l + nx * 1.12, z = a[1] + (dz * s) / l + nz * 1.12, ux = dx / l, uz = dz / l;
        let ok = true;
        for (const o of [-2.1, 0, 2.1]) { const m = maskAt(x + ux * o, z + uz * o); if ((m & 0x7f) !== M.CH || m & ZEBRA) ok = false; }
        if (surfAt(x + nx * 0.9, z + nz * 0.9) !== M.CH) ok = false;
        if (nearJunction(x, z, 13)) ok = false; // nobody may park within a few metres of a crossroads
        if (!ok) continue;
        // angle of the car's forward direction (x east, z south), with the kerb on its right-hand side
        parked.push(cm(x), cm(z), Math.round(Math.atan2(nx, -nz) * 1000), Math.floor(rnd() * 1000));
      }
    }
    p.k = any ? fl : "";
  }
}
kerbs(L.tr, true, true); kerbs(L.tp, false); kerbs(L.il, false); kerbs(L.es, false); kerbs(L.ra, false);
log("parked cars", parked.length / 4);

// ---------- passages under buildings (Louvre guichets and the like) ----------
const passages = [];
for (const r of roads) {
  if (r.lvl !== 0) continue;
  let start = -1;
  for (let i = 0; i <= r.s.length; i++) {
    const inside = i < r.s.length && surfAt(r.s[i][0], r.s[i][1]) === M.CH && ((bb) => !!bb && bb.mon !== 4 && bb.mon !== 5 && bb.h > 5 && bb.A > 80)(buildingAt(r.s[i][0], r.s[i][1], null)); // not a statue or a kiosk standing on the roadway
    if (inside && start < 0) start = i;
    if (!inside && start >= 0) {
      const a = r.s[Math.max(0, start - 1)], b = r.s[Math.min(r.s.length - 1, i)];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, nx = -(b[1] - a[1]) / (L || 1), nz = (b[0] - a[0]) / (L || 1), off = r.w / 2 + 1.5;
      // a real passage goes through the walls; a street that only grazes a building runs along them
      const host = buildingAt(mx, mz, null), across = (p) => { if (!host) return false; let best = 1e9, dir = null; for (const ring of host.rings) for (let k = 0; k < ring.length; k++) { const u = ring[k], v = ring[(k + 1) % ring.length], ex = v[0] - u[0], ez = v[1] - u[1], LL = ex * ex + ez * ez || 1e-9; let t = ((p[0] - u[0]) * ex + (p[1] - u[1]) * ez) / LL; t = Math.max(0, Math.min(1, t)); const d = Math.hypot(p[0] - u[0] - t * ex, p[1] - u[1] - t * ez); if (d < best) { best = d; dir = [ex, ez]; } }
        const l = Math.hypot(...dir) || 1; return Math.abs((dir[0] * (b[0] - a[0]) + dir[1] * (b[1] - a[1])) / (l * (L || 1))) < 0.6; };
      const sides = void off || (across(a) && across(b));
      if (L >= 6 && sides) passages.push([cm(a[0]), cm(a[1]), cm(b[0]), cm(b[1]), cm(Math.max(5, r.w + 1.5)), r.name]);
      start = -1;
    }
  }
}
log("passages under buildings", passages.length, [...new Set(passages.map((p) => names[p[5]] || "?"))].slice(0, 30).join(", "));

// ---------- trees, lamps, signals ----------
const trees = [];
for (const [x, z] of garden.trees) if (!buildingAt(x, z, null)) trees.push(cm(x), cm(z), 140, 150, 1); // chestnuts and planes of the Luxembourg
{
  const GEN = { Platanus: 0, Aesculus: 1, Tilia: 2, Pinus: 4, Taxus: 4, Cedrus: 4, Picea: 4, Cupressus: 4 };
  for (const f of load("arbres.geojson").features) {
    if (!f.geometry) continue; const [x, z] = P(f.geometry.coordinates); const m = surfAt(x, z);
    if (m === M.CH || !inRegion(x, z) || buildingAt(x, z, null)) continue;
    const q = f.properties; let h = q.hauteurenm > 2 && q.hauteurenm < 40 ? q.hauteurenm : 0; const c = q.circonferenceencm > 10 && q.circonferenceencm < 500 ? q.circonferenceencm : 0;
    if (!h) h = c ? Math.min(22, 5 + c / 12) : 9;
    trees.push(cm(x), cm(z), Math.round(h * 10), c || 80, GEN[q.genre] ?? 3);
  }
}
const lamps = [];
{
  const seen = new Set();
  for (const f of load("eclairage.geojson").features) {
    const q = f.properties; if (!f.geometry || !/^(Candélabre|Mât|Lanterne)$/.test(q.lib_ouvrag || "")) continue;
    const [x, z] = P(f.geometry.coordinates); const k = Math.round(x) + "," + Math.round(z); if (seen.has(k)) continue; seen.add(k);
    if (!inRegion(x, z) || surfAt(x, z) === M.CH || buildingAt(x, z, null)) continue;
    const h = parseFloat(q.support_hauteur); const style = q.support_famille === "Candélabre de style" ? 0 : 1;
    lamps.push(cm(x), cm(z), Math.round((h > 2 && h < 16 ? h : style ? 9 : 5) * 10), style);
  }
}
const signals = [];
if (existsSync(RAW + "feux.geojson")) {
  const poles = new Map();
  for (const f of load("feux.geojson").features) {
    const q = f.properties; if (!f.geometry || !q.cod_ouvrag) continue; const [x, z] = P(f.geometry.coordinates); if (!inRegion(x, z)) continue;
    let o = poles.get(q.cod_ouvrag); if (!o) poles.set(q.cod_ouvrag, (o = { x: 0, z: 0, n: 0, veh: false, j: q.lib_voie || "" }));
    o.x += x; o.z += z; o.n++; if (/Phare|Répétiteur/.test(q.lib_lumi_1 || "")) o.veh = true;
  }
  const junc = new Map();
  for (const o of poles.values()) { if (!o.veh) continue; o.x /= o.n; o.z /= o.n; let j = junc.get(o.j); if (!j) junc.set(o.j, (j = [])); j.push(o); }
  for (const [name, ps] of junc) {
    if (!name) continue;
    // split far-apart groups that happen to share a label
    const cx = ps.reduce((s, o) => s + o.x, 0) / ps.length, cz = ps.reduce((s, o) => s + o.z, 0) / ps.length;
    const near = ps.filter((o) => Math.hypot(o.x - cx, o.z - cz) < 90 && surfAt(o.x, o.z) !== M.CH && !buildingAt(o.x, o.z, null)); if (!near.length) continue; // a pole in the roadway is a survey error
    signals.push({ p: near.flatMap((o) => [cm(o.x), cm(o.z)]) });
  }
}
log("trees", trees.length / 5, "lamps", lamps.length / 4, "signal junctions", signals.length, "poles", signals.reduce((s, j) => s + j.p.length / 2, 0));

// ---------- water level ----------
let water = 26.5;
if (L.eau.length) { const hs = []; for (const p of L.eau) for (const q of p.rings[0]) hs.push(sample(dtm, q[0], q[1])); hs.sort((a, b) => a - b); water = hs[Math.floor(hs.length * 0.2)]; }

// ---------- write ----------
let hmin = Infinity; for (const v of ground) hmin = Math.min(hmin, v); hmin = Math.floor(hmin) - 1;
const g16 = new Uint16Array(NX * NZ);
for (let i = 0; i < NX * NZ; i++) { g16[i] = Math.max(0, Math.min(65535, Math.round((ground[i] - hmin) * 100))); }
const surf = {};
for (const k of Object.keys(L)) surf[k] = L[k].filter((p) => !p.garden).map((p) => (p.k ? { r: p.rings.map(flat), k: p.k } : { r: p.rings.map(flat) }));
const out = {
  v: 2, made: new Date().toISOString().slice(0, 10),
  proj: { LAT0, LON0, KX, KZ }, box: [cm(bx0), cm(bz0), cm(bx1), cm(bz1)],
  dtm: { x0: X0, z0: Z0, sx: SX, sz: SZ, nx: NX, nz: NZ, min: hmin, b64: Buffer.from(g16.buffer).toString("base64") },
  water: cm(water), names,
  roads: roads.map((r) => ({ p: flat(r.pts), a: r.a, b: r.b, w: Math.round(r.w * 10), n: r.name, o: r.one, l: r.lvl, la: r.lanes, i: r.imp, k: r.kind, ...(r.ribbon ? { rb: 1 } : {}), ...(r.restricted ? { rs: 1 } : {}), ...(r.ped ? { pd: 1 } : {}), ...(r.sett ? { cb: 1 } : {}) })),
  bridges, surf, zebra, passages,
  bld: blds.map((b) => ({ r: b.rings.map(flat), h: Math.round(b.h * 10), f: b.f, ...(b.ph.length ? { ph: b.ph } : {}), ...(b.mon ? { m: b.mon } : {}), ...(b.light ? { lt: 1 } : {}), ...(b.com ? { c: 1 } : {}), ...(b.lev ? { lv: b.lev } : {}), ...(b.rt !== undefined ? { rt: Math.round(b.rt * 10) } : {}), ...(b.hf ? { hf: b.hf } : {}), ...(b.age ? { y: b.age } : {}), ...(b.hbm ? { hb: 1 } : {}), ...(b.rf ? { rf: b.rf } : {}) })),
  trees, lamps, signals, parked, landmarks, fountains: fountains.map((f) => ({ r: flat(f.r), n: f.name })),
  garden: { gravel: garden.gravel.map((rs) => rs.map(flat)), lawn: garden.lawn.map((rs) => rs.map(flat)), gates: garden.gates.flatMap((g) => [cm(g[0]), cm(g[1])]) },
};
const json = JSON.stringify(out);
const gz = gzipSync(json, { level: 9 });
writeFileSync(root + "data/paris.json.gz", gz);
log(`wrote data/paris.json.gz: ${(json.length / 1048576).toFixed(1)} MB JSON, ${(gz.length / 1048576).toFixed(1)} MB compressed`);
const sz = (o) => (JSON.stringify(o).length / 1048576).toFixed(1);
log("sections MB:", "dtm", sz(out.dtm), "roads", sz(out.roads), "surf", sz(out.surf), "bld", sz(out.bld), "trees", sz(out.trees), "lamps", sz(out.lamps), "parked", sz(out.parked), "zebra", sz(out.zebra));
