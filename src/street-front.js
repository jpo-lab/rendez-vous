// The fronts along Lelouch's route, each drawn from a short record of the real building: storeys, windows, balconies, colours, shops.
// Records: src/fronts/*.json, one object per wall, read off open street photos (how: references/fronts/README.md). A wall without a
// record gets a plausible front from its age and height. Kept light on purpose: some 40 triangles a window, no texture per building.
import * as THREE from "three";
import { ROUTE_WALLS, RECORDS, HEIGHTS, LOWER } from "./fronts/index.js";
import { arcadeFront } from "./royale.js";
import { roch19 } from "./saint-roch-19.js";
import { standTora } from "./stand-tora.js";
import { cordonnerie } from "./cordonnerie.js";
const OWN = { roch19, standTora, cordonnerie }; // ground floors drawn by hand, with a room behind the glass

// what a pane of "frGlass" and a stone of "frStone" show (src/front-materials.js)
const CASEMENT = 1, SHUTTER = 2, SHOP = 3, CAFE = 4, DOOR = 5, ROLLER = 6, GATE = 7, ENTRESOL = 8, CLOTH = 10, FAN = 11;
const PLAIN = 0, ASHLAR = 1, CHANNEL = 2, RENDER = 3, BRICK = 4;
const up = [0, 1, 0], down = [0, -1, 0], white = [1, 1, 1], unit = [0, 1, 0, 1], PUV = [4, 5, 4, 5], iron = [0.023, 0.024, 0.027];
const times = (c, k) => [c[0] * k, c[1] * k, c[2] * k], hex = new Map();
const rgb = (h) => { let c = hex.get(h); if (!c) hex.set(h, (c = new THREE.Color(h).toArray())); return c; };
const FRAME = { white: 1, grey: 2, dark: 3 }, SHADE = { white: 2, grey: 7, beige: 13, green: 18, brown: 24 };

// ---------- shop names: one sheet of letters for the whole route, half a metre of name to 64 pixels ----------
const NAMES = [], COLS = 4, CELL = [1024, 64]; let sheet = null;
export const nameCell = (name) => { let i = NAMES.indexOf(name); if (i < 0) { i = NAMES.length; NAMES.push(name); } return i; };
const FONTS = { serif: '600 46px Didot, "Bodoni 72", Georgia, serif', sans: '600 44px "Helvetica Neue", Helvetica, Arial, sans-serif', bold: '800 46px Futura, "Helvetica Neue", Arial, sans-serif', script: 'italic 600 46px "Snell Roundhand", "Brush Script MT", Georgia, serif' };
export function lettering() { // width of each name as a share of its cell, measured once
  if (sheet) return sheet; const rows = Math.max(1, Math.ceil(NAMES.length / COLS)), q = Math.min(64, Math.floor(16384 / Math.max(2, rows))), H = q * Math.max(2, rows), W = 16 * q * COLS; // no graphics card is asked for more than 16384 rows: past 1024 names the letters get smaller instead
  const data = new Uint8Array(W * H), wide = [], c = document.createElement("canvas"); c.width = W; c.height = q; const g = c.getContext("2d", { willReadFrequently: true });
  g.scale(q / 64, q / 64); for (let r = 0; r < rows; r++) { g.clearRect(0, 0, 1024 * COLS, 64); g.fillStyle = "#fff"; g.textBaseline = "middle"; g.textAlign = "center";
    for (let k = 0; k < COLS && r * COLS + k < NAMES.length; k++) { const [font, text] = NAMES[r * COLS + k].split("|"); g.font = FONTS[font] || FONTS.sans; g.letterSpacing = "2px"; const w = Math.min(1000, g.measureText(text).width + 8); wide.push(w / 1024); g.fillText(text, k * 1024 + 512, 35, 1000); }
    const px = g.getImageData(0, 0, W, q).data; for (let y = 0; y < q; y++) for (let x = 0, o = (H - 1 - r * q - y) * W; x < W; x++) data[o + x] = px[(y * W + x) * 4 + 3]; }
  const t = new THREE.DataTexture(data, W, H, THREE.RedFormat); Object.assign(t, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 8, needsUpdate: true, unpackAlignment: 1 });
  return (sheet = { t, wide, rows: H / q });
}
export function signMaterial() { // letters only, in the colour of the vertices; u + 2 = lit from inside
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.userData.hookKey = "frSign"; m.userData.hook = (sh) => { sh.uniforms.names = { value: lettering().t }; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vQ;").replace("#include <begin_vertex>", "#include <begin_vertex>\n	vQ = uv;");
    sh.fragmentShader = sh.fragmentShader.replace("void main() {", "uniform sampler2D names; varying vec2 vQ;\nvoid main() {").replace("#include <map_fragment>", "float litSign = step(1.5, vQ.x); diffuseColor.a *= texture2D(names, vec2(vQ.x - 2.0 * litSign, vQ.y)).r; if (diffuseColor.a < 0.02) discard;")
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += vColor.rgb * litSign * 0.8;"); };
  m.onBeforeCompile = m.userData.hook; m.customProgramCacheKey = () => "frSign"; return m;
}

// Most railings of the route are plain: slim uprights, a row of rings under the handrail. One period: 1.5 m long, 1 m high.
export function plainBars() {
  const W = 1024, m = W / 1.5, c = document.createElement("canvas"); c.width = W; c.height = Math.round(m); const g = c.getContext("2d"); g.fillStyle = g.strokeStyle = "#1c1d1f";
  g.fillRect(0, 0, W, 0.03 * m); g.fillRect(0, 0.14 * m, W, 0.014 * m); g.fillRect(0, 0.93 * m, W, 0.02 * m); g.lineWidth = 0.011 * m;
  for (let i = 0; i < 12; i++) { const x = (i + 0.5) * 0.125 * m; g.fillRect(x - 0.0075 * m, 0.14 * m, 0.015 * m, 0.84 * m); g.beginPath(); g.arc(x, 0.086 * m, 0.042 * m, 0, 7); g.stroke(); g.beginPath(); g.ellipse(x, 0.55 * m, 0.02 * m, 0.045 * m, 0, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; return t;
}

// ---------- records ----------
export const keyOf = (w) => Math.round((w.A[0] + w.B[0]) * 5) + "," + Math.round((w.A[1] + w.B[1]) * 5), byBuilding = new Map();
// Names must be on the sheet before the first front is drawn. A building's look also serves its walls without a record of their own.
export function prepareFronts() {
  for (const e of Object.values(RECORDS)) for (const r of e.parts || [e]) for (const s of r.shops || []) if (s.n) nameCell((s.font || "sans") + "|" + s.n);
  for (const [k, e] of Object.entries(RECORDS)) { const r = e.parts ? e.parts.reduce((a, b) => ((b.shops?.length || 0) > (a.shops?.length || 0) ? b : a)) : e, id = ROUTE_WALLS[k]; if (id !== undefined && !(byBuilding.get(id)?.shops?.length > (r.shops?.length || 0))) byBuilding.set(id, r); }
}
// Buildings whose real eaves, in the photos or the laser survey, are well off the map's height (src/fronts/heights.json, made by tools/fronts.mjs heights).
// Their neighbours' party walls are worked out again: hidden ("x") or showing above the lower house ("p", from the height in ph).
const HOUSES = new Set(Object.values(ROUTE_WALLS)); export const onRoute = (id) => HOUSES.has(id);
// Is a wall within r metres of one that can be seen from the road? The key of a route wall is ten times its middle.
export function routeSide(r) {
  const cells = new Map(); for (const k of Object.keys(ROUTE_WALLS)) { const [x, z] = k.split(",").map((v) => v / 10), c = Math.floor(x / r) + "," + Math.floor(z / r); cells.has(c) ? cells.get(c).push([x, z]) : cells.set(c, [[x, z]]); }
  return (w) => { const x = (w.A[0] + w.B[0]) / 2, z = (w.A[1] + w.B[1]) / 2, a = Math.floor(x / r), b = Math.floor(z / r); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of cells.get(a + i + "," + (b + j)) || []) if (Math.hypot(p[0] - x, p[1] - z) < r) return true; return false; };
}
const houseId = (o) => Math.round(o[0][0] * 7 + o[0][1] * 13);
// A house is known by a short number made from its first corner. Two houses can share one, so a corrected height also has to lie on the house:
// without that check fifteen houses took the height of another one, and three of them stood 70 m tall (Rue Lepic, Rue de Bruxelles, near Etoile).
// Then src/fronts/lower.json (tools/heights.mjs): kiosks, porches and sheds to which the map gives the height of the house beside them.
// The wall behind a block that became lower is worked out again. Where the low block stands between it and the street, it is a street front.
const gap = ([x, z], r) => Math.min(...r.map((p, k) => { const q = r[(k + 1) % r.length], dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p[0] + dx * t - x, p[1] + dz * t - z); })); // from a point to an outline
export function correctHeights(list, unflat, terrain, lowBlock = () => undefined) {
  const G = 30, grid = new Map(), changed = new Set(), info = new Map(), of = (b) => { let i = info.get(b); if (!i) { const rings = b.r.map(unflat), o = rings[0], xs = o.map((p) => p[0]), zs = o.map((p) => p[1]); info.set(b, (i = { rings, base: Math.min(...o.map((p) => terrain(p[0], p[1]))), bb: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] })); } return i; };
  const put = (b) => { const i = of(b).bb; for (let a = Math.floor(i[0] / G); a <= Math.floor(i[2] / G); a++) for (let c = Math.floor(i[1] / G); c <= Math.floor(i[3] / G); c++) { const k = a + "," + c; grid.has(k) ? grid.get(k).push(b) : grid.set(k, [b]); } };
  for (const b of list) { put(b); const i = of(b), on = (h) => h && h.at[0] > i.bb[0] - 2 && h.at[0] < i.bb[2] + 2 && h.at[1] > i.bb[1] - 2 && h.at[1] < i.bb[3] + 2, no = houseId(i.rings[0]), h = [HEIGHTS[no + "b"], HEIGHTS[no]].filter(on).sort((p, q) => gap(p.at, i.rings[0]) - gap(q.at, i.rings[0]))[0], own = !!h, low = lowBlock(i.rings[0]), l = LOWER[b.r[0][0] + "," + b.r[0][1]];
    if (low !== undefined) { b.h = Math.round(low * 10); changed.add(b); }
    else if (own) { const y = terrain(...h.at) - i.base; b.h = Math.round((y + h.eaves) * 10); b.rt = Math.round((h.roof - h.eaves) * 10); b.fixed = h; changed.add(b); }
    else if (l) { b.h = Math.round(l[0] * 10); b.rt = Math.round(l[1] * 10); changed.add(b); } }
  const inRing = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
  const at = (x, z, skip) => (grid.get(Math.floor(x / G) + "," + Math.floor(z / G)) || []).find((b) => { const i = of(b); return b !== skip && x >= i.bb[0] && x <= i.bb[2] && z >= i.bb[1] && z <= i.bb[3] && inRing(x, z, i.rings[0]) && !i.rings.slice(1).some((r) => inRing(x, z, r)); });
  const touched = new Set(changed); for (const b of changed) { const [x0, z0, x1, z1] = of(b).bb; for (let a = Math.floor(x0 / G); a <= Math.floor(x1 / G); a++) for (let c = Math.floor(z0 / G); c <= Math.floor(z1 / G); c++) for (const o of grid.get(a + "," + c) || []) { const q = of(o).bb; if (q[0] < x1 + 1 && q[2] > x0 - 1 && q[1] < z1 + 1 && q[3] > z0 - 1) touched.add(o); } }
  const street = (nb, nx, nz) => { const r = of(nb).rings[0], f = nb.f[0]; for (let i = 0; i < r.length; i++) { if (f[i] !== "s") continue; const a = r[i], q = r[(i + 1) % r.length], l = Math.hypot(q[0] - a[0], q[1] - a[1]); if (l > 0.8 && ((q[1] - a[1]) * nx - (q[0] - a[0]) * nz) / l > 0.7) return true; } return false; }; // does the block have a street side facing the same way?
  for (const b of touched) { const { rings, base } = of(b), ph = []; let k = 0;
    b.f = b.f.map((fl, ri) => [...fl].map((f, i) => { const old = f === "p" ? b.ph?.[k++] ?? 0 : 0; if (f !== "x" && f !== "p") return f; const r = rings[ri], a = r[i], q = r[(i + 1) % r.length], l = Math.hypot(q[0] - a[0], q[1] - a[1]), nx = (q[1] - a[1]) / l, nz = -(q[0] - a[0]) / l, nb = l < 0.05 ? null : at((a[0] + q[0]) / 2 + nx * 0.7, (a[1] + q[1]) / 2 + nz * 0.7, b);
      if (!nb || !(changed.has(b) || changed.has(nb))) { if (f === "p") ph.push(old); return f; }
      if (nb.h <= 0) return ri ? "c" : "s"; const up = of(nb).base + nb.h / 10 - base; if (up >= b.h / 10 - 1.5) return "x";
      if (!ri && l > 1.4 && nb.h < 85 && b.h / 10 - up > 5 && street(nb, nx, nz)) return "s"; ph.push(Math.round(up * 10)); return "p"; }).join("")); if (ph.length) b.ph = ph; else delete b.ph; }
  return changed.size;
}
export function recordOf(w, seed, hash) { // null: not on the route, keeps the city's ordinary front
  const k = w.key, house = ROUTE_WALLS[k]; if ((house === undefined && !RECORDS[k] && !w.near) || w.width < 0.4) return null; const fix = w.fixed; if (RECORDS[k]) { const one = (e) => { const r = { trade: w.trade, ...e }; if (fix && !r.tall && r.up > 1) r.up = Math.max(1, Math.round((w.height - (r.ground ?? 4.2)) / Math.min(3.3, Math.max(2.7, (fix.was - (r.ground ?? 4.2)) / r.up)))); return r; }, e = RECORDS[k]; return e.parts ? { trade: w.trade, parts: e.parts.map((p) => one({ tall: e.tall, ...p })) } : one(e); } // storeys counted up to the old height
  const like = byBuilding.get(house), own = { ...guess(w, seed, hash), trade: w.trade }; if (!like) return own;
  const { shops, x, over, blind, bays, ...look } = like; return { ...own, ...look, guess: true, bays: Math.max(w.width > 1.7 ? 1 : 0, Math.round(w.width / 2.9)), trade: !!shops?.some((s) => s.k !== "wall" && s.k !== "window") };
}

// The storeys of a house run on round its corners. Its street walls that touch get one height for the first ledge, that of the widest wall somebody has
// recorded (else the widest); where the street climbs or falls by more than that allows, a whole storey less or more. walls: { A, B, n, width, height, top,
// kind, key, near, fixed, id, pave(x) }. Returns a Map from the wall to { first: height above sea level, up: storeys above it }.
export function shareLedges(walls, hash) {
  const out = new Map(), L = []; for (const w of walls) { const rec = recordOf(w, w.id, hash); if (!rec || rec.parts || w.width < 1) continue; const g = [0, 0.25, 0.5, 0.75, 1].map((t) => w.pave(w.width * t)), hi = Math.max(...g); if (w.top - hi < 2.9) continue; const own = Math.max(g.reduce((a, b) => a + b) / 5 + (rec.ground ?? 4.2), hi + 3); L.push({ w, hi, own, sure: !!RECORDS[w.key], low: (rec.ground ?? 4.2) <= 4.9 && rec.mezz === undefined, up: Math.max(0, Math.round(rec.up ?? (w.top - own) / 3.1)), chain: null }); }
  const touch = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.05;
  for (const s of L) { if (s.chain) continue; const c = [s]; s.chain = c; for (let i = 0; i < c.length; i++) for (const o of L) if (!o.chain && (touch(c[i].w.B, o.w.A) || touch(c[i].w.A, o.w.B))) { o.chain = c; c.push(o); }
    if (c.length < 2) continue; const weight = (e) => e.w.width + (e.sure ? 1000 : 0), m = c.reduce((a, b) => (weight(b) > weight(a) ? b : a)); if (!m.up) continue;
    let level = m.own; for (const e of c) if (e.hi + 3 > level && e.hi + 3 < m.own + 0.95) level = e.hi + 3; const step = (m.w.top - level) / m.up;
    for (const e of c) { let k = 0; if (Math.abs(e.own - level) >= 0.95) { k = Math.round((e.own - level) / step); while (level + k * step < e.hi + 2.9) k++; } const up = m.up - k; if (up < 1 || (e.sure && up !== e.up && Math.abs(e.own - level) >= 0.95)) continue; out.set(e.w, { first: level + k * step, up: e.sure ? e.up : up, ...(e.low ? { mezz: false } : {}) }); } }
  return out;
}

// ---------- a plausible record for a wall nobody has looked at: from its age (APUR), height and width ----------
export function guess(w, seed, hash) {
  const H = w.height, k = w.kind, r = (i) => hash(seed + i), old = k === 1, tones = ["#d9cfba", "#cfc5b2", "#ddd6c8", "#c9bfae", "#d6c7a6", "#cfcac0"];
  const ground = H > 17 && r(1) < 0.3 ? 5.6 : H < 9 ? 3.3 : 4.1, n = Math.max(1, Math.round((H - ground) / (k === 3 ? 2.8 : old ? 2.95 : 3.2)));
  const base = { guess: true, ground, up: n, bays: Math.max(1, Math.round(w.width / (old ? 2.7 : 2.9))), frame: "white" };
  if (k === 0) return { ...base, wall: "stone", tone: 0.92 + r(2) * 0.2, warm: 0.3 + r(3) * 0.5, rail: r(6) < 0.5 ? "scroll" : "bars", balcony: n >= 5 ? { 1: r(4) < 0.4 ? "run" : "each", [n - 1]: "run" } : n >= 3 ? { 1: "run" } : {}, heads: { 1: "flat" }, surround: true, channel: r(5) < 0.5 };
  if (k === 2) return { ...base, wall: "brick", color: r(2) < 0.7 ? "#96705f" : "#bfa88a", heads: { "*": "flat" }, balcony: r(4) < 0.4 ? { [n - 1]: "run" } : {} };
  if (k === 3) return { ...base, wall: "render", color: r(2) < 0.5 ? "#cfc9bd" : "#ddd9d0", win: [1.5, 1.5], panes: 1, guards: r(3) < 0.5, cornice: "none", surround: false };
  return { ...base, wall: "render", color: tones[Math.floor(r(2) * tones.length)], shutters: r(3) < 0.35 ? "white" : "none", surround: r(4) < 0.6, cornice: "small" };
}

// ---------- one front. A, B: ends of the wall; n: outward; x runs left to right as seen from the street, y is height above sea level ----------
export function buildStreetFront(rec, g, A, B, n, width, pave, top, seed, hash, joins) { // pave(x): height of the pavement x metres from the left end
  const grade = [0, 0.25, 0.5, 0.75, 1].map((t) => pave(width * t)), lo = Math.min(...grade), hi = Math.max(...grade), base = grade.reduce((a, b) => a + b) / 5, foot = lo - 0.35;
  if (top - hi < 2.9 && !rec.parts) rec = { ...rec, up: 0, bays: 0, x: null, cornice: "none", shops: [{ x: [0, width], k: "wall" }] }; // a terrace or garden wall: no room for a door or a shop
  if (rec.parts) { // several houses on one mapped wall, each with its own record
    const P = [...rec.parts].sort((a, b) => a.from - b.from), cut = P.map((p, i) => (i ? Math.min(width, Math.max(0, p.from)) : 0)).concat(width), at = (x) => [B[0] + n[2] * x, B[1], B[2] - n[0] * x];
    P.forEach((p, i) => { const a = cut[i], b = cut[i + 1]; if (p.tall && base + p.tall < top - 1.8 && p.up) p = { ...p, up: Math.max(p.up, Math.round((top - base - (p.ground ?? 4.2)) / Math.min(3.3, (p.tall - (p.ground ?? 4.2)) / p.up))) }; if (b - a > 0.3) buildStreetFront({ trade: rec.trade, ...p }, g, i === P.length - 1 ? A : at(b), i ? at(a) : B, n, b - a, (x) => pave(a + x), top, seed + i * 331, hash, [i ? 0 : joins[0], i === P.length - 1 ? joins[1] : 0]); }); return;
  }
  const right = [n[2], 0, -n[0]], left = times(right, -1), at = (x, y, d) => [B[0] + right[0] * x + n[0] * d, y, B[2] + right[2] * x + n[2] * d];
  const stony = rec.wall === "stone" || !rec.wall, mat = stony ? ASHLAR : rec.wall === "brick" ? BRICK : RENDER, tone = rec.tone ?? 1, warm = rec.warm ?? 0.55;
  const body = stony ? [tone, warm, 0] : rgb(rec.color || "#d6ccb8"), trimC = rec.trim ? rgb(rec.trim) : stony ? null : rec.wall === "brick" ? rgb("#cfc4ae") : times(body, 1.12);
  // On a sloping street the first ledge stays level and every door and shop stands on its own piece of pavement: at the upper end they are lower, never below ground.
  const first = Math.min(top - 0.4, Math.max(rec.first ?? base + (rec.ground ?? 4.2), hi + (rec.first ? 2.85 : 3))), G = first - base, N0 = Math.max(0, Math.round(rec.up ?? Math.round((top - first) / 3.1))), N = N0 > 1 && (top - first) / N0 < 2.4 && hi - lo > 1 ? N0 - 1 : N0, step = N ? (top - first) / N : 0;
  const course = (y) => 64 + ((y - first) / 0.32), under = (y, Y0) => Math.max(0, Math.min(1, 1 - (Y0 - y) / 3.6));
  // a piece of the wall itself; Y0 = the ledge above it, where soot gathers on stone
  const wall = (x, X, y, Y, Y0 = Y, mode = mat, d = 0) => { if (X - x < 0.004 || Y - y < 0.004) return; const u = 128 * mode + 32, tint = mode < RENDER && !stony ? [rec.tone ?? 0.95, rec.warm ?? 0.5, 0] : body;
    if (mode < RENDER) g("frStone").quad(at(x, y, d), at(X, y, d), at(X, Y, d), at(x, Y, d), n, [u + x, u + X, course(y), course(Y)], [tint[0], tint[1], under(y, Y0)], [tint[0], tint[1], under(Y, Y0)]);
    else g("frStone").quad(at(x, y, d), at(X, y, d), at(X, Y, d), at(x, Y, d), n, [u + x, u + X, 8 + y - base, 8 + Y - base], tint); };
  const ST = [128 * RENDER + 40, 128 * RENDER + 41, 8, 8.4]; // trim: painted, or dressed stone
  const trim = (p, q, r, s, N2, k = 1) => (trimC ? g("frStone").quad(p, q, r, s, N2, ST, times(trimC, k)) : g("frStone").quad(p, q, r, s, N2, unit, [tone * 1.1 * k, warm, 0]));
  const paint = (x, X, y, Y, d, c) => g("frGlass").quad(at(x, y, d), at(X, y, d), at(X, Y, d), at(x, Y, d), n, PUV, c);
  // a bar standing proud of the wall by d: front, underside, top, and its ends unless it runs on round the corner
  const shade = (x, X, y, s) => { const u = 128 * mat + 32, P = [at(x, y - s, 0.02), at(X, y - s, 0.02), at(X, y, 0.02), at(x, y, 0.02)]; if (mat < RENDER) g("frStone").quad(...P, n, [u + x, u + X, course(y - s), course(y)], [body[0], body[1], 0.5], [body[0] * 0.62, body[1], 1]); else g("frStone").quad(...P, n, [u + x, u + X, 8 + y - s - base, 8 + y - base], body, times(body, 0.62)); }; // the soft shadow under a ledge
  const bar = (x, X, y, h, d, wrap = false, c = null, s = Math.min(0.28, d * 1.5)) => { if (d >= 0.05 && s > 0 && !c) shade(x, X, y, s);
    const a = wrap ? x - d * joins[0] : x, b = wrap ? X + d * joins[1] : X, q = c ? (p, r, s, t, N2, k) => g("frGlass").quad(p, r, s, t, N2, PUV, times(c, k)) : trim;
    q(at(a, y, d), at(b, y, d), at(b, y + h, d), at(a, y + h, d), n, 1); if (d < 0.035) return;
    q(at(x, y, 0), at(X, y, 0), at(b, y, d), at(a, y, d), down, 0.6); q(at(a, y + h, d), at(b, y + h, d), at(X, y + h, 0), at(x, y + h, 0), up, 0.9);
    if (d > 0.1 && !(wrap && joins[0])) q(at(x, y, 0), at(x, y, d), at(x, y + h, d), at(x, y + h, 0), left, 0.85); if (d > 0.1 && !(wrap && joins[1])) q(at(X, y, 0), at(X, y, d), at(X, y + h, d), at(X, y + h, 0), right, 0.85); };
  // glass, joinery, shutters: one quad; a and b choose its variant
  const pane = (x, X, y, Y, d, kind, a = 0, b = 0, N2 = n, along = null) => { const w = X - x, h = Y - y, u = 16 * (kind + 16 * a) + 4, v = 16 * Math.max(0, Math.round((y - base) * 4)) + 4, byte = (k) => (Math.min(255, Math.round(k)) + 0.5) / 200, P = along || ((k, yy) => at(k ? X : x, yy, d));
    g("frGlass").quad(P(0, y), P(1, y), P(1, Y), P(0, Y), N2, [u, u + w, v, v + h], [byte(w / 0.025), byte(h / 0.025), byte(b)]); };
  const cheeks = (x, X, y, Y, d, c = null) => { const s = (p, q, r, t, N2, k) => (c ? g("frGlass").quad(p, q, r, t, N2, PUV, times(c, k)) : mat < RENDER ? g("frStone").quad(p, q, r, t, N2, unit, [tone * k, warm, 0]) : g("frStone").quad(p, q, r, t, N2, ST, times(body, k)));
    s(at(x, y, -d), at(x, y, 0), at(x, Y, 0), at(x, Y, -d), right, 0.84); s(at(X, y, 0), at(X, y, -d), at(X, Y, -d), at(X, Y, 0), left, 0.84); s(at(x, Y, 0), at(X, Y, 0), at(X, Y, -d), at(x, Y, -d), down, 0.55); s(at(x, y, -d), at(X, y, -d), at(X, y, 0), at(x, y, 0), up, 0.95); };
  const ironC = rec.iron ? rgb(rec.iron) : iron, panelC = rgb(rec.iron || rec.trim || "#8d8f90"), bars = rec.rail === "scroll" ? "frRail" : "frBars", rail = (x, X, y, h, d, kind = bars) => { if (rec.rail === "panel" && kind !== "frBars0") { paint(x, X, y, y + h, d, panelC); return; } if (kind === "frBars0") kind = "frBars"; const k = (X - x) / (1.5 * Math.min(1, h)), r = k > 1.8 ? Math.round(k) : k; g(kind).quad(at(x, y, d), at(X, y, d), at(X, y + h, d), at(x, y + h, d), n, [0.5 - r / 2, 0.5 + r / 2, 0, 1], white); paint(x, X, y + h - 0.012, y + h + 0.026, d + 0.02, ironC); };
  const endRail = (x, y, h, d, N2) => rec.rail === "panel" ? g("frGlass").quad(at(x, y, 0), at(x, y, d), at(x, y + h, d), at(x, y + h, 0), N2, PUV, panelC) : g(bars).quad(at(x, y, 0), at(x, y, d), at(x, y + h, d), at(x, y + h, 0), N2, [0, d / 1.5, 0, 1], white);
  const bracket = (x, y, d) => { const w = 0.09, h = 0.34; trim(at(x - w, y - h, 0.03), at(x + w, y - h, 0.03), at(x + w, y, d), at(x - w, y, d), [n[0] * 0.6, -0.8, n[2] * 0.6], 0.8); trim(at(x - w, y - h, 0), at(x - w, y, 0), at(x - w, y, d), at(x - w, y - h, 0.03), left, 0.8); trim(at(x + w, y - h, 0), at(x + w, y - h, 0.03), at(x + w, y, d), at(x + w, y, 0), right, 0.8); };

  // a plain wall behind everything casts the front's shadow (the city's shared material)
  const e0 = Math.min(0.6, width * 0.3), back = rec.hollow || rec.shops?.some((s) => s.own) ? first : foot; g("plaster").quad(at(e0, back, -0.6), at(width - e0, back, -0.6), at(width - e0, top, -0.6), at(e0, top, -0.6), n, unit, [0.3, 0.3, 0.3]);

  if (rec.arcade && !rec.guess) { arcadeFront(rec, { g, at, wall, pane, bar, paint, cheeks, rail, rgb, times, n, right, width, pave, base, foot, first, top, seed, hash, mat, tone, warm, joins }); return; } // Rue Royale: one front for the whole street
  // ---------- storeys above the ground floor ----------
  const frames = { 1: 3, 2: 1, 3: 0, 6: 2 }[rec.panes ?? 3] ?? 0, spread = (k, a = 0, b = width) => Array.from({ length: k }, (_, i) => a + ((b - a) / k) * (i + 0.5));
  for (let k = 1; k <= N; k++) {
    const R = rec.over?.[k] ? { ...rec, ...rec.over[k] } : rec, y = first + step * (k - 1), Y = y + step, X = (R.x || spread(Math.max(0, R.bays ?? Math.round(width / 2.9)))).filter((x) => x > 0.3 && x < width - 0.3);
    const kindB = R.balcony?.[k] ?? "none", gap = X.length > 1 ? Math.min(...X.slice(1).map((x, i) => x - X[i])) : width, win = (k === N && R.last) || R.win || [1.15, 2.05], ww = Math.min(win[0], gap - 0.3, width - 0.3);
    const tall = kindB !== "none", hh = Math.min(win[1] + (tall ? 0.25 : 0), step - 0.5), head = Y - Math.max(0.28, Math.min(0.62, (step - hh) * (tall ? 0.85 : 0.42))), sill = Math.max(y + 0.08, head - hh), d = rec.depth ?? 0.2, lit = (j) => Math.floor(hash(seed + 7 * j + 59 * k + 3) * 255);
    const ledge = Y, blank = new Set((R.blind || []).filter(([a]) => a === k).map(([, j]) => j - 1)); let from = 0;
    wall(0, width, y, sill, ledge); wall(0, width, head, Y, ledge);
    X.forEach((m, j) => {
      const x = m - ww / 2, x1 = m + ww / 2, arch = (R.heads?.[k] ?? R.heads?.["*"]) === "arch"; if (blank.has(j)) return; wall(from, x, sill, head, ledge); from = x1; cheeks(x, x1, sill, head, d);
      const sh = R.shutters && R.shutters !== "none" ? SHADE[R.shutters] ?? 2 : -1;
      if (sh >= 0 && hash(seed + 13 * j + 137 * k) > 0.93) pane(x, x1, sill, head, -0.06, SHUTTER, sh, lit(j));
      else { if (R.panes === "steel") pane(x, x1, sill, head, -d, ENTRESOL, rec.frame === "white" ? 13 : 3, lit(j)); else pane(x, x1, sill, head, -d, CASEMENT, frames + 4 * (FRAME[R.frame] ?? 1), lit(j)); if (sh >= 0) { const s = Math.min(ww / 2, (gap - ww) / 2 - 0.04, 0.6); if (s > 0.2) { pane(x - s, x, sill, head, 0.045, SHUTTER, sh, lit(j)); pane(x1, x1 + s, sill, head, 0.045, SHUTTER, sh, lit(j)); } } }
      if (R.surround && sh < 0) { bar(x - 0.14, x, sill, head - sill, 0.03); bar(x1, x1 + 0.14, sill, head - sill, 0.03); bar(x - 0.14, x1 + 0.14, head, 0.14, 0.05); }
      if (!tall) bar(x - 0.1, x1 + 0.1, sill - 0.09, 0.09, 0.12);
      const hd = R.heads?.[k] ?? R.heads?.["*"]; if (hd === "flat" || hd === "tri") bar(x - 0.22, x1 + 0.22, head + 0.16, 0.12, 0.2, false, null, 0.15);
      if (hd === "tri") { const a = x - 0.22, b = x1 + 0.22, y0 = head + 0.28, h = 0.4, gable = (e, k, d2) => g("frStone").tri(...[[a + e * 2.6, y0 + e * 0.5], [b - e * 2.6, y0 + e * 0.5], [m, y0 + h - e]].map(([u, v]) => { const c = trimC ? times(trimC, k) : [tone * k, warm, 0], uv = trimC ? [ST[0], 8] : [0, 0]; return g("frStone").v(...at(u, v, d2), ...n, ...uv, ...c); })); gable(0, 1.1, 0.16); gable(0.1, 0.68, 0.18); }
      if (hd === "key" || arch) bar(m - 0.11, m + 0.11, head - 0.05, 0.3, 0.09);
      if (kindB === "none" && R.guards !== false && !(R.panes === 1 && R.guards === undefined)) rail(x - 0.02, x1 + 0.02, sill, Math.min(0.72, hh * 0.4), 0.06);
      if (kindB === "each") { const a = x - 0.28, b = x1 + 0.28, D = 0.5; bar(a, b, y - 0.1, 0.16, D); rail(a, b, y + 0.06, 0.95, D); endRail(a, y + 0.06, 0.95, D, left); endRail(b, y + 0.06, 0.95, D, right); bracket(a + 0.16, y - 0.1, D * 0.8); bracket(b - 0.16, y - 0.1, D * 0.8); }
    });
    wall(from, width, sill, head, ledge);
    if (kindB === "run" || kindB === "stone" || (Array.isArray(kindB) && kindB[1] <= X.length)) { // along the whole front, or from one window to another: [first, last]. A side wall can have fewer windows than its record: no balcony there
      const [a, b] = Array.isArray(kindB) ? [Math.max(0, X[kindB[0] - 1] - ww / 2 - 0.4), Math.min(width, X[kindB[1] - 1] + ww / 2 + 0.4)] : [0, width], wrap = !Array.isArray(kindB), D = 0.72; bar(a, b, y - 0.12, 0.18, D, wrap);
      if (kindB === "stone") { const e = D - 0.06, m = Math.max(1, Math.round((b - a) / 0.3)), w = (b - a) / m, bays = Math.max(1, Math.round((b - a) / 2.4)); bar(a, b, y + 0.84, 0.13, D, wrap, null, 0); // balusters between small piers, dark behind
        const shut = rec.wall === "stone" ? [tone * 0.42, warm, 0.6] : times(body, 0.45); g("frStone").quad(at(a, y + 0.06, e - 0.16), at(b, y + 0.06, e - 0.16), at(b, y + 0.84, e - 0.16), at(a, y + 0.84, e - 0.16), n, trimC || !stony ? ST : unit, stony ? shut : times(body, 0.45));
        for (let i = 0; i < m; i++) { const c = a + w * (i + 0.5); trim(at(c - 0.075, y + 0.06, e), at(c + 0.075, y + 0.06, e), at(c + 0.075, y + 0.84, e), at(c - 0.075, y + 0.84, e), n, 0.96); } for (let i = 0; i <= bays; i++) { const c = Math.min(b - 0.17, Math.max(a + 0.17, a + ((b - a) * i) / bays)); bar(c - 0.17, c + 0.17, y + 0.06, 0.78, D - 0.02, false, null, 0); } }
      else { rail(wrap ? a - joins[0] * D : a, wrap ? b + joins[1] * D : b, y + 0.06, 0.98, D - 0.04); if (!(wrap && joins[0])) endRail(a, y + 0.06, 0.98, D - 0.04, left); if (!(wrap && joins[1])) endRail(b, y + 0.06, 0.98, D - 0.04, right); }
      const m = Math.max(2, Math.round((b - a) / 1.45)); for (let i = 0; i < m; i++) bracket(a + ((b - a) * (i + 0.5)) / m, y - 0.12, D * 0.8);
    } else if (k > 1 && (rec.ledges === "all" || rec.ledges?.includes?.(k))) bar(0, width, y - 0.08, 0.14, 0.11, true);
  }
  if (rec.fins) for (let i = 0, m = rec.bays || Math.round(width / 2.4); i <= m; i++) { const x = (width * i) / m, [w, d] = rec.fins; bar(Math.max(0, x - w / 2), Math.min(width, x + w / 2), first + 0.05, top - first - 0.35, d, false, null, 0); } // upright concrete blades
  if (rec.quoins && width > 5) for (const [a, b] of [[0, 0.55], [width - 0.55, width]]) for (let y = first + 0.2, i = 0; y < top - 0.7; y += 0.6, i++) bar(i % 2 ? a : a === 0 ? 0 : a + 0.15, i % 2 ? b : a === 0 ? b - 0.15 : b, y, 0.56, 0.034);
  const cor = rec.cornice ?? (stony ? "big" : "small"); if (cor === "big") { bar(0, width, top - 0.55, 0.25, 0.22, true); bar(0, width, top - 0.3, 0.3, 0.5, true); } else if (cor === "small") bar(0, width, top - 0.28, 0.28, 0.26, true);

  // ---------- ground floor ----------
  const gmode = rec.plinth === "channel" || (stony && rec.channel) ? CHANNEL : rec.plinth === "stone" ? ASHLAR : mat, list = [], given = rec.shops || [];
  if (given.length) { let x = 0; for (const s of [...given].sort((a, b) => a.x[0] - b.x[0])) { const a = Math.max(x, s.x[0]), b = Math.min(width, s.x[1]); if (b - a < 0.3) continue; if (a > x + 0.02) list.push({ x: [x, a], k: "wall" }); list.push({ ...s, x: [a, b] }); x = b; } if (x < width - 0.02) list.push({ x: [x, width], k: "wall" }); }
  else if (width < 2.2 || (rec.shops && !rec.guess)) list.push({ x: [0, width], k: "wall" });
  else if (rec.trade) { const m = Math.max(1, Math.round((width - 1.6) / 6)), w = (width - 1.6) / m, gate = Math.floor(m / 2), tones = ["#2b3a33", "#5a2320", "#1f2a3c", "#e4ded0", "#3a2c22", "#26262a", "#7b6a55", "#8f9a93"]; let x = 0; for (let i = 0; i < m; i++) { if (i === gate) { list.push({ x: [x, x + 1.6], k: "door" }); x += 1.6; } list.push({ x: [x, x + w], k: hash(seed + i * 9) < 0.2 ? "roller" : hash(seed + i * 9) < 0.4 ? "cafe" : "shop", c: tones[Math.floor(hash(seed + i * 31) * tones.length)] }); x += w; } }
  else spread(Math.max(1, Math.round(width / 2.8))).forEach((m, i, all) => { const w = width / all.length; list.push({ x: [m - w / 2, m + w / 2], k: i === Math.floor(all.length / 2) ? "door" : "window" }); });
  const tallShop = Math.min(G - 0.25, rec.shopTop ?? (G > 4.9 ? 3.7 : G - 0.35)), Ys = Math.min(first - 0.25, Math.max(base + tallShop, hi + 2.4)), overShops = G > 4.9 && tallShop < G - 1.3;
  for (const [i, s] of list.entries()) {
    const [a, b] = s.x, w = b - a, edges = [pave(a), pave((a + b) / 2), pave(b)], base = edges[1], foot = Math.min(...edges) - 0.35, c = rgb(s.c || "#2d2f33"), sd = seed + i * 17, lv = s.dark ? 0 : s.lit ? 3 : hash(sd + 61) < 0.45 ? 0 : hash(sd + 61) < 0.7 ? 1 : 2, m = (a + b) / 2, hole = (x, X, y, Y, d, cc = null) => { wall(a, x, y, Y, first, gmode); wall(X, b, y, Y, first, gmode); if (y > foot + 0.01) wall(a, b, foot, y, first, gmode); wall(a, b, Y, first, first, gmode); cheeks(x, X, y, Y, d, cc); };
    if (s.k === "hole") continue; // left open: the shop is built by hand (src/harrys.js)
    if (s.own) { OWN[s.own]({ g, at, B, n, width, pave, base: grade.reduce((p, q) => p + q) / 5, foot: lo - 0.35, first, top, pane }); continue; }
    if (s.k === "wall") { wall(a, b, foot, first, first, gmode); continue; }
    if (s.k === "window") { const ww = Math.min(s.w ?? 1.15, w - 0.3), y0 = base + (s.y ?? 1.0), y1 = Math.min(first - 0.5, y0 + (s.h ?? 2)); hole(m - ww / 2, m + ww / 2, y0, y1, 0.2); pane(m - ww / 2, m + ww / 2, y0, y1, -0.2, CASEMENT, frames + 4 * (FRAME[rec.frame] ?? 1), Math.floor(hash(sd) * 255)); bar(m - ww / 2 - 0.1, m + ww / 2 + 0.1, y0 - 0.1, 0.1, 0.12); if (s.bars) rail(m - ww / 2, m + ww / 2, y0, Math.min(1.9, y1 - y0), 0.03, "frBars0"); continue; }
    if (s.k === "door" || s.k === "gate") { const ww = Math.min(s.w ?? (s.k === "gate" ? 2.7 : 1.35), w - 0.12), arch = s.arch ? ww / 2 : 0, y1 = Math.min(first - 0.25 - arch, base + (s.h ?? (s.k === "gate" ? 3.3 : 2.75))), x = m - ww / 2, X = m + ww / 2, D = s.k === "gate" ? 0.4 : 0.25;
      if (s.arch) { hole(x, X, foot, Math.min(first - 0.12, y1 + arch), D); pane(x, X, y1, Math.min(first - 0.12, y1 + arch), -D, FAN, 0, 9); const q = g("frStone"), Yt = Math.min(first - 0.12, y1 + arch), pt = (t) => [m - arch * Math.cos(t), Math.min(Yt, y1 + arch * Math.sin(t))]; for (let j = 0; j < 8; j++) { const [p0, p1] = [pt((Math.PI * j) / 8), pt((Math.PI * (j + 1)) / 8)]; q.quad(at(p0[0], p0[1], 0.012), at(p1[0], p1[1], 0.012), at(p1[0], Yt, 0.012), at(p0[0], Yt, 0.012), n, gmode < RENDER ? unit : ST, gmode < RENDER ? [tone, warm, 0.2] : body); } } else hole(x, X, foot, y1, D);
      if (s.c) { paint(x, X, foot, y1, -D, c); for (const [p, q] of ww > 1.7 ? [[x + 0.1, m - 0.06], [m + 0.06, X - 0.1]] : [[x + 0.12, X - 0.12]]) { paint(p, q, base + 0.25, base + 1.05, 0.02 - D, times(c, 1.25)); paint(p, q, base + 1.2, y1 - 0.15, 0.02 - D, times(c, 1.25)); } } else pane(x, X, foot, y1, -D, GATE, Math.floor(hash(sd + 5) * 15.9), 1);
      bar(x - 0.16, x, foot, y1 - foot, 0.06); bar(X, X + 0.16, foot, y1 - foot, 0.06); if (!s.arch) bar(x - 0.22, X + 0.22, y1, 0.2, 0.14); continue; }
    if (s.k === "garage") { const ww = Math.min(s.w ?? 2.8, w - 0.2), y1 = Math.min(first - 0.3, base + (s.h ?? 2.8)); hole(m - ww / 2, m + ww / 2, foot, y1, 0.2); pane(m - ww / 2, m + ww / 2, foot, y1, -0.2, ROLLER, 0, Math.floor(hash(sd) * 255)); continue; }
    // shop, café, or a shop with its metal shutter down
    const free = Math.max(...edges) + (s.awn ? 2.6 : 2.25), want = Math.min(s.board ?? 0.6, 1.4), y1 = Math.min(first - 0.12, Math.max(free + want, Math.min(overShops ? Math.max(Ys, base + 2.4) : Infinity, base + (s.h ?? tallShop)))), board = Math.max(0.3, Math.min(want, y1 - free)), cap = y1 - board, cafe = s.k === "cafe", pil = Math.min(0.22, w * 0.09), bays = Math.max(1, Math.round((w - 2 * pil) / (cafe ? 2.2 : 2.5))), bw = (w - 2 * pil) / bays, entry = Math.min(bays - 1, s.door ?? Math.floor(hash(sd + 3) * bays));
    paint(a, a + pil, foot, cap, 0.05, c); paint(b - pil, b, foot, cap, 0.05, c); if (s.k === "open") { const x = a + pil, X = b - pil; cheeks(x, X, foot, cap, 0.55, rgb("#4a4742")); paint(x, X, foot, cap, -0.55, [0.006, 0.006, 0.007]); for (let j = 0, m = Math.max(1, Math.round((X - x) / 3)); j < m; j++) for (const y of [0.32, 0.55]) paint(x + ((X - x) * (j + 0.3)) / m, x + ((X - x) * (j + 0.62)) / m, cap - y, cap - y + 0.035, -0.54, times([0.75, 0.8, 0.85], 0.7 - y * 0.6)); } // dark way into a car park
    else for (let j = 0; j < bays; j++) { const x = a + pil + j * bw, X = x + bw, D = j === entry ? 0.45 : 0.16; cheeks(x + 0.03, X - 0.03, foot, cap, D, c); paint(x, x + 0.03, foot, cap, 0.02, c); paint(X - 0.03, X, foot, cap, 0.02, c);
      if (s.k === "roller" || (lv === 0 && !cafe && s.lit === undefined && !s.n && hash(sd + 7) < 0.4)) pane(x + 0.03, X - 0.03, foot, cap, -0.1, ROLLER, 0, Math.floor(hash(sd) * 255)); else pane(x + 0.03, X - 0.03, foot, cap, -D, j === entry ? DOOR : cafe ? CAFE : SHOP, Math.floor(hash(sd + j) * 15.9), Math.floor(hash(sd + 11) * 8) % (cafe ? 1 : 6) + (cafe ? 6 : 0) + 8 * lv + 32 * Math.floor(hash(sd + 21) * 7.99)); }
    bar(a, b, cap, board, 0.09, false, c); bar(a, b, y1 - 0.03, 0.07, 0.17, false, times(c, 1.2)); wall(a, b, y1, first, first, gmode);
    if (s.n) { const key = (s.font || "sans") + "|" + s.n, idx = nameCell(key), share = lettering().wide[idx] ?? 0.5, L = lettering(), h = Math.min(board * 0.8, ((w - 0.3) * 64) / (1024 * share)), hw = (h * 1024 * share) / 64 / 2, cu = ((idx % COLS) + 0.5) / COLS, v1 = 1 - Math.floor(idx / COLS) / L.rows, off = s.lit ? 2 : 0, mid = cap + board / 2, ink = rgb(s.ink || (c[0] + c[1] + c[2] > 1.2 ? "#1d1c1a" : "#f2ead8"));
      g("frSign").quad(at(m - hw, mid - h / 2, 0.1), at(m + hw, mid - h / 2, 0.1), at(m + hw, mid + h / 2, 0.1), at(m - hw, mid + h / 2, 0.1), n, [off + cu - share / 2 / COLS, off + cu + share / 2 / COLS, v1 - 1 / L.rows, v1], ink); }
    if (s.awn) { const cc = rgb(s.awn), D = s.out ?? 1.25, ya = cap + 0.05, fall = Math.max(0.42, Math.min(0.86, cap - free + 0.42)), cloth = Math.min(0.24, fall * 0.45), yb = ya - fall + cloth, q = g("frGlass"), uv = [16 * CLOTH + 4, 16 * CLOTH + 4 + Math.min(10, w), 4, 5.4], R = [at(a + 0.05, yb, D), at(b - 0.05, yb, D), at(b - 0.05, ya, 0.1), at(a + 0.05, ya, 0.1)]; q.quad(...R, [n[0] * 0.5, 0.86, n[2] * 0.5], uv, cc); q.quad(R[3], R[2], R[1], R[0], [-n[0] * 0.5, -0.86, -n[2] * 0.5], uv, times(cc, 0.7)); for (const N2 of [n, times(n, -1)]) q.quad(at(a + 0.05, yb - cloth, D), at(b - 0.05, yb - cloth, D), at(b - 0.05, yb, D), at(a + 0.05, yb, D), N2, uv, cc); }
  }
  const fan = (m, gap) => { // round-arched light over a shop, as in the arcaded houses round the Place du Louvre: glass, stone corners, a moulded ring
    if (list.some((s) => s.arch && s.x[0] < m && s.x[1] > m)) return; const y0 = Ys + 0.42, r = Math.min(gap / 2 - 0.42, first - 0.42 - y0, 1.35), top = y0 + r, q = g("frStone"), tint = gmode < RENDER ? [tone, warm, 0.2] : body, uv = gmode < RENDER ? unit : ST, pt = (t, k) => [m - k * Math.cos(t), y0 + k * Math.sin(t)]; if (r < 0.5) return;
    pane(m - r, m + r, y0, top, 0.02, FAN, 0, 9); bar(m - gap / 2, m + gap / 2, y0 - 0.2, 0.2, 0.1); bar(m - 0.16, m + 0.16, top - 0.02, 0.36, 0.14);
    for (let j = 0; j < 10; j++) { const a = (Math.PI * j) / 10, b = (Math.PI * (j + 1)) / 10, [p, P, o, O] = [pt(a, r), pt(b, r), pt(a, r + 0.24), pt(b, r + 0.24)], c = Math.cos((a + b) / 2), d = Math.sin((a + b) / 2), N2 = [-right[0] * c, d, -right[2] * c]; q.quad(at(p[0], p[1], 0.03), at(P[0], P[1], 0.03), at(P[0], top, 0.03), at(p[0], top, 0.03), n, uv, tint);
      trim(at(p[0], p[1], 0.1), at(P[0], P[1], 0.1), at(O[0], O[1], 0.1), at(o[0], o[1], 0.1), n, 1); trim(at(o[0], o[1], 0.1), at(O[0], O[1], 0.1), at(O[0], O[1], 0), at(o[0], o[1], 0), N2, 0.95); trim(at(p[0], p[1], 0.02), at(P[0], P[1], 0.02), at(P[0], P[1], 0.1), at(p[0], p[1], 0.1), times(N2, -1), 0.7); } };
  if (overShops) { const count = Math.max(1, rec.mezz ?? rec.x?.length ?? rec.bays ?? Math.round(width / 2.9)), full = first - Ys > 2.3 && rec.panes !== "steel" && rec.panes !== 1, own = rec.win || [1.15, 2.05], X = rec.mezz === false ? [] : rec.x?.length === count ? rec.x : spread(count), gapM = X.length > 1 ? Math.min(...X.slice(1).map((x, i) => x - X[i])) : width, ww = full ? Math.min(own[0], gapM - 0.3) : Math.min(1.7, gapM - 0.4), y1 = first - (full ? 0.45 : 0.3), y0 = Math.max(Ys + 0.25, full ? y1 - own[1] : -Infinity); if (y1 - y0 > 0.7) X.forEach((m, j) => { if (rec.fans) return fan(m, gapM); // a full storey over the shops has the windows of the house, a low one its own dark glass
    if (full) { pane(m - ww / 2, m + ww / 2, y0, y1, 0.035, CASEMENT, frames + 4 * (FRAME[rec.frame] ?? 1), Math.floor(hash(seed + j * 23) * 255)); bar(m - ww / 2 - 0.12, m - ww / 2, y0, y1 - y0, 0.07); bar(m + ww / 2, m + ww / 2 + 0.12, y0, y1 - y0, 0.07); bar(m - ww / 2 - 0.12, m + ww / 2 + 0.12, y1, 0.12, 0.09); bar(m - ww / 2 - 0.12, m + ww / 2 + 0.12, y0 - 0.1, 0.1, 0.13); if (rec.guards !== false) rail(m - ww / 2, m + ww / 2, y0, Math.min(0.72, (y1 - y0) * 0.4), 0.1); return; }
    bar(m - ww / 2 - 0.08, m + ww / 2 + 0.08, y0 - 0.08, y1 - y0 + 0.16, 0.03); pane(m - ww / 2, m + ww / 2, y0, y1, 0.035, ENTRESOL, 2 + Math.floor(hash(seed + 9) * 8), Math.floor(hash(seed + j * 23) * 255)); }); }
  if (N) bar(0, width, first - 0.14, 0.2, 0.16, true);
}
